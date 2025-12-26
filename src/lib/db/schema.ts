/**
 * Database schema types for the survey system.
 * 
 * This file defines TypeScript types for all database entities.
 * 
 * Per .cursorrules and docs/APP_RULES.md:
 * - NO identity fields (FID, wallet address) stored with responses
 * - All responses are anonymous
 * - Only txHash stored for payment verification (not linked to identity)
 */

import { z } from 'zod';

// =====================
// Survey Status
// =====================

export const SurveyStatus = {
  DRAFT: 'DRAFT',
  PENDING_PAYMENT: 'PENDING_PAYMENT',
  ACTIVE: 'ACTIVE',
  CLOSED: 'CLOSED',
} as const;

export type SurveyStatus = typeof SurveyStatus[keyof typeof SurveyStatus];

// =====================
// Question Types
// =====================

export const QuestionSchema = z.object({
  id: z.string().uuid(),
  text: z.string().min(1).max(500),
  options: z.array(z.object({
    id: z.string().uuid(),
    text: z.string().min(1).max(200),
  })).min(2).max(10),
});

export type Question = z.infer<typeof QuestionSchema>;

// =====================
// Eligibility Criteria (Phase 1)
// =====================

export const EligibilityCriteriaSchema = z.object({
  // User profile criteria
  minFollowers: z.number().int().min(0).optional(),
  minAccountAgeDays: z.number().int().min(0).optional(),
  minCastCount: z.number().int().min(0).optional(),

  // Channel activity criteria (per docs/llms-full.txt: use client context for personalization)
  channelId: z.string().min(1).optional(), // Farcaster channel ID (e.g., "base", "farcaster")
  minChannelCasts: z.number().int().min(0).optional(), // Min casts in the channel
  mustBeChannelMember: z.boolean().optional(), // Must be a member/follower of the channel

  // Token balance criteria (via Neynar API - Base chain)
  // Per docs.neynar.com: fetchUserBalance endpoint
  minTokenBalance: z.string().optional(), // Minimum token amount (e.g., "0.1")
  tokenSymbol: z.string().optional(), // Token symbol (e.g., "ETH", "USDC")

  // Follow criteria
  mustFollowFid: z.number().int().min(1).optional(), // FID that the user must follow
  minFollowDurationDays: z.number().int().min(0).optional(), // Minimum days since following started
});

export type EligibilityCriteria = z.infer<typeof EligibilityCriteriaSchema>;

// =====================
// Survey Types
// =====================

export const CreateSurveySchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  questions: z.array(QuestionSchema).min(1).max(10),
  poolAmount: z.string().regex(/^\d+\.?\d*$/), // ETH amount as string
  poolToken: z.enum(['ETH', 'USDC']).default('ETH'),
  targetResponses: z.number().int().min(1).max(10000),
  ownerAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/), // Company wallet address
  eligibility: EligibilityCriteriaSchema.optional(), // Phase 1: eligibility criteria
});

export type CreateSurveyInput = z.infer<typeof CreateSurveySchema>;

export interface Survey {
  id: string;
  title: string;
  description: string | null;
  questions: Question[];
  poolAmount: string;
  poolToken: 'ETH' | 'USDC';
  targetResponses: number;
  currentResponses: number;
  status: SurveyStatus;
  paymentTxHash: string | null;
  ownerAddress: string; // Company wallet address - for access control (NOT participant)
  eligibility: EligibilityCriteria | null; // Phase 1: eligibility criteria
  createdAt: Date;
  closedAt: Date | null;
}

// =====================
// Response Types
// =====================

export const AnswerSchema = z.object({
  questionId: z.string().uuid(),
  selectedOptionId: z.string().uuid(),
});

export type Answer = z.infer<typeof AnswerSchema>;

/**
 * Submit response schema
 * 
 * NOTE: payoutAddress is collected but NOT stored with response
 * It is used for payment execution only (RAM), then deleted.
 * 
 * Per .cursorrules:
 * "participant wallet address linked to responses" is FORBIDDEN
 */
export const SubmitResponseSchema = z.object({
  surveyId: z.string().uuid(),
  answers: z.array(AnswerSchema),
  // SIWF authentication data
  siwfMessage: z.string(),
  siwfSignature: z.string(),
  siwfNonce: z.string(),
  // Payout address - RAM only, not stored
  payoutAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

export type SubmitResponseInput = z.infer<typeof SubmitResponseSchema>;

/**
 * Survey Response - STORED DATA
 * 
 * CRITICAL: No identity data stored
 * - NO FID
 * - NO wallet address linked to response
 * - Only txHash for payment verification (not reversible to identity)
 */
export interface SurveyResponse {
  id: string;
  surveyId: string;
  answers: Answer[];
  // Payment info - NOT linked to identity
  payoutTxHash: string | null;
  payoutAmount: string | null;
  submittedAt: Date;
}

// =====================
// Analytics Types
// =====================

export interface QuestionAnalytics {
  questionId: string;
  questionText: string;
  optionDistribution: Record<string, number>; // optionId -> count
}

/**
 * Aggregated participant quality stats (Phase 1)
 * Per .cursorrules: Only aggregated/anonymized data, never tied to identity
 * 
 * NOTE: Confidence score will be stored in Phase 2
 * For now, we only show eligibility requirements that were applied
 */
export interface ParticipantQualityStats {
  // Eligibility criteria that was applied
  eligibilityCriteria: EligibilityCriteria | null;
  // Aggregate counts (not individual data)
  totalParticipants: number;
  // Channel activity (if channelId was set)
  channelId?: string;
}

export interface SurveyAnalytics {
  surveyId: string;
  responseCount: number;
  completionRate: number; // responses / target
  questionStats: QuestionAnalytics[];
  // Participant quality (aggregate only, per .cursorrules)
  participantQuality?: ParticipantQualityStats;
}

// =====================
// API Response Types
// =====================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
