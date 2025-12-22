/**
 * AI Segmentation Interface Definitions
 * 
 * ⚠️ FUTURE FEATURE - NOT IMPLEMENTED
 * 
 * This file defines the AI segmentation interface.
 * AI will categorize users based on:
 * - Anonymized features (bucketed, not raw)
 * - Survey answers
 * - Company-defined segment definitions
 * 
 * NO AI API calls happen in current phase.
 * NO identity data is used directly.
 */

import { FEATURES } from '~/lib/config';

// =====================
// Feature Flag
// =====================

/**
 * Whether AI segmentation is enabled.
 * Currently: false
 */
export const AI_ENABLED = FEATURES.AI_SEGMENTATION;

// =====================
// Input Types
// =====================

/**
 * Anonymized features for AI input.
 * These are BUCKETED values, not raw data.
 * 
 * Example buckets:
 * - ageBucket: "0-30d", "30-90d", "90-365d", "1y+"
 * - followerBucket: "0-100", "100-1k", "1k-10k", "10k+"
 * - activityLevel: "low", "medium", "high"
 */
export interface AnonymizedFeatures {
  /** Account age bucket */
  ageBucket: string;
  /** Follower count bucket */
  followerBucket: string;
  /** Activity level */
  activityLevel: 'low' | 'medium' | 'high';
  /** Extracted content themes (if available) */
  contentThemes?: string[];
}

/**
 * Complete AI input.
 * NO raw identity data is included.
 */
export interface AISegmentationInput {
  /** Anonymized user features */
  anonymizedFeatures: AnonymizedFeatures;
  /** Survey answers (question ID -> option ID) */
  surveyAnswers: Record<string, string>;
  /** Company-defined segment definitions */
  segmentDefinitions: string[];
}

// =====================
// Output Types
// =====================

/**
 * AI segmentation result.
 */
export interface AISegmentationOutput {
  /** Assigned segment */
  segment: string;
  /** Confidence score 0-1 */
  confidence: number;
  /** Brief reasoning (for debugging) */
  reasoning: string;
}

// =====================
// Prompt Types
// =====================

/**
 * Prompt template for Claude.
 * Defines the expected format for segmentation requests.
 */
export interface SegmentationPrompt {
  /** System prompt */
  system: string;
  /** User prompt template */
  userTemplate: string;
  /** Expected response format */
  responseFormat: 'json';
}

/**
 * Default segmentation prompt.
 * Will be used when AI is enabled.
 */
export const DEFAULT_SEGMENTATION_PROMPT: SegmentationPrompt = {
  system: `You are a user segmentation assistant. Given anonymized user features and survey answers, categorize the user into one of the provided segments. 

IMPORTANT RULES:
- You only receive ANONYMIZED, BUCKETED data
- Never ask for or reference specific identities
- Base your decision only on the provided features and answers
- Return your response as valid JSON`,
  
  userTemplate: `
Anonymized Features:
- Account Age: {{ageBucket}}
- Follower Range: {{followerBucket}}
- Activity Level: {{activityLevel}}
- Content Themes: {{contentThemes}}

Survey Answers:
{{surveyAnswers}}

Available Segments:
{{segmentDefinitions}}

Categorize this user into ONE segment. Return JSON:
{
  "segment": "segment_name",
  "confidence": 0.0-1.0,
  "reasoning": "brief explanation"
}`,
  
  responseFormat: 'json',
};

// =====================
// Data Flow Documentation
// =====================

/**
 * AI data flow specification.
 */
export interface AIDataFlow {
  /** What data AI receives */
  input: 'anonymized_features_only';
  /** What data AI never sees */
  forbidden: ['fid', 'address', 'raw_casts', 'profile'];
  /** Where AI runs */
  processing: 'server_side_only';
  /** What data persists */
  persisted: 'segment_assignment_only';
}

export const AI_DATA_FLOW: AIDataFlow = {
  input: 'anonymized_features_only',
  forbidden: ['fid', 'address', 'raw_casts', 'profile'],
  processing: 'server_side_only',
  persisted: 'segment_assignment_only',
};

// =====================
// Guard Functions
// =====================

/**
 * Throws if AI is not enabled.
 */
export function requireAIEnabled(): void {
  if (!AI_ENABLED) {
    throw new Error(
      'AI segmentation is disabled. ' +
      'Enable FEATURES.AI_SEGMENTATION in src/lib/config.ts'
    );
  }
}

// =====================
// Placeholder Functions
// =====================

/**
 * Placeholder for AI segmentation.
 * Will be implemented when AI_SEGMENTATION is enabled.
 * 
 * @throws Always throws in current phase
 */
export function segmentUser(_input: AISegmentationInput): never {
  throw new Error(
    'AI segmentation is not implemented. ' +
    'AI_ENABLED is false.'
  );
}

/**
 * Placeholder for building AI prompt.
 * Will be implemented when AI_SEGMENTATION is enabled.
 * 
 * @throws Always throws in current phase
 */
export function buildPrompt(_input: AISegmentationInput): never {
  throw new Error(
    'AI prompt building is not implemented. ' +
    'AI_ENABLED is false.'
  );
}

/**
 * Placeholder for parsing AI response.
 * Will be implemented when AI_SEGMENTATION is enabled.
 * 
 * @throws Always throws in current phase
 */
export function parseAIResponse(_response: string): never {
  throw new Error(
    'AI response parsing is not implemented. ' +
    'AI_ENABLED is false.'
  );
}

