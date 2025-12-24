/**
 * Survey CRUD operations.
 * 
 * Uses Vercel Blob for production persistence.
 * Falls back to in-memory storage if Blob is not configured.
 */

import { v4 as uuidv4 } from 'uuid';
import { put, list, del } from '@vercel/blob';
import { 
  Survey, 
  SurveyStatus, 
  CreateSurveyInput,
  EligibilityCriteria,
} from './schema';

// =====================
// Storage Layer
// =====================

const SURVEYS_FILE = 'data/surveys.json';

// Check if Vercel Blob is configured
const isBlobConfigured = () => {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
};

// Fallback in-memory storage for development
declare global {
  // eslint-disable-next-line no-var
  var __surveys: Map<string, Survey> | undefined;
}
const memoryStorage: Map<string, Survey> = globalThis.__surveys || new Map();
globalThis.__surveys = memoryStorage;

// =====================
// Blob Operations
// =====================

async function loadSurveysFromBlob(): Promise<Map<string, Survey>> {
  if (!isBlobConfigured()) {
    return memoryStorage;
  }

  try {
    // List blobs to find our file
    const { blobs } = await list({ prefix: 'data/' });
    const surveyBlob = blobs.find(b => b.pathname === SURVEYS_FILE);
    
    if (!surveyBlob) {
      return new Map();
    }

    // Fetch the JSON content
    const response = await fetch(surveyBlob.url);
    const data = await response.json();
    
    // Convert to Map and restore Date objects
    const surveys = new Map<string, Survey>();
    for (const [id, survey] of Object.entries(data)) {
      const s = survey as Survey;
      s.createdAt = new Date(s.createdAt);
      if (s.closedAt) s.closedAt = new Date(s.closedAt);
      surveys.set(id, s);
    }
    
    return surveys;
  } catch (error) {
    console.error('[Blob] Error loading surveys:', error);
    return new Map();
  }
}

async function saveSurveysToBlob(surveys: Map<string, Survey>): Promise<void> {
  if (!isBlobConfigured()) {
    return;
  }

  try {
    // Convert Map to object for JSON
    const data: Record<string, Survey> = {};
    for (const [id, survey] of surveys) {
      data[id] = survey;
    }

    // Delete old blob if exists
    try {
      const { blobs } = await list({ prefix: 'data/' });
      const oldBlob = blobs.find(b => b.pathname === SURVEYS_FILE);
      if (oldBlob) {
        await del(oldBlob.url);
      }
    } catch {
      // Ignore delete errors
    }

    // Upload new blob
    await put(SURVEYS_FILE, JSON.stringify(data), {
      access: 'public',
      addRandomSuffix: false,
    });
    
    console.log('[Blob] Surveys saved successfully');
  } catch (error) {
    console.error('[Blob] Error saving surveys:', error);
    throw error;
  }
}

// Cache for performance
let surveysCache: Map<string, Survey> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5000; // 5 seconds

async function getSurveysMap(): Promise<Map<string, Survey>> {
  if (isBlobConfigured()) {
    const now = Date.now();
    if (!surveysCache || now - cacheTimestamp > CACHE_TTL) {
      surveysCache = await loadSurveysFromBlob();
      cacheTimestamp = now;
    }
    return surveysCache;
  }
  return memoryStorage;
}

async function updateSurveysMap(surveys: Map<string, Survey>): Promise<void> {
  if (isBlobConfigured()) {
    await saveSurveysToBlob(surveys);
    surveysCache = surveys;
    cacheTimestamp = Date.now();
  }
}

// =====================
// Survey Operations
// =====================

/**
 * Create a new survey.
 */
export async function createSurvey(input: CreateSurveyInput): Promise<Survey> {
  const surveys = await getSurveysMap();
  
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
  
  surveys.set(survey.id, survey);
  await updateSurveysMap(surveys);
  
  console.log(`[Storage] Survey created: ${survey.id} (Blob: ${isBlobConfigured()})`);
  return survey;
}

/**
 * Get a survey by ID.
 */
export async function getSurvey(id: string): Promise<Survey | null> {
  const surveys = await getSurveysMap();
  return surveys.get(id) || null;
}

/**
 * Get eligibility criteria for a survey.
 */
export async function getSurveyEligibility(id: string): Promise<EligibilityCriteria | null> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(id);
  return survey?.eligibility || null;
}

/**
 * Get all surveys.
 */
export async function listSurveys(status?: SurveyStatus): Promise<Survey[]> {
  const surveys = await getSurveysMap();
  const allSurveys = Array.from(surveys.values());
  
  if (status) {
    return allSurveys.filter(s => s.status === status);
  }
  
  return allSurveys;
}

/**
 * Update survey status.
 */
export async function updateSurveyStatus(
  id: string, 
  newStatus: SurveyStatus
): Promise<Survey | null> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(id);
  if (!survey) return null;
  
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
  
  surveys.set(id, survey);
  await updateSurveysMap(surveys);
  return survey;
}

/**
 * Mark survey as funded and activate it.
 */
export async function activateSurvey(
  id: string, 
  txHash: string
): Promise<Survey | null> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.PENDING_PAYMENT) {
    throw new Error('Survey must be in PENDING_PAYMENT status to activate');
  }
  
  survey.status = SurveyStatus.ACTIVE;
  survey.paymentTxHash = txHash;
  
  surveys.set(id, survey);
  await updateSurveysMap(surveys);
  return survey;
}

/**
 * Increment response count.
 */
export async function incrementResponseCount(id: string): Promise<Survey | null> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.ACTIVE) {
    throw new Error('Survey must be ACTIVE to accept responses');
  }
  
  survey.currentResponses += 1;
  
  if (survey.currentResponses >= survey.targetResponses) {
    survey.status = SurveyStatus.CLOSED;
    survey.closedAt = new Date();
  }
  
  surveys.set(id, survey);
  await updateSurveysMap(surveys);
  return survey;
}

/**
 * Submit survey to pending payment status.
 */
export async function submitForPayment(id: string): Promise<Survey | null> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.DRAFT) {
    throw new Error('Only DRAFT surveys can be submitted for payment');
  }
  
  if (survey.questions.length === 0) {
    throw new Error('Survey must have at least one question');
  }
  
  survey.status = SurveyStatus.PENDING_PAYMENT;
  surveys.set(id, survey);
  await updateSurveysMap(surveys);
  return survey;
}

/**
 * Calculate reward per response.
 */
export function calculateRewardPerResponse(survey: Survey): string {
  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = poolAmount / survey.targetResponses;
  return rewardPerResponse.toFixed(18);
}

/**
 * Check if an address owns a survey.
 */
export async function isOwner(surveyId: string, address: string): Promise<boolean> {
  const surveys = await getSurveysMap();
  const survey = surveys.get(surveyId);
  if (!survey) return false;
  return survey.ownerAddress.toLowerCase() === address.toLowerCase();
}

/**
 * Get all surveys owned by an address.
 */
export async function listSurveysByOwner(ownerAddress: string): Promise<Survey[]> {
  const surveys = await getSurveysMap();
  const allSurveys = Array.from(surveys.values());
  return allSurveys.filter(
    s => s.ownerAddress.toLowerCase() === ownerAddress.toLowerCase()
  );
}
