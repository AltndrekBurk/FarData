/**
 * Neynar Interface Definitions
 * 
 * ⚠️ FUTURE FEATURE - NOT IMPLEMENTED
 * 
 * This file defines the Neynar integration interface.
 * Neynar will be used in two future phases:
 * 
 * Phase 1 (Eligibility): followerCount, registeredAt, castCount
 * Phase 2 (Cast Analysis): recent casts for AI theme extraction
 * 
 * NO Neynar API calls happen in current phase.
 * NO SDK is imported or used.
 */

import { FEATURES } from '~/lib/config';

// =====================
// Feature Flags
// =====================

/**
 * Whether Neynar eligibility checking is enabled.
 * Currently: false
 */
export const NEYNAR_ELIGIBILITY_ENABLED = FEATURES.NEYNAR_ELIGIBILITY;

/**
 * Whether Neynar cast fetching is enabled.
 * Currently: false
 */
export const NEYNAR_CASTS_ENABLED = FEATURES.NEYNAR_CASTS;

/**
 * Whether any Neynar feature is enabled.
 */
export const NEYNAR_ENABLED = NEYNAR_ELIGIBILITY_ENABLED || NEYNAR_CASTS_ENABLED;

// =====================
// Eligibility Types (Phase 1)
// =====================

/**
 * Data fetched from Neynar for eligibility checking.
 * This data is TEMPORARY and deleted immediately after check.
 */
export interface NeynarEligibilityData {
  /** Number of followers */
  followerCount: number;
  /** Account registration date */
  registeredAt: Date;
  /** Total number of casts */
  castCount: number;
}

/**
 * Eligibility criteria defined by company.
 */
export interface EligibilityCriteria {
  /** Minimum follower count */
  minFollowers?: number;
  /** Minimum account age in days */
  minAccountAgeDays?: number;
  /** Minimum cast count */
  minCasts?: number;
}

/**
 * Eligibility check result.
 */
export interface EligibilityResult {
  /** Whether user is eligible */
  eligible: boolean;
  /** Reason for ineligibility */
  reason?: 'followers' | 'account_age' | 'activity';
}

// =====================
// Cast Analysis Types (Phase 2)
// =====================

/**
 * Cast data fetched for AI analysis.
 * This data is TEMPORARY and never stored.
 */
export interface NeynarCastData {
  /** Recent casts for theme extraction */
  casts: Array<{
    text: string;
    timestamp: Date;
  }>;
}

/**
 * Extracted themes from casts.
 * This is the ONLY data that may be stored (anonymized).
 */
export interface ExtractedThemes {
  /** Content themes identified */
  themes: string[];
  /** Activity level bucket */
  activityLevel: 'low' | 'medium' | 'high';
}

// =====================
// Data Flow Documentation
// =====================

/**
 * Neynar data flow specification.
 */
export interface NeynarDataFlow {
  /** Where data is fetched */
  fetchPoint: 'server_side_only';
  /** How long data exists */
  retention: 'RAM_only';
  /** What happens after use */
  disposal: 'immediate_deletion';
  /** What data persists */
  persisted: 'anonymized_themes_only';
  /** What is forbidden */
  forbidden: ['raw_casts_storage', 'fid_storage', 'profile_storage'];
}

export const NEYNAR_DATA_FLOW: NeynarDataFlow = {
  fetchPoint: 'server_side_only',
  retention: 'RAM_only',
  disposal: 'immediate_deletion',
  persisted: 'anonymized_themes_only',
  forbidden: ['raw_casts_storage', 'fid_storage', 'profile_storage'],
};

// =====================
// Guard Functions
// =====================

/**
 * Throws if Neynar eligibility is not enabled.
 */
export function requireNeynarEligibility(): void {
  if (!NEYNAR_ELIGIBILITY_ENABLED) {
    throw new Error(
      'Neynar eligibility features are disabled. ' +
      'Enable FEATURES.NEYNAR_ELIGIBILITY in src/lib/config.ts'
    );
  }
}

/**
 * Throws if Neynar casts is not enabled.
 */
export function requireNeynarCasts(): void {
  if (!NEYNAR_CASTS_ENABLED) {
    throw new Error(
      'Neynar cast features are disabled. ' +
      'Enable FEATURES.NEYNAR_CASTS in src/lib/config.ts'
    );
  }
}

// =====================
// Placeholder Functions
// =====================

/**
 * Placeholder for eligibility check.
 * Will be implemented when NEYNAR_ELIGIBILITY is enabled.
 * 
 * @throws Always throws in current phase
 */
export function checkEligibility(
  _fid: number, 
  _criteria: EligibilityCriteria
): never {
  throw new Error(
    'Eligibility check is not implemented. ' +
    'NEYNAR_ELIGIBILITY_ENABLED is false.'
  );
}

/**
 * Placeholder for cast fetching.
 * Will be implemented when NEYNAR_CASTS is enabled.
 * 
 * @throws Always throws in current phase
 */
export function fetchRecentCasts(_fid: number): never {
  throw new Error(
    'Cast fetching is not implemented. ' +
    'NEYNAR_CASTS_ENABLED is false.'
  );
}

/**
 * Placeholder for theme extraction.
 * Will be implemented when NEYNAR_CASTS is enabled.
 * 
 * @throws Always throws in current phase
 */
export function extractThemes(_casts: NeynarCastData): never {
  throw new Error(
    'Theme extraction is not implemented. ' +
    'NEYNAR_CASTS_ENABLED is false.'
  );
}
