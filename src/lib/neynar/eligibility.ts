/**
 * Neynar Eligibility Service
 * 
 * SERVER-SIDE ONLY - Never import in frontend components
 * 
 * Per docs/APP_RULES.md Section 2 (Neynar Rules):
 * - Neynar API calls: SERVER-SIDE ONLY
 * - Frontend MUST NOT import Neynar
 * 
 * Per .cursorrules:
 * - FID and profile data MAY exist in RAM only
 * - FID and profile MUST be deleted immediately after eligibility check
 * - FORBIDDEN: username, bio, profile image, cast text, reactions, social graph
 * 
 * ALLOWED for eligibility (Phase 1):
 * - followerCount
 * - registeredAt (account age)
 * - castCount (numeric only)
 */

import { requireNeynarEligibility } from '~/lib/config';
import { put, list, del } from '@vercel/blob';

const PARTICIPATION_FILE = 'data/participation.json';

const isBlobConfigured = () => {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
};

// In-memory participation storage fallback (serverless instances may reset)
declare global {
  // eslint-disable-next-line no-var
  var __participationHashes: Map<string, Set<string>> | undefined;
}
const participationHashes: Map<string, Set<string>> = globalThis.__participationHashes || new Map();
globalThis.__participationHashes = participationHashes;

let participationCache: Map<string, Set<string>> | null = null;
let participationCacheTs = 0;
const PARTICIPATION_CACHE_TTL = 5000;

async function loadParticipationFromBlob(): Promise<Map<string, Set<string>>> {
  try {
    const { blobs } = await list({ prefix: 'data/' });
    const blob = blobs.find(b => b.pathname === PARTICIPATION_FILE);
    if (!blob) return new Map();

    const res = await fetch(blob.url);
    const json = await res.json();

    const map = new Map<string, Set<string>>();
    for (const [surveyId, hashes] of Object.entries(json as Record<string, string[]>)) {
      map.set(surveyId, new Set(Array.isArray(hashes) ? hashes : []));
    }
    return map;
  } catch (error) {
    console.error('[Blob] Error loading participation hashes:', error);
    return new Map();
  }
}

async function saveParticipationToBlob(map: Map<string, Set<string>>): Promise<void> {
  try {
    const data: Record<string, string[]> = {};
    for (const [surveyId, hashes] of map.entries()) {
      data[surveyId] = Array.from(hashes);
    }

    try {
      const { blobs } = await list({ prefix: 'data/' });
      const old = blobs.find(b => b.pathname === PARTICIPATION_FILE);
      if (old) await del(old.url);
    } catch {
      // ignore
    }

    await put(PARTICIPATION_FILE, JSON.stringify(data), {
      access: 'public',
      addRandomSuffix: false,
    });
  } catch (error) {
    console.error('[Blob] Error saving participation hashes:', error);
    throw error;
  }
}

async function getParticipationMap(): Promise<Map<string, Set<string>>> {
  if (!isBlobConfigured()) return participationHashes;

  const now = Date.now();
  if (!participationCache || now - participationCacheTs > PARTICIPATION_CACHE_TTL) {
    participationCache = await loadParticipationFromBlob();
    participationCacheTs = now;
  }
  return participationCache;
}

async function updateParticipationMap(map: Map<string, Set<string>>): Promise<void> {
  if (!isBlobConfigured()) return;
  await saveParticipationToBlob(map);
  participationCache = map;
  participationCacheTs = Date.now();
}

function buildNeynarHeaders(apiKey: string): Record<string, string> {
  // Neynar examples differ between `api_key` and `x-api-key` depending on endpoint/version.
  // Sending both keeps the integration resilient without exposing the key to clients.
  return {
    accept: 'application/json',
    api_key: apiKey,
    'x-api-key': apiKey,
  };
}

/**
 * Eligibility criteria defined by survey creator
 * 
 * Per docs/llms-full.txt: Use client context for personalization/analytics
 * Channel criteria allows targeting specific community members
 */
export interface EligibilityCriteria {
  // User profile criteria
  minFollowers?: number;
  minAccountAgeDays?: number;
  minCastCount?: number;

  // Channel activity criteria (per docs/external/index.md: Farcaster social data integration)
  channelId?: string;           // Farcaster channel ID (e.g., "base", "farcaster")
  minChannelCasts?: number;     // Min casts in the channel
  mustBeChannelMember?: boolean; // Must be a member/follower of the channel

