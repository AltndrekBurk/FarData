/**
 * Survey CRUD operations.
 * 
 * Uses Vercel KV (Redis) for production persistence.
 * Falls back to in-memory storage if KV is not configured.
 */

import { v4 as uuidv4 } from 'uuid';
import { kv } from '@vercel/kv';
import { 
  Survey, 
  SurveyStatus, 
  CreateSurveyInput,
  EligibilityCriteria,
} from './schema';

// =====================
// Storage Layer
// =====================

const SURVEY_PREFIX = 'survey:';
const SURVEYS_LIST_KEY = 'surveys:all';

// Check if Vercel KV is configured
const isKVConfigured = () => {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
};

// Fallback in-memory storage for development
declare global {
  // eslint-disable-next-line no-var
  var __surveys: Map<string, Survey> | undefined;
}
const memoryStorage: Map<string, Survey> = globalThis.__surveys || new Map();
globalThis.__surveys = memoryStorage;

// =====================
// KV Operations
// =====================

async function kvSet(key: string, value: Survey): Promise<void> {
  if (isKVConfigured()) {
    await kv.set(key, JSON.stringify(value));
    // Add to list
    await kv.sadd(SURVEYS_LIST_KEY, key);
  } else {
    memoryStorage.set(key, value);
  }
}

async function kvGet(key: string): Promise<Survey | null> {
  if (isKVConfigured()) {
    const data = await kv.get<string>(key);
    if (data) {
      const survey = typeof data === 'string' ? JSON.parse(data) : data;
      // Restore Date objects
      survey.createdAt = new Date(survey.createdAt);
      if (survey.closedAt) survey.closedAt = new Date(survey.closedAt);
      return survey as Survey;
    }
    return null;
  } else {
    return memoryStorage.get(key) || null;
  }
}

async function kvGetAll(): Promise<Survey[]> {
  if (isKVConfigured()) {
    const keys = await kv.smembers(SURVEYS_LIST_KEY);
    if (!keys || keys.length === 0) return [];
    
    const surveys: Survey[] = [];
    for (const key of keys) {
      const survey = await kvGet(key as string);
      if (survey) surveys.push(survey);
    }
    return surveys;
  } else {
    return Array.from(memoryStorage.values());
  }
}

// =====================
// Survey Operations
// =====================

/**
 * Create a new survey.
 * Status starts as DRAFT.
 * ownerAddress is required for access control.
 * eligibility criteria is optional (Phase 1).
 */
export async function createSurvey(input: CreateSurveyInput): Promise<Survey> {
  const survey: Survey = {
    id: uuidv4(),
    title: input.title,
    description: input.description || null,
    questions: input.questions,
    poolAmount: input.poolAmount,
    poolToken: input.poolToken,
    targetResponses: input.targetResponses,
    currentResponses: 0,
    status: SurveyStatus.DRAFT,
    paymentTxHash: null,
    ownerAddress: input.ownerAddress,
    eligibility: input.eligibility || null,
    createdAt: new Date(),
    closedAt: null,
  };
  
  await kvSet(SURVEY_PREFIX + survey.id, survey);
  console.log(`[Storage] Survey created: ${survey.id} (KV: ${isKVConfigured()})`);
  return survey;
}

/**
 * Get a survey by ID.
 */
export async function getSurvey(id: string): Promise<Survey | null> {
  return await kvGet(SURVEY_PREFIX + id);
}

/**
 * Get eligibility criteria for a survey.
 */
export async function getSurveyEligibility(id: string): Promise<EligibilityCriteria | null> {
  const survey = await kvGet(SURVEY_PREFIX + id);
  return survey?.eligibility || null;
}

/**
 * Get all surveys.
 * Optionally filter by status.
 */
export async function listSurveys(status?: SurveyStatus): Promise<Survey[]> {
  const allSurveys = await kvGetAll();
  
  if (status) {
    return allSurveys.filter(s => s.status === status);
  }
  
  return allSurveys;
}

