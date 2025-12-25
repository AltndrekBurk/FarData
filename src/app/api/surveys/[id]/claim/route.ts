/**
 * Survey Claim Signature API Route
 * 
 * POST /api/surveys/[id]/claim - Get signature to claim reward
 * 
 * Flow:
 * 1. User submits survey and passes eligibility
 * 2. User requests claim signature
 * 3. Backend verifies eligibility again and generates signature
 * 4. User uses signature to claim from contract
 * 
 * Per .cursorrules:
 * - FID used for eligibility check only (RAM)
 * - Wallet address used for signature only (RAM)
 * - Neither stored after request
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse } from '~/lib/db/schema';
import { getSurvey, getSurveyEligibility } from '~/lib/db/surveys';
import { isFeatureEnabled } from '~/lib/config';
import { 
  checkEligibility, 
  hasAlreadyParticipated 
} from '~/lib/neynar/eligibility';
import { createClaimSignature, generateNonce } from '~/lib/contracts/signer';
import { hasParticipantClaimed } from '~/lib/contracts/surveyPool';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const ClaimRequestSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  fid: z.number().int().positive().nullable().optional(),
});

interface ClaimSignatureResponse {
  surveyId: string;
  nonce: string;
  signature: string;
  rewardAmount: string;
}

/**
 * POST /api/surveys/[id]/claim
 * 
 * Get signature to claim reward from contract
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<ClaimSignatureResponse>>> {
  // Temporary identity data - RAM only
  let fid: number | null = null;
  let walletAddress: `0x${string}` | null = null;
  
  try {
    const { id } = await params;
    const body = await request.json();
    
    // Validate input
    const parseResult = ClaimRequestSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        { success: false, error: 'Invalid request' },
        { status: 400 }
      );
    }
    
    walletAddress = parseResult.data.walletAddress as `0x${string}`;
    fid = parseResult.data.fid || null;
    
    // Get survey
    const survey = await getSurvey(id);
    if (!survey) {
      walletAddress = null;
      fid = null;
      return NextResponse.json(
        { success: false, error: 'Quest not found' },
        { status: 404 }
      );
    }
    
    if (survey.status !== 'ACTIVE') {
      walletAddress = null;
      fid = null;
      return NextResponse.json(
        { success: false, error: 'Quest is not active' },
        { status: 400 }
      );
    }

    // Always require FID for claim signature issuance in Phase 1.
    // Without this, a caller could request a signature without proving they submitted.
    if (!fid) {
      walletAddress = null;
      fid = null;
      return NextResponse.json(
        { success: false, error: 'FID is required to claim (Mini App context)' },
        { status: 400 }
      );
    }
    
    // Check if already claimed on contract
    const alreadyClaimed = await hasParticipantClaimed(id, walletAddress);
    if (alreadyClaimed) {
      walletAddress = null;
      fid = null;
      return NextResponse.json(
        { success: false, error: 'Reward already claimed' },
        { status: 400 }
      );
    }
    
    // Check eligibility via Neynar
    if (isFeatureEnabled('NEYNAR_ELIGIBILITY')) {
      const eligibility = await getSurveyEligibility(id);
      
      if (eligibility) {
        const eligibilityResult = await checkEligibility(fid, eligibility);
        
        if (!eligibilityResult.eligible) {
          fid = null;
          walletAddress = null;
          return NextResponse.json(
            { 
              success: false, 
              error: eligibilityResult.reason || 'Not eligible for this quest' 
            },
            { status: 403 }
          );
        }
      }
      
      // Check duplicate participation
      const participated = await hasAlreadyParticipated(fid, id);
      if (!participated) {
        fid = null;
        walletAddress = null;
        return NextResponse.json(
          { success: false, error: 'Must complete quest before claiming' },
          { status: 400 }
        );
      }
    }
    
    // Generate nonce and signature
    const nonce = generateNonce();
    const signature = await createClaimSignature(id, walletAddress, nonce);

    // Calculate reward amount
    const rewardAmount = (parseFloat(survey.poolAmount) / survey.targetResponses).toFixed(6);

    // DELETE identity data
    fid = null;
    walletAddress = null;

    return NextResponse.json({
      success: true,
      data: {
        surveyId: id,
        nonce,
        signature,
        rewardAmount,
      },
    });
    
  } catch (error) {
    // Ensure identity data deleted on error
    fid = null;
    walletAddress = null;
    
    console.error('Error generating claim signature:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Failed to generate signature' 
      },
      { status: 500 }
    );
  }
}