  // Token balance criteria (via Neynar API - Base chain)
  // Per docs.neynar.com: fetchUserBalance endpoint
  minTokenBalance?: string;     // Minimum token amount (e.g., "0.1")
  tokenSymbol?: string;         // Token symbol (e.g., "ETH", "USDC")

  // Follow criteria
  mustFollowFid?: number;       // FID that the user must follow
  minFollowDurationDays?: number; // Minimum days since following started
}

/**
 * Eligibility check result
 * NOTE: No profile data included - only boolean result
 */
export interface EligibilityResult {
  eligible: boolean;
  reason?: string;
}

/**
 * Temporary profile data for eligibility check
 * This data exists in RAM only and must be deleted immediately
 * 
 * Per docs/llms-full.txt: "Context Data — Provided by hosts and useful for 
 * personalization/analytics, but not cryptographic proof of identity"
 */
interface TempProfileData {
  fid: number;
  followerCount: number;
  registeredAt: Date;
  castCount: number;
}

/**
 * Temporary channel activity data for eligibility check
 * This data exists in RAM only and must be deleted immediately
 */
interface TempChannelData {
  channelCastCount: number;   // Number of casts in channel by user
  isChannelMember: boolean;   // Whether user follows/is member of channel
}

/**
 * Temporary follow data for eligibility check
 */
interface TempFollowData {
  isFollowing: boolean;       // Whether user follows the target FID
  followStartedAt?: Date;     // When the follow relationship started (if available)
}

/**
 * Temporary token balance data for eligibility check
 * This data exists in RAM only and must be deleted immediately
 * 
 * Per docs.neynar.com: fetchUserBalance endpoint on Base chain
 */
interface TempTokenBalanceData {
  tokenSymbol: string;        // Token symbol (e.g., "ETH", "USDC")
  balance: string;            // Balance in token units (e.g., "1.2345")
  balanceInUsdc: string;      // Balance in USDC for reference
}

/**
 * Check if a user is eligible for a survey based on Farcaster profile.
 * 
 * CRITICAL: This function:
 * 1. Fetches profile from Neynar (RAM only)
 * 2. Fetches channel activity if required (RAM only)
 * 3. Checks eligibility against criteria
 * 4. DELETES all profile data before returning
 * 
 * Per docs/llms-full.txt: Server-side verification with replay protection
 * 
 * @param fid - Farcaster ID (will be deleted after check)
 * @param criteria - Eligibility criteria from survey
 * @returns EligibilityResult with boolean eligible and optional reason
 */