/**
 * Update survey status.
 * Validates state transitions.
 */
export async function updateSurveyStatus(
  id: string, 
  newStatus: SurveyStatus
): Promise<Survey | null> {
  const survey = await kvGet(SURVEY_PREFIX + id);
  if (!survey) return null;
  
  // Validate state transitions
  const validTransitions: Record<SurveyStatus, SurveyStatus[]> = {
    [SurveyStatus.DRAFT]: [SurveyStatus.PENDING_PAYMENT],
    [SurveyStatus.PENDING_PAYMENT]: [SurveyStatus.ACTIVE, SurveyStatus.DRAFT],
    [SurveyStatus.ACTIVE]: [SurveyStatus.CLOSED],
    [SurveyStatus.CLOSED]: [],
  };
  
  if (!validTransitions[survey.status].includes(newStatus)) {
    throw new Error(`Invalid status transition: ${survey.status} -> ${newStatus}`);
  }
  
  survey.status = newStatus;
  
  if (newStatus === SurveyStatus.CLOSED) {
    survey.closedAt = new Date();
  }
  
  await kvSet(SURVEY_PREFIX + id, survey);
  return survey;
}

/**
 * Mark survey as funded and activate it.
 */
export async function activateSurvey(
  id: string, 
  txHash: string
): Promise<Survey | null> {
  const survey = await kvGet(SURVEY_PREFIX + id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.PENDING_PAYMENT) {
    throw new Error('Survey must be in PENDING_PAYMENT status to activate');
  }
  
  survey.status = SurveyStatus.ACTIVE;
  survey.paymentTxHash = txHash;
  
  await kvSet(SURVEY_PREFIX + id, survey);
  return survey;
}

/**
 * Increment response count.
 * Auto-closes if target reached.
 */
export async function incrementResponseCount(id: string): Promise<Survey | null> {
  const survey = await kvGet(SURVEY_PREFIX + id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.ACTIVE) {
    throw new Error('Survey must be ACTIVE to accept responses');
  }
  
  survey.currentResponses += 1;
  
  // Auto-close if target reached
  if (survey.currentResponses >= survey.targetResponses) {
    survey.status = SurveyStatus.CLOSED;
    survey.closedAt = new Date();
  }
  
  await kvSet(SURVEY_PREFIX + id, survey);
  return survey;
}

/**
 * Submit survey to pending payment status.
 * Called when company finishes configuring the survey.
 */
export async function submitForPayment(id: string): Promise<Survey | null> {
  const survey = await kvGet(SURVEY_PREFIX + id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.DRAFT) {
    throw new Error('Only DRAFT surveys can be submitted for payment');
  }
  
  // Validate survey has questions
  if (survey.questions.length === 0) {
    throw new Error('Survey must have at least one question');
  }
  
  survey.status = SurveyStatus.PENDING_PAYMENT;
  await kvSet(SURVEY_PREFIX + id, survey);
  return survey;
}

/**
 * Calculate reward per response.
 * Simple equal split - no identity weighting.
 */
export function calculateRewardPerResponse(survey: Survey): string {
  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = poolAmount / survey.targetResponses;
  return rewardPerResponse.toFixed(18);
}

/**
 * Check if an address owns a survey.
 * Used for access control on dashboard.
 */
export async function isOwner(surveyId: string, address: string): Promise<boolean> {
  const survey = await kvGet(SURVEY_PREFIX + surveyId);
  if (!survey) return false;
  return survey.ownerAddress.toLowerCase() === address.toLowerCase();
}

/**
 * Get all surveys owned by an address.
 * Used for company dashboard listing.
 */
export async function listSurveysByOwner(ownerAddress: string): Promise<Survey[]> {
  const allSurveys = await kvGetAll();
  return allSurveys.filter(
    s => s.ownerAddress.toLowerCase() === ownerAddress.toLowerCase()
  );
}
