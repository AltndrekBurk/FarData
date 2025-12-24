/**
 * Response CRUD operations.
 * 
 * Uses Vercel KV (Redis) for production persistence.
 * Falls back to in-memory storage if KV is not configured.
 * 
 * CRITICAL: No identity data is stored. All responses are anonymous.
 * 
 * Per .cursorrules:
 * - "participant wallet address linked to responses" is FORBIDDEN
 * - Only txHash stored for payment verification
 */

import { v4 as uuidv4 } from 'uuid';
import { kv } from '@vercel/kv';
import { 
  SurveyResponse, 
  Answer,
  QuestionAnalytics,
  SurveyAnalytics,
  ParticipantQualityStats,
} from './schema';
import { getSurvey, incrementResponseCount } from './surveys';

// =====================
// Storage Layer
// =====================

const RESPONSE_PREFIX = 'response:';
const SURVEY_RESPONSES_PREFIX = 'survey_responses:';

// Check if Vercel KV is configured
const isKVConfigured = () => {
  return !!(process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN);
};

// Fallback in-memory storage for development
declare global {
  // eslint-disable-next-line no-var
  var __responses: Map<string, SurveyResponse> | undefined;
}
const memoryStorage: Map<string, SurveyResponse> = globalThis.__responses || new Map();
globalThis.__responses = memoryStorage;

// =====================
// KV Operations
// =====================

async function kvSetResponse(response: SurveyResponse): Promise<void> {
  const key = RESPONSE_PREFIX + response.id;
  if (isKVConfigured()) {
    await kv.set(key, JSON.stringify(response));
    // Add to survey's response list
    await kv.sadd(SURVEY_RESPONSES_PREFIX + response.surveyId, response.id);
  } else {
    memoryStorage.set(response.id, response);
  }
}

async function kvGetResponse(id: string): Promise<SurveyResponse | null> {
  if (isKVConfigured()) {
    const data = await kv.get<string>(RESPONSE_PREFIX + id);
    if (data) {
      const response = typeof data === 'string' ? JSON.parse(data) : data;
      response.submittedAt = new Date(response.submittedAt);
      return response as SurveyResponse;
    }
    return null;
  } else {
    return memoryStorage.get(id) || null;
  }
}

async function kvGetResponsesBySurvey(surveyId: string): Promise<SurveyResponse[]> {
  if (isKVConfigured()) {
    const responseIds = await kv.smembers(SURVEY_RESPONSES_PREFIX + surveyId);
    if (!responseIds || responseIds.length === 0) return [];
    
    const responses: SurveyResponse[] = [];
    for (const id of responseIds) {
      const response = await kvGetResponse(id as string);
      if (response) responses.push(response);
    }
    return responses;
  } else {
    return Array.from(memoryStorage.values()).filter(r => r.surveyId === surveyId);
  }
}

// =====================
// Response Operations
// =====================

/**
 * Create a new response.
 * Increments the survey's response count.
 * 
 * CRITICAL: No identity data is stored.
 * - FID: Not stored
 * - wallet address: Not stored (only used for payment execution)
 * - Only txHash stored for payment verification
 */
export async function createResponse(
  surveyId: string,
  answers: Answer[],
  payoutTxHash: string | null,
  payoutAmount: string | null
): Promise<SurveyResponse> {
  // Validate survey exists and is active
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  if (survey.status !== 'ACTIVE') {
    throw new Error('Survey is not active');
  }
  
  // Validate all questions are answered
  const questionIds = new Set(survey.questions.map(q => q.id));
  const answeredIds = new Set(answers.map(a => a.questionId));
  
  if (questionIds.size !== answeredIds.size) {
    throw new Error('All questions must be answered');
  }
  
  for (const qId of questionIds) {
    if (!answeredIds.has(qId)) {
      throw new Error(`Question ${qId} not answered`);
    }
  }
  
  // Validate answer options exist
  for (const answer of answers) {
    const question = survey.questions.find(q => q.id === answer.questionId);
    if (!question) {
      throw new Error(`Question ${answer.questionId} not found`);
    }
    const optionExists = question.options.some(o => o.id === answer.selectedOptionId);
    if (!optionExists) {
      throw new Error(`Option ${answer.selectedOptionId} not found for question ${answer.questionId}`);
    }
  }
  
  // Create response - NO identity data stored
  const response: SurveyResponse = {
    id: uuidv4(),
    surveyId,
    answers,
    payoutTxHash,
    payoutAmount,
    submittedAt: new Date(),
  };
  
  await kvSetResponse(response);
  console.log(`[Storage] Response created: ${response.id} (KV: ${isKVConfigured()})`);
  
  // Increment survey response count
  await incrementResponseCount(surveyId);
  
  return response;
}

/**
 * Get a response by ID.
 */
export async function getResponse(id: string): Promise<SurveyResponse | null> {
  return await kvGetResponse(id);
}

/**
 * Get all responses for a survey.
 */
export async function getResponsesBySurvey(surveyId: string): Promise<SurveyResponse[]> {
  return await kvGetResponsesBySurvey(surveyId);
}

/**
 * Mark response as paid.
 */
export async function markResponsePaid(
  id: string, 
  txHash: string, 
  amount: string
): Promise<SurveyResponse | null> {
  const response = await kvGetResponse(id);
  if (!response) return null;
  
  response.payoutTxHash = txHash;
  response.payoutAmount = amount;
  
  await kvSetResponse(response);
  return response;
}

/**
 * Get aggregated analytics for a survey.
 * NO per-user data is included.
 * 
 * Per .cursorrules: Only aggregated/anonymized data
 * Companies see distribution + eligibility criteria applied, never individuals
 */
export async function getSurveyAnalytics(surveyId: string): Promise<SurveyAnalytics | null> {
  const survey = await getSurvey(surveyId);
  if (!survey) return null;
  
  const surveyResponses = await kvGetResponsesBySurvey(surveyId);
  
  // Calculate question-level statistics
  const questionStats: QuestionAnalytics[] = survey.questions.map(question => {
    // Count option selections
    const optionDistribution: Record<string, number> = {};
    
    // Initialize all options with 0
    for (const option of question.options) {
      optionDistribution[option.id] = 0;
    }
    
    // Count actual selections
    for (const response of surveyResponses) {
      const answer = response.answers.find(a => a.questionId === question.id);
      if (answer) {
        optionDistribution[answer.selectedOptionId] = 
          (optionDistribution[answer.selectedOptionId] || 0) + 1;
      }
    }
    
    return {
      questionId: question.id,
      questionText: question.text,
      optionDistribution,
    };
  });
  
  // Build participant quality stats (aggregate only)
  // Per .cursorrules: Companies see aggregated confidence, distribution, averages - never individuals
  const participantQuality: ParticipantQualityStats = {
    eligibilityCriteria: survey.eligibility || null,
    totalParticipants: surveyResponses.length,
    channelId: survey.eligibility?.channelId,
  };
  
  return {
    surveyId,
    responseCount: surveyResponses.length,
    completionRate: surveyResponses.length / survey.targetResponses,
    questionStats,
    participantQuality,
  };
}

/**
 * Get pending payouts (responses without payout tx hash).
 */
export async function getPendingPayouts(surveyId: string): Promise<SurveyResponse[]> {
  const surveyResponses = await kvGetResponsesBySurvey(surveyId);
  return surveyResponses.filter(r => !r.payoutTxHash);
}

/**
 * Get response count for a survey.
 */
export async function getResponseCount(surveyId: string): Promise<number> {
  const surveyResponses = await kvGetResponsesBySurvey(surveyId);
  return surveyResponses.length;
}
