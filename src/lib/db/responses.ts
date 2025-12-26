/**
 * Response CRUD operations.
 * 
 * Uses Vercel Blob for production persistence.
 * Falls back to in-memory storage if Blob is not configured.
 * 
 * CRITICAL: No identity data is stored. All responses are anonymous.
 */

import { v4 as uuidv4 } from 'uuid';
import { put, list, del } from '@vercel/blob';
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

const RESPONSES_FILE = 'data/responses.json';

// Check if Vercel Blob is configured
const isBlobConfigured = () => {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
};

// Fallback in-memory storage
declare global {
  // eslint-disable-next-line no-var
  var __responses: Map<string, SurveyResponse> | undefined;
}
const memoryStorage: Map<string, SurveyResponse> = globalThis.__responses || new Map();
globalThis.__responses = memoryStorage;

// =====================
// Blob Operations
// =====================

async function loadResponsesFromBlob(): Promise<Map<string, SurveyResponse>> {
  if (!isBlobConfigured()) {
    return memoryStorage;
  }

  try {
    const { blobs } = await list({ prefix: 'data/' });
    const responseBlob = blobs.find(b => b.pathname === RESPONSES_FILE);

    if (!responseBlob) {
      return new Map();
    }

    const response = await fetch(responseBlob.url);
    const data = await response.json();

    const responses = new Map<string, SurveyResponse>();
    for (const [id, resp] of Object.entries(data)) {
      const r = resp as SurveyResponse;
      r.submittedAt = new Date(r.submittedAt);
      responses.set(id, r);
    }

    return responses;
  } catch (error) {
    console.error('[Blob] Error loading responses:', error);
    return new Map();
  }
}

async function saveResponsesToBlob(responses: Map<string, SurveyResponse>): Promise<void> {
  if (!isBlobConfigured()) {
    return;
  }

  try {
    const data: Record<string, SurveyResponse> = {};
    for (const [id, response] of responses) {
      data[id] = response;
    }

    try {
      const { blobs } = await list({ prefix: 'data/' });
      const oldBlob = blobs.find(b => b.pathname === RESPONSES_FILE);
      if (oldBlob) {
        await del(oldBlob.url);
      }
    } catch {
      // Ignore delete errors
    }

    await put(RESPONSES_FILE, JSON.stringify(data), {
      access: 'public',
      addRandomSuffix: false,
    });

    console.log('[Blob] Responses saved successfully');
  } catch (error) {
    console.error('[Blob] Error saving responses:', error);
    throw error;
  }
}

// Cache
let responsesCache: Map<string, SurveyResponse> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 5000;

async function getResponsesMap(): Promise<Map<string, SurveyResponse>> {
  if (isBlobConfigured()) {
    const now = Date.now();
    if (!responsesCache || now - cacheTimestamp > CACHE_TTL) {
      responsesCache = await loadResponsesFromBlob();
      cacheTimestamp = now;
    }
    return responsesCache;
  }
  return memoryStorage;
}

async function updateResponsesMap(responses: Map<string, SurveyResponse>): Promise<void> {
  if (isBlobConfigured()) {
    await saveResponsesToBlob(responses);
    responsesCache = responses;
    cacheTimestamp = Date.now();
  }
}

// =====================
// Response Operations
// =====================

/**
 * Create a new response.
 * CRITICAL: No identity data is stored.
 */
export async function createResponse(
  surveyId: string,
  answers: Answer[],
  payoutTxHash: string | null,
  payoutAmount: string | null
): Promise<SurveyResponse> {
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  if (survey.status !== 'ACTIVE') {
    throw new Error('Survey is not active');
  }

  // Validate answers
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

  for (const answer of answers) {
    const question = survey.questions.find(q => q.id === answer.questionId);
    if (!question) {
      throw new Error(`Question ${answer.questionId} not found`);
    }
    const optionExists = question.options.some(o => o.id === answer.selectedOptionId);
    if (!optionExists) {
      throw new Error(`Option ${answer.selectedOptionId} not found`);
    }
  }

  const responses = await getResponsesMap();

  const response: SurveyResponse = {
    id: uuidv4(),
    surveyId,
    answers,
    payoutTxHash,
    payoutAmount,
    submittedAt: new Date(),
  };

  responses.set(response.id, response);
  await updateResponsesMap(responses);

  console.log(`[Storage] Response created: ${response.id} (Blob: ${isBlobConfigured()})`);

  await incrementResponseCount(surveyId);

  return response;
}

/**
 * Get a response by ID.
 */
export async function getResponse(id: string): Promise<SurveyResponse | null> {
  const responses = await getResponsesMap();
  return responses.get(id) || null;
}

/**
 * Get all responses for a survey.
 */
export async function getResponsesBySurvey(surveyId: string): Promise<SurveyResponse[]> {
  const responses = await getResponsesMap();
  return Array.from(responses.values()).filter(r => r.surveyId === surveyId);
}

/**
 * Mark response as paid.
 */
export async function markResponsePaid(
  id: string,
  txHash: string,
  amount: string
): Promise<SurveyResponse | null> {
  const responses = await getResponsesMap();
  const response = responses.get(id);
  if (!response) return null;

  response.payoutTxHash = txHash;
  response.payoutAmount = amount;

  responses.set(id, response);
  await updateResponsesMap(responses);
  return response;
}

/**
 * Get aggregated analytics for a survey.
 * NO per-user data is included.
 */
export async function getSurveyAnalytics(surveyId: string): Promise<SurveyAnalytics | null> {
  const survey = await getSurvey(surveyId);
  if (!survey) return null;

  const surveyResponses = await getResponsesBySurvey(surveyId);

  const questionStats: QuestionAnalytics[] = survey.questions.map(question => {
    const optionDistribution: Record<string, number> = {};

    for (const option of question.options) {
      optionDistribution[option.id] = 0;
    }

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

  const participantQuality: ParticipantQualityStats = {
    eligibilityCriteria: survey.eligibility || null,
    totalParticipants: surveyResponses.length,
    channelId: survey.eligibility?.channelId,
  };

  // Always return a valid analytics object, even if empty
  // This allows PENDING_PAYMENT and DRAFT surveys to load without 404 errors
  return {
    surveyId,
    responseCount: surveyResponses.length,
    completionRate: survey.targetResponses > 0 ? surveyResponses.length / survey.targetResponses : 0,
    questionStats,
    participantQuality,
  };
}

/**
 * Get pending payouts.
 */
export async function getPendingPayouts(surveyId: string): Promise<SurveyResponse[]> {
  const surveyResponses = await getResponsesBySurvey(surveyId);
  return surveyResponses.filter(r => !r.payoutTxHash);
}

/**
 * Get response count for a survey.
 */
export async function getResponseCount(surveyId: string): Promise<number> {
  const surveyResponses = await getResponsesBySurvey(surveyId);
  return surveyResponses.length;
}
