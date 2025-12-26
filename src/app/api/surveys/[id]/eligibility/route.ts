/**
 * Survey Eligibility Check API Route
 * 
 * POST /api/surveys/[id]/eligibility - Check user eligibility for a survey
 * 
 * Per docs/llms-full.txt:
 * - "Use client context: Prefill known fields from the client"
 * - Mini App context provides FID without extra auth
 * 
 * Per .cursorrules:
 * - FID is used for eligibility check only (RAM)
 * - FID is DELETED immediately after check
 * - No FID stored in response
 * 
 * This endpoint allows frontend to show eligibility status BEFORE submission
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse, EligibilityCriteria } from '~/lib/db/schema';
import { getSurvey, getSurveyEligibility } from '~/lib/db/surveys';
import { isFeatureEnabled } from '~/lib/config';
import {
  checkEligibility,
  hasAlreadyParticipated,
  EligibilityResult
} from '~/lib/neynar/eligibility';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const EligibilityCheckSchema = z.object({
  fid: z.number().int().positive(),
});

/**
 * Eligibility response with detailed criteria info
 */
interface EligibilityCheckResponse {
  eligible: boolean;
  reason?: string;
  criteria?: {
    minFollowers?: number;
    minAccountAgeDays?: number;
    minCastCount?: number;
    channelId?: string;
    minChannelCasts?: number;
    mustBeChannelMember?: boolean;
    minTokenBalance?: string;
    tokenSymbol?: string;
    mustFollowFid?: number;
  };
  alreadyParticipated?: boolean;
}

/**
 * POST /api/surveys/[id]/eligibility
 * 
 * Check eligibility flow:
 * 1. Validate FID from request
 * 2. Get survey eligibility criteria
 * 3. Check eligibility via Neynar (RAM only)
 * 4. Check duplicate participation
 * 5. DELETE FID from RAM
 * 6. Return eligibility result
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<EligibilityCheckResponse>>> {
  // Temporary identity data - RAM only
  let fid: number | null = null;

  try {
    const { id } = await params;
    const body = await request.json();

    // 1. Validate input
    const parseResult = EligibilityCheckSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid FID provided',
        },
        { status: 400 }
      );
    }

    fid = parseResult.data.fid; // RAM only

    // Check survey exists
    const survey = await getSurvey(id);
    if (!survey) {
      fid = null; // DELETE before return
      return NextResponse.json(
        { success: false, error: 'Quest not found' },
        { status: 404 }
      );
    }

    if (survey.status !== 'ACTIVE') {
      fid = null; // DELETE before return
      return NextResponse.json(
        {
          success: true,
          data: {
            eligible: false,
            reason: 'Quest is not accepting responses'
          }
        },
        { status: 200 }
      );
    }

    // 2. Get eligibility criteria
    const criteria = await getSurveyEligibility(id);

    // If no eligibility criteria, user is eligible
    if (!criteria || !isFeatureEnabled('NEYNAR_ELIGIBILITY')) {
      // Check duplicate participation only
      const alreadyParticipated = await hasAlreadyParticipated(fid, id);
      fid = null; // DELETE before return

      if (alreadyParticipated) {
        return NextResponse.json({
          success: true,
          data: {
            eligible: false,
            reason: 'You have already participated in this quest',
            alreadyParticipated: true,
          }
        });
      }

      return NextResponse.json({
        success: true,
        data: { eligible: true }
      });
    }

    // 3. Check eligibility via Neynar
    const eligibilityResult: EligibilityResult = await checkEligibility(fid, criteria);

    // 4. Check duplicate participation
    const alreadyParticipated = await hasAlreadyParticipated(fid, id);

    // 5. DELETE FID from RAM
    fid = null;

    // 6. Return result with criteria info (for UI display)
    if (alreadyParticipated) {
      return NextResponse.json({
        success: true,
        data: {
          eligible: false,
          reason: 'You have already participated in this quest',
          alreadyParticipated: true,
          criteria: sanitizeCriteria(criteria),
        }
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        eligible: eligibilityResult.eligible,
        reason: eligibilityResult.reason,
        criteria: sanitizeCriteria(criteria),
      }
    });

  } catch (error) {
    // Ensure FID is deleted even on error
    fid = null;

    console.error('Error checking eligibility:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to check eligibility',
      },
      { status: 500 }
    );
  }
}

/**
 * Sanitize criteria for frontend display
 * Only include fields that are set
 */
function sanitizeCriteria(criteria: EligibilityCriteria): EligibilityCheckResponse['criteria'] {
  const result: EligibilityCheckResponse['criteria'] = {};

  if (criteria.minFollowers !== undefined) result.minFollowers = criteria.minFollowers;
  if (criteria.minAccountAgeDays !== undefined) result.minAccountAgeDays = criteria.minAccountAgeDays;
  if (criteria.minCastCount !== undefined) result.minCastCount = criteria.minCastCount;
  if (criteria.channelId) result.channelId = criteria.channelId;
  if (criteria.minChannelCasts !== undefined) result.minChannelCasts = criteria.minChannelCasts;
  if (criteria.mustBeChannelMember) result.mustBeChannelMember = criteria.mustBeChannelMember;
  if (criteria.minTokenBalance) result.minTokenBalance = criteria.minTokenBalance;
  if (criteria.tokenSymbol) result.tokenSymbol = criteria.tokenSymbol;
  if (criteria.mustFollowFid !== undefined) result.mustFollowFid = criteria.mustFollowFid;

  return result;
}

