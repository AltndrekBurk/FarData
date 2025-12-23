/**
 * Database schema types for the survey system.
 * 
 * This file defines TypeScript types for all database entities.
 * NO identity fields are included - all responses are anonymous.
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
  ownerAddress: string; // Company wallet address - for access control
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

export const SubmitResponseSchema = z.object({
  surveyId: z.string().uuid(),
  answers: z.array(AnswerSchema),
  payoutAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/), // Ethereum address
});

export type SubmitResponseInput = z.infer<typeof SubmitResponseSchema>;

export interface SurveyResponse {
  id: string;
  surveyId: string;
  answers: Answer[];
  payoutAddress: string;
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

export interface SurveyAnalytics {
  surveyId: string;
  responseCount: number;
  completionRate: number; // responses / target
  questionStats: QuestionAnalytics[];
}

// =====================
// API Response Types
// =====================

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

