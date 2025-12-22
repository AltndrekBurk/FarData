/**
 * Identity Boundary Interface Definitions
 * 
 * ⚠️ FUTURE FEATURE - NOT IMPLEMENTED
 * 
 * This file defines WHERE and HOW identity would be used
 * when the IDENTITY feature flag is enabled.
 * 
 * NO actual identity extraction happens in current phase.
 */

import { FEATURES } from '~/lib/config';

// =====================
// Feature Flag
// =====================

/**
 * Whether identity features are enabled.
 * Currently: false
 */
export const IDENTITY_ENABLED = FEATURES.IDENTITY;

// =====================
// Identity Types
// =====================

/**
 * Points where identity would be triggered.
 * Currently: survey_submit only
 */
export type IdentityTriggerPoint = 'survey_submit';

/**
 * Data extracted from identity verification.
 * This data is TEMPORARY and deleted after use.
 */
export interface ExtractedIdentity {
  /** Farcaster ID - deleted after eligibility check */
  fid: number;
  /** Wallet address - kept only for payout */
  address: `0x${string}`;
  /** Verification timestamp */
  verifiedAt: Date;
}

/**
 * Identity data flow description.
 * Documents how identity data moves through the system.
 */
export interface IdentityDataFlow {
  /** Where identity is extracted */
  extractionPoint: 'SIWF_verification';
  /** How long data exists */
  retention: 'RAM_only';
  /** What happens after use */
  disposal: 'immediate_deletion';
  /** What data persists */
  persisted: 'wallet_address_only';
}

// =====================
// Identity Boundary Definition
// =====================

/**
 * Complete identity boundary specification.
 * Defines exactly where and how identity would be used.
 */
export const IDENTITY_BOUNDARY: {
  triggerPoints: IdentityTriggerPoint[];
  dataFlow: IdentityDataFlow;
  currentStatus: 'DISABLED' | 'ENABLED';
} = {
  triggerPoints: ['survey_submit'],
  dataFlow: {
    extractionPoint: 'SIWF_verification',
    retention: 'RAM_only',
    disposal: 'immediate_deletion',
    persisted: 'wallet_address_only',
  },
  currentStatus: IDENTITY_ENABLED ? 'ENABLED' : 'DISABLED',
};

// =====================
// Guard Functions
// =====================

/**
 * Throws if identity is not enabled.
 * Use before any identity-related operation.
 */
export function requireIdentityEnabled(): void {
  if (!IDENTITY_ENABLED) {
    throw new Error(
      'Identity features are disabled. ' +
      'Enable FEATURES.IDENTITY in src/lib/config.ts to use identity.'
    );
  }
}

/**
 * Placeholder for identity verification.
 * Will be implemented when IDENTITY is enabled.
 * 
 * @throws Always throws in current phase
 */
export function verifyIdentity(): never {
  throw new Error(
    'Identity verification is not implemented. ' +
    'IDENTITY_ENABLED is false.'
  );
}

/**
 * Placeholder for FID extraction.
 * Will be implemented when IDENTITY is enabled.
 * 
 * @throws Always throws in current phase
 */
export function extractFid(): never {
  throw new Error(
    'FID extraction is not implemented. ' +
    'IDENTITY_ENABLED is false.'
  );
}

