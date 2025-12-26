/**
 * Survey Submission API Route
 * 
 * POST /api/surveys/[id]/submit - Submit survey answers
 * 
 * Per docs/llms-full.txt:
 * - "Use client context: Prefill known fields from the client"
 * - Mini App context provides FID without extra auth
 * 
 * Per .cursorrules Payment Flow:
 * 1. User submits survey
 * 2. Check eligibility via FID (RAM only)
 * 3. Execute payment to wallet
 * 4. DELETE wallet + FID from RAM
 * 5. Store ONLY: surveyId, answers, timestamp, txHash
 * 
 * CRITICAL: No identity data (FID, wallet) is stored with response
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse, SurveyResponse, AnswerSchema } from '~/lib/db/schema';
import { createResponse } from '~/lib/db/responses';
import { getSurvey, getSurveyEligibility, calculateRewardPerResponse } from '~/lib/db/surveys';
import { requireFeature, isFeatureEnabled } from '~/lib/config';
import { 
  checkEligibility, 
  hasAlreadyParticipated, 
  recordParticipation 
} from '~/lib/neynar/eligibility';
import { hasParticipantClaimed } from '~/lib/contracts/surveyPool';
import { createClaimSignature, generateNonce } from '~/lib/contracts/signer';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const SubmitSchema = z.object({
  answers: z.array(AnswerSchema),
  // Payout address - RAM only, NOT stored
  payoutAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  // FID from Mini App context (optional)
  fid: z.number().int().positive().nullable().optional(),
});

/**
 * POST /api/surveys/[id]/submit
 * 
 * Complete survey submission flow:
 * 1. Validate input
 * 2. Get FID from Mini App context (if provided)
 * 3. Check eligibility via Neynar (RAM only)
 * 4. Check duplicate participation
 * 5. Execute payment (RAM only wallet)
 * 6. Store anonymous response
 * 7. DELETE all identity data from RAM
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<
  NextResponse<
    ApiResponse<{
      response: SurveyResponse;
      claim?: { nonce: `0x${string}`; signature: `0x${string}`; rewardAmount: string };
    }>
  >
> {
  // Temporary identity data - RAM only
  let fid: number | null = null;
  let payoutAddress: string | null = null;

  try {
    requireFeature('SURVEYS');

    const { id } = await params;
    const body = await request.json();
    
    // 1. Validate input
    const parseResult = SubmitSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.errors.map(e => e.message).join(', '),
        },
        { status: 400 }
      );
    }
    
    const { answers } = parseResult.data;
    payoutAddress = parseResult.data.payoutAddress; // RAM only
    fid = parseResult.data.fid || null; // From Mini App context

    // If eligibility system is enabled, require FID so we can enforce duplicate prevention (Phase 1 rules).
    if (isFeatureEnabled('NEYNAR_ELIGIBILITY') && !fid) {
      payoutAddress = null;
      return NextResponse.json(
        { success: false, error: 'FID is required to participate in this quest (Mini App context)' },
        { status: 400 }
      );
    }
    
    // Check survey exists and is active
    const survey = await getSurvey(id);
    if (!survey) {
      return NextResponse.json(
        { success: false, error: 'Survey not found' },
        { status: 404 }
      );
    }
    
    if (survey.status !== 'ACTIVE') {
      return NextResponse.json(
        { success: false, error: 'Quest is not accepting responses' },
        { status: 400 }
      );
    }

    // If this wallet already claimed from this quest, block re-submission (server-side, no storage).
    // This does not persist identity; it only checks contract state.
    if (payoutAddress) {
      const alreadyClaimed = await hasParticipantClaimed(id, payoutAddress as `0x${string}`);
      if (alreadyClaimed) {
        fid = null;
        payoutAddress = null;
        return NextResponse.json(
          { success: false, error: 'You have already completed this quest' },
          { status: 403 }
        );
      }
    }
    
    // 2. Check eligibility via Neynar (RAM only)
    // Per docs/llms-full.txt: Use context for personalization/analytics
    if (isFeatureEnabled('NEYNAR_ELIGIBILITY') && fid) {
      const eligibility = await getSurveyEligibility(id);

      if (eligibility) {
        const eligibilityResult = await checkEligibility(fid, eligibility);

        if (!eligibilityResult.eligible) {
          // DELETE identity data before returning error
          fid = null;
          payoutAddress = null;
          
          return NextResponse.json(
            { 
              success: false, 
              error: eligibilityResult.reason || 'Not eligible for this quest' 
            },
            { status: 403 }
          );
        }
      }
      
      // 3. Check duplicate participation
      const alreadyParticipated = await hasAlreadyParticipated(fid, id);
      if (alreadyParticipated) {
        // DELETE identity data before returning error
        fid = null;
        payoutAddress = null;
        
        return NextResponse.json(
          { success: false, error: 'You have already participated in this quest' },
          { status: 403 }
        );
      }
      
      // Record participation (hash only, not FID)
      await recordParticipation(fid, id);
    }
    
    // 4. Execute payment (RAM only wallet)
    let payoutTxHash: string | null = null;
    let payoutAmount: string | null = null;
    let claim: { nonce: `0x${string}`; signature: `0x${string}`; rewardAmount: string } | undefined;

    if (isFeatureEnabled('PAYMENTS') && payoutAddress) {
      payoutAmount = calculateRewardPerResponse(survey);

      // Calculate reward amount
      const rewardAmount = (parseFloat(survey.poolAmount) / survey.targetResponses).toFixed(6);
      const rewardAmountNum = parseFloat(rewardAmount);

      // Only generate claim signature if reward > 0
      // Contract will reject 0 ETH transactions anyway
      if (rewardAmountNum > 0 && !isNaN(rewardAmountNum)) {
        // For MVP: Store pending payment marker
        // In production: Use OnchainKit Transaction Tray
        payoutTxHash = `pending-${Date.now()}`;

        // Generate claim signature NOW (so "Claim Later" doesn't require another backend call).
        // This keeps identity ephemeral and avoids storing wallet/FID anywhere.
        const nonce = generateNonce() as `0x${string}`;
        const signature = (await createClaimSignature(
          id,
          payoutAddress as `0x${string}`,
          nonce
        )) as `0x${string}`;

        claim = { nonce, signature, rewardAmount };
      } else {
        // No reward - no claim signature needed
        console.log(`[Submit] Survey ${id} has no reward (${rewardAmount} ETH), skipping claim signature`);
      }
    }
    
    // 5. Store anonymous response - NO identity data
    const response = await createResponse(
      id,
      answers,
      payoutTxHash,
      payoutAmount
    );

    // 6. DELETE all identity data from RAM
    // Per .cursorrules: "Immediate deletion is mandatory"
    fid = null;
    payoutAddress = null;

    return NextResponse.json(
      {
        success: true,
        data: { response, claim },
      },
      { status: 201 }
    );
  } catch (error) {
    // Ensure identity data is deleted even on error
    fid = null;
    payoutAddress = null;
    
    console.error('Error submitting response:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to submit response',
      },
      { status: 500 }
    );
  }
}
