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
import { isTestMode } from '~/lib/config';

// =====================
// In-Memory Storage
// =====================

// TODO: Replace with Vercel Postgres
const surveys: Map<string, Survey> = new Map();

// Flag to track if test data has been initialized
let testDataInitialized = false;

// =====================
// Survey Operations
// =====================

/**
 * Create a new survey.
 * 
 * Normal mode: Status starts as DRAFT, requires funding.
 * Test mode: Status starts as ACTIVE, mock funding applied.
 * 
 * ownerAddress is required for access control.
 * eligibility criteria is optional (Phase 1).
 */
export async function createSurvey(input: CreateSurveyInput): Promise<Survey> {
  // 🧪 TEST MODE: Auto-activate surveys without payment
  const testMode = isTestMode();
  
  const survey: Survey = {
    id: uuidv4(),
    title: input.title,
    description: input.description || null,
    questions: input.questions,
    poolAmount: input.poolAmount,
    poolToken: input.poolToken,
    targetResponses: input.targetResponses,
    currentResponses: 0,
    // Test mode: Start as ACTIVE, Normal: Start as DRAFT
    status: testMode ? SurveyStatus.ACTIVE : SurveyStatus.DRAFT,
    // Test mode: Mock payment tx hash
    paymentTxHash: testMode ? `test-pool-funded-${Date.now()}` : null,
    ownerAddress: input.ownerAddress,
    eligibility: input.eligibility || null,
    createdAt: new Date(),
    closedAt: null,
  };
  
  if (testMode) {
    console.log(`[TEST MODE] Survey created and auto-activated: ${survey.id}`);
    console.log(`[TEST MODE] Eligibility criteria:`, input.eligibility || 'None');
  }
  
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
 * 🧪 TEST MODE: Activate survey directly without payment.
 * Skips PENDING_PAYMENT state and goes straight to ACTIVE.
 */
export async function testActivateSurvey(id: string): Promise<Survey | null> {
  if (!isTestMode()) {
    throw new Error('testActivateSurvey only available in TEST_MODE');
  }
  
  const survey = surveys.get(id);
  if (!survey) return null;
  
  if (survey.status !== SurveyStatus.DRAFT) {
    throw new Error('Only DRAFT surveys can be test-activated');
  }
  
  // Skip payment, go directly to ACTIVE
  survey.status = SurveyStatus.ACTIVE;
  survey.paymentTxHash = `test-activated-${Date.now()}`;
  
  console.log(`[TEST MODE] Survey ${id} activated without payment`);
  console.log(`[TEST MODE] Eligibility criteria:`, survey.eligibility || 'None');
  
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

// =====================
// 🧪 TEST MODE: Demo Data
// =====================

/**
 * Initialize test data for Mini App testing.
 * Only runs in TEST_MODE and only once.
 */
export async function initTestData(): Promise<void> {
  if (!isTestMode() || testDataInitialized) {
    return;
  }
  
  console.log('[TEST MODE] Initializing demo survey data...');
  
  // Demo Survey 1: Active survey for testing
  const testSurvey1: Survey = {
    id: 'test-survey-001',
    title: '🧪 FarData Test Survey',
    description: 'This is a test survey for Mini App development. Complete it to test the submission flow!',
    questions: [
      {
        id: 'q1',
        text: 'How do you feel about Base ecosystem?',
        options: [
          { id: 'q1-a', text: '🚀 Very bullish' },
          { id: 'q1-b', text: '😊 Positive' },
          { id: 'q1-c', text: '🤔 Neutral' },
          { id: 'q1-d', text: '😐 Skeptical' },
        ],
      },
      {
        id: 'q2',
        text: 'What feature matters most to you?',
        options: [
          { id: 'q2-a', text: '💰 Low fees' },
          { id: 'q2-b', text: '⚡ Speed' },
          { id: 'q2-c', text: '🔐 Security' },
          { id: 'q2-d', text: '🌐 Ecosystem' },
        ],
      },
      {
        id: 'q3',
        text: 'How often do you use Farcaster?',
        options: [
          { id: 'q3-a', text: 'Daily' },
          { id: 'q3-b', text: 'Weekly' },
          { id: 'q3-c', text: 'Monthly' },
          { id: 'q3-d', text: 'Rarely' },
        ],
      },
    ],
    poolAmount: '0.01',
    poolToken: 'ETH',
    targetResponses: 100,
    currentResponses: 0,
    status: SurveyStatus.ACTIVE,
    paymentTxHash: 'test-funded-tx-001',
    ownerAddress: '0x0000000000000000000000000000000000000001', // Test owner
    eligibility: null, // No eligibility requirements for test
    createdAt: new Date(),
    closedAt: null,
  };
  
  // Demo Survey 2: Survey with eligibility criteria
  const testSurvey2: Survey = {
    id: 'test-survey-002',
    title: '🎯 Targeted User Survey',
    description: 'Survey for active Farcaster users. Tests eligibility checking.',
    questions: [
      {
        id: 'q1',
        text: 'What content do you create most?',
        options: [
          { id: 'q1-a', text: '📝 Text posts' },
          { id: 'q1-b', text: '🖼️ Images' },
          { id: 'q1-c', text: '🔗 Links' },
          { id: 'q1-d', text: '💬 Replies' },
        ],
      },
      {
        id: 'q2',
        text: 'Favorite Farcaster client?',
        options: [
          { id: 'q2-a', text: 'Warpcast' },
          { id: 'q2-b', text: 'Supercast' },
          { id: 'q2-c', text: 'Other' },
        ],
      },
    ],
    poolAmount: '0.005',
    poolToken: 'ETH',
    targetResponses: 50,
    currentResponses: 3,
    status: SurveyStatus.ACTIVE,
    paymentTxHash: 'test-funded-tx-002',
    ownerAddress: '0x0000000000000000000000000000000000000001',
    eligibility: {
      minFollowers: 10,
      minAccountAgeDays: 7,
      minCastCount: 5,
    },
    createdAt: new Date(Date.now() - 86400000), // 1 day ago
    closedAt: null,
  };
  
  surveys.set(testSurvey1.id, testSurvey1);
  surveys.set(testSurvey2.id, testSurvey2);
  
  testDataInitialized = true;
  console.log('[TEST MODE] Demo surveys created:', testSurvey1.id, testSurvey2.id);
}