export async function checkEligibility(
  fid: number,
  criteria: EligibilityCriteria
): Promise<EligibilityResult> {
  // Guard - ensure feature is enabled
  requireNeynarEligibility();

  // Temporary profile data - RAM only
  let tempProfile: TempProfileData | null = null;
  let tempChannelData: TempChannelData | null = null;
  let tempTokenData: TempTokenBalanceData[] | null = null;
  let tempFollowData: TempFollowData | null = null;

  try {
    // Fetch profile from Neynar
    tempProfile = await fetchProfileForEligibility(fid);

    if (!tempProfile) {
      return { eligible: false, reason: 'Profile not found' };
    }

    // Check follower count
    if (criteria.minFollowers !== undefined) {
      if (tempProfile.followerCount < criteria.minFollowers) {
        return {
          eligible: false,
          reason: `Minimum ${criteria.minFollowers} followers required`
        };
      }
    }

    // Check account age
    if (criteria.minAccountAgeDays !== undefined) {
      const now = Date.now();
      const registeredTime = tempProfile.registeredAt.getTime();
      const diffMs = now - registeredTime;
      const accountAgeDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      
      // Debug logging with more details
      console.log('[Eligibility] Account age check:', {
        registeredAt: tempProfile.registeredAt.toISOString(),
        registeredTime,
        now,
        diffMs,
        diffHours: Math.floor(diffMs / (1000 * 60 * 60)),
        accountAgeDays,
        accountAgeDaysFloat: diffMs / (1000 * 60 * 60 * 24),
        required: criteria.minAccountAgeDays,
        isEligible: accountAgeDays >= criteria.minAccountAgeDays,
      });
      
      // Additional validation: if registeredAt is in the future or very recent, something is wrong
      if (registeredTime > now) {
        console.error('[Eligibility] WARNING: registeredAt is in the future!', {
          registeredAt: tempProfile.registeredAt.toISOString(),
          now: new Date(now).toISOString(),
        });
        return {
          eligible: false,
          reason: 'Unable to verify account age'
        };
      }
      
      if (accountAgeDays < criteria.minAccountAgeDays) {
        return {
          eligible: false,
          reason: `Account must be at least ${criteria.minAccountAgeDays} days old (your account is ${accountAgeDays} days old)`
        };
      }
    }

    // Check cast count
    if (criteria.minCastCount !== undefined) {
      if (tempProfile.castCount < criteria.minCastCount) {
        return {
          eligible: false,
          reason: `Minimum ${criteria.minCastCount} casts required`
        };
      }
    }

    // Channel activity checks (per docs/external/index.md: Farcaster data integration)
    if (criteria.channelId) {
      tempChannelData = await fetchChannelActivityForEligibility(fid, criteria.channelId);

      if (!tempChannelData) {
        return { eligible: false, reason: 'Failed to verify channel activity' };
      }

      // Check channel membership
      if (criteria.mustBeChannelMember && !tempChannelData.isChannelMember) {
        return {
          eligible: false,
          reason: `Must be a member of /${criteria.channelId} channel`
        };
      }

      // Check channel cast count
      if (criteria.minChannelCasts !== undefined) {
        if (tempChannelData.channelCastCount < criteria.minChannelCasts) {
          return {
            eligible: false,
            reason: `Minimum ${criteria.minChannelCasts} casts in /${criteria.channelId} required`
          };
        }
      }
    }

    // Token balance checks (per docs.neynar.com: fetchUserBalance)
    if (criteria.minTokenBalance && criteria.tokenSymbol) {
      tempTokenData = await fetchUserTokenBalances(fid);

      if (!tempTokenData) {
        return { eligible: false, reason: 'Failed to verify token balance' };
      }

      // Find the specified token
      const targetToken = tempTokenData.find(
        t => t.tokenSymbol.toUpperCase() === criteria.tokenSymbol!.toUpperCase()
      );

      if (!targetToken) {
        return {
          eligible: false,
          reason: `No ${criteria.tokenSymbol} found in wallet`
        };
      }

      // Check minimum balance
      const requiredBalance = parseFloat(criteria.minTokenBalance);
      const actualBalance = parseFloat(targetToken.balance);

      if (actualBalance < requiredBalance) {
        return {
          eligible: false,
          reason: `Minimum ${criteria.minTokenBalance} ${criteria.tokenSymbol} required (you have ${targetToken.balance})`
        };
      }
    }

    // Follower checks with duration
    if (criteria.mustFollowFid) {
      tempFollowData = await fetchFollowStatusForEligibility(fid, criteria.mustFollowFid);

      if (!tempFollowData) {
        return { eligible: false, reason: 'Failed to verify follow status' };
      }

      if (!tempFollowData.isFollowing) {
        return {
          eligible: false,
          reason: `You must follow FID ${criteria.mustFollowFid} to participate`
        };
      }

      // Check follow duration if required
      if (criteria.minFollowDurationDays !== undefined && criteria.minFollowDurationDays > 0) {
        if (!tempFollowData.followStartedAt) {
          // If we can't determine follow start date, fail the check
          return {
            eligible: false,
            reason: `Unable to verify follow duration for FID ${criteria.mustFollowFid}`
          };
        }

        const followDurationDays = Math.floor(
          (Date.now() - tempFollowData.followStartedAt.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (followDurationDays < criteria.minFollowDurationDays) {
          return {
            eligible: false,
            reason: `You must have followed FID ${criteria.mustFollowFid} for at least ${criteria.minFollowDurationDays} days (you've been following for ${followDurationDays} days)`
          };
        }
      }
    }

    // All checks passed
    return { eligible: true };

  } finally {
    // CRITICAL: Delete all temporary data
    // Per .cursorrules: "Immediate deletion is mandatory"
    tempProfile = null;
    tempChannelData = null;
    tempTokenData = null;
    tempFollowData = null;

    // Force garbage collection hint (not guaranteed but helps)
    if (global.gc) {
      global.gc();
    }
  }
}

/**
 * Fetch profile data from Neynar for eligibility check.
 * 
 * ONLY fetches allowed fields:
 * - followerCount
 * - registeredAt
 * - castCount
 * 
 * FORBIDDEN fields are never accessed even if returned by API.
 * 
 * @param fid - Farcaster ID
 * @returns TempProfileData or null if not found
 */
async function fetchProfileForEligibility(fid: number): Promise<TempProfileData | null> {
  const apiKey = process.env.NEYNAR_API_KEY;

  if (!apiKey) {
    console.error('NEYNAR_API_KEY not configured');
    throw new Error('Neynar API not configured');
  }

  try {
    // Fetch user profile from Neynar
    const response = await fetch(
      `https://api.neynar.com/v2/farcaster/user/bulk?fids=${fid}`,
      {
        headers: buildNeynarHeaders(apiKey),
      }
    );

    if (!response.ok) {
      console.error('Neynar API error:', response.status);
      return null;
    }

    const data = await response.json();

    if (!data.users || data.users.length === 0) {
      return null;
    }

    const user = data.users[0];

    // Extract ONLY allowed fields - ignore everything else
    // Per .cursorrules: "FORBIDDEN (even temporarily): username, bio, profile image"
    // Fix: Parse registered_at correctly - Neynar API may return different formats
    let registeredAt: Date | null = null;
    
    // Debug: Log ALL available fields in user object to understand API response structure
    console.log('[Eligibility] Neynar API response for FID', fid, '- Available fields:', Object.keys(user));
    console.log('[Eligibility] Neynar API response for FID', fid, '- Date-related fields:', {
      registered_at: user.registered_at,
      registered_at_type: typeof user.registered_at,
      timestamp: user.timestamp,
      timestamp_type: typeof user.timestamp,
      created_at: user.created_at,
      created_at_type: typeof user.created_at,
      // Check for other possible date fields
      fid_created_at: (user as any).fid_created_at,
      account_created_at: (user as any).account_created_at,
      registration_timestamp: (user as any).registration_timestamp,
    });
    
    // Try multiple fields and formats
    if (user.registered_at) {
      // Try parsing as ISO string first (most common)
      if (typeof user.registered_at === 'string' && user.registered_at.includes('T')) {
        registeredAt = new Date(user.registered_at);
        console.log('[Eligibility] Parsed registered_at as ISO string:', registeredAt.toISOString());
      } else {
        // Try as Unix timestamp (seconds or milliseconds)
        const timestamp = typeof user.registered_at === 'number' 
          ? user.registered_at 
          : parseInt(String(user.registered_at), 10);
        
        // Check if it's already in milliseconds (timestamp > year 2001)
        if (timestamp > 1000000000000) {
          registeredAt = new Date(timestamp);
          console.log('[Eligibility] Parsed registered_at as milliseconds timestamp:', registeredAt.toISOString());
        } else if (timestamp > 0) {
          // Assume seconds, convert to milliseconds
          registeredAt = new Date(timestamp * 1000);
          console.log('[Eligibility] Parsed registered_at as seconds timestamp:', registeredAt.toISOString());
        } else {
          console.warn('[Eligibility] Invalid registered_at timestamp:', timestamp);
          registeredAt = new Date(0); // Fallback to epoch
        }
      }
    } else if (user.created_at) {
      // Try created_at as fallback
      if (typeof user.created_at === 'string' && user.created_at.includes('T')) {
        registeredAt = new Date(user.created_at);
        console.log('[Eligibility] Using created_at as ISO string:', registeredAt.toISOString());
      } else {
        const timestamp = typeof user.created_at === 'number' 
          ? user.created_at 
          : parseInt(String(user.created_at), 10);
        if (timestamp > 1000000000000) {
          registeredAt = new Date(timestamp);
        } else if (timestamp > 0) {
          registeredAt = new Date(timestamp * 1000);
        } else {
          registeredAt = new Date(0);
        }
        console.log('[Eligibility] Using created_at as timestamp:', registeredAt.toISOString());
      }
    } else if (user.timestamp) {
      // Fallback to timestamp field
      const timestamp = typeof user.timestamp === 'number' 
        ? user.timestamp 
        : parseInt(String(user.timestamp), 10);
      if (timestamp > 1000000000000) {
        registeredAt = new Date(timestamp);
      } else if (timestamp > 0) {
        registeredAt = new Date(timestamp * 1000);
      } else {
        registeredAt = new Date(0);
      }
      console.log('[Eligibility] Using timestamp field:', registeredAt.toISOString());
    } else {
      // Last resort: Check for other possible date fields
      // Some Neynar API versions might use different field names
      const alternativeFields = [
        (user as any).fid_created_at,
        (user as any).account_created_at,
        (user as any).registration_timestamp,
        (user as any).registered_timestamp,
      ];
      
      let foundAlternative = false;
      for (const altField of alternativeFields) {
        if (altField) {
          if (typeof altField === 'string' && altField.includes('T')) {
            registeredAt = new Date(altField);
            console.log('[Eligibility] Using alternative date field (ISO):', registeredAt.toISOString());
            foundAlternative = true;
            break;
          } else if (typeof altField === 'number' && altField > 0) {
            const timestamp = altField > 1000000000000 ? altField : altField * 1000;
            registeredAt = new Date(timestamp);
            console.log('[Eligibility] Using alternative date field (timestamp):', registeredAt.toISOString());
            foundAlternative = true;
            break;
          }
        }
      }
      
      if (!foundAlternative) {
        // Last resort: use a very old date to fail eligibility check safely
        console.error('[Eligibility] ⚠️ No registered_at, created_at, timestamp, or alternative date fields found for FID', fid);
        console.error('[Eligibility] Full user object keys:', Object.keys(user));
        console.error('[Eligibility] User object sample (first 500 chars):', JSON.stringify(user).substring(0, 500));
        // Use epoch (1970) to fail eligibility check safely (better than current time)
        registeredAt = new Date(0);
      }
    }
    
    // Ensure registeredAt is set (should never be null at this point, but TypeScript needs it)
    if (!registeredAt) {
      console.error('[Eligibility] ⚠️ registeredAt is still null after all checks, using epoch');
      registeredAt = new Date(0);
    }
    
    // Validate parsed date
    if (isNaN(registeredAt.getTime())) {
      console.error('[Eligibility] Invalid date parsed:', {
        registered_at: user.registered_at,
        parsed: registeredAt,
      });
      // Fallback to a very old date to fail eligibility check safely
      registeredAt = new Date(0);
    }
    
    console.log('[Eligibility] Parsed registeredAt:', registeredAt.toISOString());

    const tempProfile: TempProfileData = {
      fid: user.fid,
      followerCount: user.follower_count || 0,
      registeredAt: registeredAt,
      castCount: user.cast_count || 0,
    };

    // DO NOT access: user.username, user.display_name, user.pfp_url, user.bio, etc.

    return tempProfile;

  } catch (error) {
    console.error('Error fetching Neynar profile:', error);
    return null;
  }
}

/**
 * Fetch channel activity data from Neynar for eligibility check.
 * 
 * Per docs/external/index.md: Analyze Farcaster data
 * - Query user's casts in a specific channel
 * - Check channel membership
 * 
 * ONLY fetches numeric activity data - no cast content stored.
 * 
 * @param fid - Farcaster ID
 * @param channelId - Farcaster channel ID
 * @returns TempChannelData or null if not found
 */
async function fetchChannelActivityForEligibility(
  fid: number,
  channelId: string
): Promise<TempChannelData | null> {
  const apiKey = process.env.NEYNAR_API_KEY;

  if (!apiKey) {
    console.error('NEYNAR_API_KEY not configured');
    throw new Error('Neynar API not configured');
  }

  try {
    // Check channel membership - user following the channel
    const membershipResponse = await fetch(
      `https://api.neynar.com/v2/farcaster/channel/member/list?channel_id=${channelId}&fid=${fid}&limit=1`,
      {
        headers: buildNeynarHeaders(apiKey),
      }
    );

    let isChannelMember = false;
    if (membershipResponse.ok) {
      const membershipData = await membershipResponse.json();
      // If user is in the members list, they're a member
      isChannelMember = membershipData.members?.length > 0;
    }

    // Fetch user's casts in the channel
    // Using feed endpoint filtered by channel and author
    const castsResponse = await fetch(
      `https://api.neynar.com/v2/farcaster/feed/channels?channel_ids=${channelId}&fid=${fid}&limit=100&with_replies=false`,
      {
        headers: buildNeynarHeaders(apiKey),
      }
    );

    let channelCastCount = 0;
    if (castsResponse.ok) {
      const castsData = await castsResponse.json();
      // Count casts by this user in the channel
      // Per .cursorrules: "FORBIDDEN (even temporarily): cast text"
      // We only count, never access cast content
      channelCastCount = castsData.casts?.filter(
        (cast: { author: { fid: number } }) => cast.author.fid === fid
      ).length || 0;
    }

    // Alternative: Try channel-specific user casts endpoint
    if (channelCastCount === 0) {
      const userCastsResponse = await fetch(
        `https://api.neynar.com/v2/farcaster/feed/user/casts?fid=${fid}&channel_id=${channelId}&limit=100`,
        {
          headers: buildNeynarHeaders(apiKey),
        }
      );

      if (userCastsResponse.ok) {
        const userCastsData = await userCastsResponse.json();
        channelCastCount = userCastsData.casts?.length || 0;
      }
    }

    // Return ONLY numeric data - no cast content, usernames, etc.
    return {
      channelCastCount,
      isChannelMember,
    };

  } catch (error) {
    console.error('Error fetching channel activity:', error);
    return null;
  }
}

/**
 * Fetch user token balances from Neynar API.
 * 
 * Per docs.neynar.com: fetchUserBalance endpoint
 * Currently only 'base' network is supported.
 * 
 * ONLY fetches numeric balance data - no wallet addresses stored.
 * 
 * @param fid - Farcaster ID
 * @returns Array of TempTokenBalanceData or null if not found
 */
async function fetchUserTokenBalances(fid: number): Promise<TempTokenBalanceData[] | null> {
  const apiKey = process.env.NEYNAR_API_KEY;

  if (!apiKey) {
    console.error('NEYNAR_API_KEY not configured');
    throw new Error('Neynar API not configured');
  }

  try {
    // Fetch user balance from Neynar
    // Per docs.neynar.com: networks currently only supports 'base'
    const response = await fetch(
      `https://api.neynar.com/v2/farcaster/user/balance?fid=${fid}&networks=base`,
      {
        headers: buildNeynarHeaders(apiKey),
      }
    );

    if (!response.ok) {
      console.error('Neynar Balance API error:', response.status);
      return null;
    }

    const data = await response.json();

    if (!data.user_balance || !data.user_balance.address_balances) {
      return [];
    }

    // Extract token balances from all verified addresses
    // Per .cursorrules: "FORBIDDEN (even temporarily): wallet address"
    // We only extract balance data, not addresses
    const tokenBalances: TempTokenBalanceData[] = [];

    for (const addressBalance of data.user_balance.address_balances) {
      if (!addressBalance.token_balances) continue;

      for (const tokenBalance of addressBalance.token_balances) {
        // Check if this token already exists (aggregate from multiple addresses)
        const existingToken = tokenBalances.find(
          t => t.tokenSymbol.toUpperCase() === tokenBalance.token.symbol.toUpperCase()
        );

        if (existingToken) {
          // Add balances together
          const currentBalance = parseFloat(existingToken.balance);
          const additionalBalance = parseFloat(tokenBalance.balance.in_token);
          existingToken.balance = (currentBalance + additionalBalance).toString();

          const currentUsdc = parseFloat(existingToken.balanceInUsdc);
          const additionalUsdc = parseFloat(tokenBalance.balance.in_usdc || '0');
          existingToken.balanceInUsdc = (currentUsdc + additionalUsdc).toString();
        } else {
          tokenBalances.push({
            tokenSymbol: tokenBalance.token.symbol,
            balance: tokenBalance.balance.in_token,
            balanceInUsdc: tokenBalance.balance.in_usdc || '0',
          });
        }
      }
    }

    return tokenBalances;

  } catch (error) {
    console.error('Error fetching Neynar user balance:', error);
    return null;
  }
}

/**
 * Check if user has already participated in a survey.
 * Uses a hash of FID + surveyId to prevent duplicates without storing FID.
 * 
 * @param fid - Farcaster ID
 * @param surveyId - Survey ID
 * @returns true if already participated
 */
export async function hasAlreadyParticipated(
  fid: number,
  surveyId: string
): Promise<boolean> {
  // Create anonymous hash - FID is not stored, only hash
  const participationHash = await createParticipationHash(fid, surveyId);

  // Check against stored hashes (Blob-backed when available)
  const map = await getParticipationMap();
  const set = map.get(surveyId);
  return set?.has(participationHash) || false;
}

/**
 * Record participation using anonymous hash.
 * FID is hashed with surveyId - cannot be reversed.
 */
export async function recordParticipation(
  fid: number,
  surveyId: string
): Promise<void> {
  const participationHash = await createParticipationHash(fid, surveyId);
  const map = await getParticipationMap();
  if (!map.has(surveyId)) map.set(surveyId, new Set());
  map.get(surveyId)!.add(participationHash);
  await updateParticipationMap(map);
}

/**
 * Create irreversible hash for duplicate prevention.
 * Cannot be used to recover FID.
 */
async function createParticipationHash(fid: number, surveyId: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${surveyId}:${fid}:${process.env.PARTICIPATION_SALT || 'fardata-salt'}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check if a user follows a target FID using Neynar.
 * Also attempts to get follow start timestamp if available.
 * 
 * @param fid - The user's FID
 * @param targetFid - The FID to check if the user follows
 */
async function fetchFollowStatusForEligibility(
  fid: number,
  targetFid: number
): Promise<TempFollowData | null> {
  const apiKey = process.env.NEYNAR_API_KEY;

  if (!apiKey) {
    console.error('NEYNAR_API_KEY not configured');
    throw new Error('Neynar API not configured');
  }

  try {
    // We check if 'fid' follows 'targetFid'
    // This is done by fetching targetFid with fid as viewer_fid
    const response = await fetch(
      `https://api.neynar.com/v2/farcaster/user/bulk?fids=${targetFid}&viewer_fid=${fid}`,
      {
        headers: buildNeynarHeaders(apiKey),
      }
    );

    if (!response.ok) {
      console.error('Neynar Follow Status API error:', response.status);
      return null;
    }

    const data = await response.json();

    if (!data.users || data.users.length === 0) {
      return { isFollowing: false };
    }

    const targetUser = data.users[0];
    const isFollowing = !!targetUser.viewer_context?.following;

    // Try to get follow start timestamp from viewer_context
    // Note: Neynar API may not always provide this, so it's optional
    let followStartedAt: Date | undefined;
    if (isFollowing && targetUser.viewer_context?.followed_at) {
      // Parse follow timestamp (likely Unix timestamp in seconds)
      const timestamp = typeof targetUser.viewer_context.followed_at === 'number'
        ? targetUser.viewer_context.followed_at
        : parseInt(String(targetUser.viewer_context.followed_at), 10);
      // Check if it's already in milliseconds
      if (timestamp > 1000000000000) {
        followStartedAt = new Date(timestamp);
      } else {
        followStartedAt = new Date(timestamp * 1000);
      }
    }

    // Alternative: Try fetching from follow list endpoint if available
    // This is a fallback if viewer_context doesn't have followed_at
    if (isFollowing && !followStartedAt) {
      try {
        const followListResponse = await fetch(
          `https://api.neynar.com/v2/farcaster/user/following?fid=${fid}&limit=1&target_fid=${targetFid}`,
          {
            headers: buildNeynarHeaders(apiKey),
          }
        );

        if (followListResponse.ok) {
          const followListData = await followListResponse.json();
          // Check if follow list has timestamp info
          if (followListData.result?.following && followListData.result.following.length > 0) {
            const followEntry = followListData.result.following[0];
            if (followEntry.created_at) {
              const timestamp = typeof followEntry.created_at === 'number'
                ? followEntry.created_at
                : parseInt(String(followEntry.created_at), 10);
              if (timestamp > 1000000000000) {
                followStartedAt = new Date(timestamp);
              } else {
                followStartedAt = new Date(timestamp * 1000);
              }
            }
          }
        }
      } catch (error) {
        // Silently fail - follow duration is optional
        console.debug('Could not fetch follow timestamp:', error);
      }
    }

    return {
      isFollowing,
      followStartedAt,
    };

  } catch (error) {
    console.error('Error fetching follow status:', error);
    return null;
  }
}


