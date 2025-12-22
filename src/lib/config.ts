/**
 * Feature flags for phased rollout.
 * 
 * This file contains all feature flags for the application.
 * FUTURE features are disabled but architecture supports them.
 */

export const FEATURES = {
  // =====================
  // CURRENT - Active
  // =====================
  
  /** Survey creation and management */
  SURVEYS: true,
  
  /** Pool funding and reward payouts */
  PAYMENTS: true,
  
  /** Survey-level analytics */
  ANALYTICS: true,
  
  // =====================
  // FUTURE - Disabled
  // =====================
  
  /** 
   * Identity verification via SIWF
   * When enabled: FID extraction on survey submit
   */
  IDENTITY: false,
  
  /** 
   * Neynar eligibility checking
   * When enabled: Check followerCount, accountAge, castCount
   */
  NEYNAR_ELIGIBILITY: false,
  
  /** 
   * Neynar cast fetching for AI analysis
   * When enabled: Fetch recent casts for theme extraction
   */
  NEYNAR_CASTS: false,
  
  /** 
   * AI-powered user segmentation
   * When enabled: Claude categorizes users based on anonymous features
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
 * Guard for Neynar-related features.
 * Neynar features depend on IDENTITY being enabled.
 */
export function requireNeynar(): void {
  requireFeature('IDENTITY');
  // At least one Neynar feature must be enabled
  if (!FEATURES.NEYNAR_ELIGIBILITY && !FEATURES.NEYNAR_CASTS) {
    throw new Error('No Neynar features are enabled');
  }
}

/**
 * Guard for AI segmentation.
 * AI requires both identity and Neynar casts.
 */
export function requireAI(): void {
  requireFeature('IDENTITY');
  requireFeature('NEYNAR_CASTS');
  requireFeature('AI_SEGMENTATION');
}

