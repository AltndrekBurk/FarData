/**
 * Survey CRUD operations.
 * 
 * This module handles all survey-related database operations.
 * Currently uses in-memory storage for development.
 * TODO: Replace with Vercel Postgres for production.
 */

import { v4 as uuidv4 } from 'uuid';
import { 
  Survey, 
  SurveyStatus, 
  CreateSurveyInput,
  EligibilityCriteria,
} from './schema';

// =====================
// In-Memory Storage (Global for Serverless)
// =====================

// Use globalThis to persist data across serverless invocations
// This prevents data loss between API calls in development/serverless
declare global {
  // eslint-disable-next-line no-var
  var __surveys: Map<string, Survey> | undefined;
}

// Initialize or reuse existing storage
const surveys: Map<string, Survey> = globalThis.__surveys || new Map();
globalThis.__surveys = surveys;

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
  
  surveys.set(survey.id, survey);
  return survey;
}

/**
 * Get a survey by ID.
 */
export async function getSurvey(id: string): Promise<Survey | null> {
  return surveys.get(id) || null;
}

/**
 * Get eligibility criteria for a survey.
 */
export async function getSurveyEligibility(id: string): Promise<EligibilityCriteria | null> {
  const survey = surveys.get(id);
  return survey?.eligibility || null;
}

/**
 * Get all surveys.
 * Optionally filter by status.
 */
export async function listSurveys(status?: SurveyStatus): Promise<Survey[]> {
  const allSurveys = Array.from(surveys.values());
  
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
  const survey = surveys.get(id);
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
  
  surveys.set(id, survey);
  return survey;
}

/**
 * Mark survey as funded and activate it.
 */
export async function activateSurvey(
  id: string, 
  txHash: string
): Promise<Survey | null> {
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.PENDING_PAYMENT) {
    throw new Error('Survey must be in PENDING_PAYMENT status to activate');
  }
  
  survey.status = SurveyStatus.ACTIVE;
  survey.paymentTxHash = txHash;
  
  surveys.set(id, survey);
  return survey;
}

/**
 * Increment response count.
 * Auto-closes if target reached.
 */
export async function incrementResponseCount(id: string): Promise<Survey | null> {
  const survey = surveys.get(id);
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
  
  surveys.set(id, survey);
  return survey;
}

/**
 * Submit survey to pending payment status.
 * Called when company finishes configuring the survey.
 */
export async function submitForPayment(id: string): Promise<Survey | null> {
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.DRAFT) {
    throw new Error('Only DRAFT surveys can be submitted for payment');
  }
  
  // Validate survey has questions
  if (survey.questions.length === 0) {
    throw new Error('Survey must have at least one question');
  }
  
  survey.status = SurveyStatus.PENDING_PAYMENT;
  surveys.set(id, survey);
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
  const survey = surveys.get(surveyId);
  if (!survey) return false;
  return survey.ownerAddress.toLowerCase() === address.toLowerCase();
}

/**
 * Get all surveys owned by an address.
 * Used for company dashboard listing.
 */
export async function listSurveysByOwner(ownerAddress: string): Promise<Survey[]> {
  const allSurveys = Array.from(surveys.values());
  return allSurveys.filter(
    s => s.ownerAddress.toLowerCase() === ownerAddress.toLowerCase()
  );
}
