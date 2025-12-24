/**
 * Feature flags for phased rollout.
 * 
 * This file contains all feature flags for the application.
 * 
 * Per .cursorrules and ARCHITECTURE.md:
 * - Phase 1 (MVP): Eligibility checks enabled
 * - Phase 2: AI segmentation + cast themes
 * - Phase 3: Scientific research extensions
 */

export const FEATURES = {
  // =====================
  // TEST MODE - For Mini App Testing
  // =====================
  
  /**
   * TEST MODE: Bypasses payments and simplifies auth
   * - Payments are free (no actual ETH transfer)
   * - Eligibility checks still run but are more lenient
   * - Dashboard and analytics fully functional
   */
  TEST_MODE: true, // ⚠️ SET TO FALSE FOR PRODUCTION
  
  // =====================
  // PHASE 1 - Active (MVP)
  // =====================
  
  /** Survey creation and management */
  SURVEYS: true,
  
  /** Pool funding and reward payouts */
  PAYMENTS: true,
  
  /** Survey-level analytics */
  ANALYTICS: true,
  
  /** 
   * Identity verification via SIWF
   * Phase 1: ENABLED - Required for eligibility checks
   * FID is extracted on survey submit, used for eligibility, then DELETED
   */
  IDENTITY: true,
  
  /** 
   * Neynar eligibility checking
   * Phase 1: ENABLED - Check followerCount, accountAge, castCount
   * Profile data is RAM-only, never stored
   */
  NEYNAR_ELIGIBILITY: true,
  
  // =====================
  // PHASE 2+ - Disabled
  // =====================
  
  /** 
   * Neynar cast fetching for AI analysis
   * Phase 2: Fetch recent casts for theme extraction
   */
  NEYNAR_CASTS: false,
  
  /** 
   * AI-powered user segmentation
   * Phase 2+: Claude categorizes users based on anonymous features
   */
  AI_SEGMENTATION: false,
} as const;

/**
 * Type for feature flag keys
 */
export type FeatureKey = keyof typeof FEATURES;

/**
 * Check if a feature is enabled.
 * 
 * @param feature - The feature key to check
 * @returns true if enabled, false otherwise
 */
export function isFeatureEnabled(feature: FeatureKey): boolean {
  return FEATURES[feature];
}

/**
 * Require a feature to be enabled.
 * Throws an error if the feature is disabled.
 * 
 * @param feature - The feature key to require
 * @throws Error if feature is disabled
 */
export function requireFeature(feature: FeatureKey): void {
  if (!FEATURES[feature]) {
    throw new Error(`Feature "${feature}" is disabled. Enable it in src/lib/config.ts`);
  }
}

/**
 * Guard for identity-related features.
 * All identity features depend on the base IDENTITY flag.
 */
export function requireIdentity(): void {
  requireFeature('IDENTITY');
}

/**
 * Guard for Neynar eligibility features.
 * Requires both IDENTITY and NEYNAR_ELIGIBILITY.
 */
export function requireNeynarEligibility(): void {
  requireFeature('IDENTITY');
  requireFeature('NEYNAR_ELIGIBILITY');
}

/**
 * Guard for Neynar cast features (Phase 2+).
 * Neynar cast features depend on IDENTITY being enabled.
 */
export function requireNeynarCasts(): void {
  requireFeature('IDENTITY');
  requireFeature('NEYNAR_CASTS');
}

/**
 * Guard for AI segmentation (Phase 2+).
 * AI requires both identity and Neynar casts.
 */
export function requireAI(): void {
  requireFeature('IDENTITY');
  requireFeature('NEYNAR_CASTS');
  requireFeature('AI_SEGMENTATION');
}

/**
 * Check if test mode is enabled.
 * In test mode:
 * - Payments are free (mock tx hash)
 * - Eligibility checks are lenient
 * - Dashboard fully functional
 */
export function isTestMode(): boolean {
  return FEATURES.TEST_MODE;
}
