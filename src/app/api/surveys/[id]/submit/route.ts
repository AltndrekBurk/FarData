/**
 * Survey Submission API Route
 * 
 * POST /api/surveys/[id]/submit - Submit survey answers
 * 
 * Per docs/APP_RULES.md Section 6 (Authentication Rules):
 * - Authentication MUST be deferred until survey submission
 * - All auth payloads MUST be verified server-side
 * 
 * Per .cursorrules Payment Flow:
 * 1. User submits survey
 * 2. Verify wallet signature (RAM)
 * 3. Check eligibility via FID (RAM)
 * 4. Execute payment to wallet
 * 5. DELETE wallet + FID from RAM
 * 6. Store ONLY: surveyId, answers, timestamp, txHash
 * 
 * CRITICAL: No identity data (FID, wallet) is stored with response
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { verifyMessage } from 'viem';
import { ApiResponse, SurveyResponse, AnswerSchema } from '~/lib/db/schema';
import { createResponse } from '~/lib/db/responses';
import { getSurvey, getSurveyEligibility, calculateRewardPerResponse } from '~/lib/db/surveys';
import { requireFeature, isFeatureEnabled, isTestMode } from '~/lib/config';
import { 
  checkEligibility, 
  hasAlreadyParticipated, 
  recordParticipation 
} from '~/lib/neynar/eligibility';

interface RouteParams {
  params: Promise<{ id: string }>;
}

// 🧪 TEST MODE: Simplified schema without strict SIWF requirements
const SubmitSchema = z.object({
  answers: z.array(AnswerSchema),
  // SIWF authentication - optional in TEST_MODE
  siwfMessage: z.string().optional(),
  siwfSignature: z.string().optional(),
  siwfNonce: z.string().optional(),
  siwfAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/).optional(),
  siwfFid: z.number().int().positive().optional(),
  // Payout address - RAM only, NOT stored
  payoutAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

/**
 * POST /api/surveys/[id]/submit
 * 
 * Complete survey submission flow:
 * 1. Validate input
 * 2. Verify SIWF (extract FID - RAM only)
 * 3. Check eligibility via Neynar (RAM only)
 * 4. Check duplicate participation
 * 5. Execute payment (RAM only wallet)
 * 6. Store anonymous response
 * 7. DELETE all identity data from RAM
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<SurveyResponse>>> {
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
    
    const { answers, siwfMessage, siwfSignature, siwfNonce, siwfAddress, siwfFid } = parseResult.data;
    payoutAddress = parseResult.data.payoutAddress; // RAM only
    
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
        { success: false, error: 'Survey is not accepting responses' },
        { status: 400 }
      );
    }
    
    // 2. Verify SIWF - Extract FID (RAM only)
    // Per docs/llms-full.txt: "Server verification: Verify any signed payloads"
    if (isFeatureEnabled('IDENTITY')) {
      // 🧪 TEST MODE: Skip SIWF verification, use mock FID
      if (isTestMode()) {
        console.log('[TEST MODE] Skipping SIWF verification');
        console.log('[TEST MODE] Using mock FID: 12345');
        fid = 12345; // Mock FID for testing
      } else {
        // PRODUCTION: Full SIWF verification
        if (!siwfMessage || !siwfSignature || !siwfAddress || !siwfFid) {
          return NextResponse.json(
            { success: false, error: 'SIWF authentication required' },
            { status: 401 }
          );
        }
        
        // Verify signature using viem (server-side safe)
        const isValid = await verifyMessage({
          address: siwfAddress as `0x${string}`,
          message: siwfMessage,
          signature: siwfSignature as `0x${string}`,
        });
        
        if (!isValid) {
          return NextResponse.json(
            { success: false, error: 'SIWF verification failed - invalid signature' },
            { status: 401 }
          );
        }
        
        // Domain binding check per docs/llms-full.txt
        if (!siwfMessage.includes('fardata.vercel.app')) {
          return NextResponse.json(
            { success: false, error: 'SIWF verification failed - domain mismatch' },
            { status: 401 }
          );
        }
        
        fid = siwfFid; // RAM only - will be deleted
      }
      
      // 3. Check eligibility via Neynar (RAM only)
      if (isFeatureEnabled('NEYNAR_ELIGIBILITY')) {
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
                error: eligibilityResult.reason || 'Not eligible for this survey' 
              },
              { status: 403 }
            );
          }
        }
        
        // 4. Check duplicate participation
        const alreadyParticipated = await hasAlreadyParticipated(fid, id);
        if (alreadyParticipated) {
          // DELETE identity data before returning error
          fid = null;
          payoutAddress = null;
          
          return NextResponse.json(
            { success: false, error: 'You have already participated in this survey' },
            { status: 403 }
          );
        }
        
        // Record participation (hash only, not FID)
        await recordParticipation(fid, id);
      }
    }
    
    // 5. Execute payment (RAM only wallet)
    let payoutTxHash: string | null = null;
    let payoutAmount: string | null = null;
    
    if (isFeatureEnabled('PAYMENTS') && payoutAddress) {
      payoutAmount = calculateRewardPerResponse(survey);
      
      if (isTestMode()) {
        // 🧪 TEST MODE: Free payments with mock tx hash
        payoutTxHash = `test-tx-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        console.log(`[TEST MODE] Mock payment: ${payoutAmount} ${survey.poolToken} to ${payoutAddress}`);
      } else {
        // PRODUCTION: Execute actual payment on Base chain
        // TODO: Use OnchainKit Transaction Tray
        payoutTxHash = `pending-${Date.now()}`;
        
        // Payment would be executed here:
        // const txHash = await executePayment(payoutAddress, payoutAmount, survey.poolToken);
        // payoutTxHash = txHash;
      }
    }
    
    // 6. Store anonymous response - NO identity data
    const response = await createResponse(
      id,
      answers,
      payoutTxHash,
      payoutAmount
    );
    
    // 7. DELETE all identity data from RAM
    // Per .cursorrules: "Immediate deletion is mandatory"
    fid = null;
    payoutAddress = null;
    
    return NextResponse.json(
      {
        success: true,
        data: response,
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
