/**
 * Survey Submission API Route
 * 
 * POST /api/surveys/[id]/submit - Submit survey answers
 * 
 * IMPORTANT: No identity verification in current phase.
 * Only wallet address is collected for payout purposes.
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse, SurveyResponse, AnswerSchema } from '~/lib/db/schema';
import { createResponse } from '~/lib/db/responses';
import { getSurvey } from '~/lib/db/surveys';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const SubmitSchema = z.object({
  answers: z.array(AnswerSchema),
  payoutAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
});

/**
 * POST /api/surveys/[id]/submit
 * 
 * Submit survey answers anonymously.
 * 
 * CURRENT PHASE:
 * - No authentication required
 * - No eligibility checks
 * - No identity storage
 * 
 * Only payout address is collected.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<SurveyResponse>>> {
  try {
    requireFeature('SURVEYS');
    
    const { id } = await params;
    const body = await request.json();
    
    // Validate input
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
    
    const { answers, payoutAddress } = parseResult.data;
    
    // Check survey exists and is active
    const survey = await getSurvey(id);
    if (!survey) {
      return NextResponse.json(
        {
          success: false,
          error: 'Survey not found',
        },
        { status: 404 }
      );
    }
    
    if (survey.status !== 'ACTIVE') {
      return NextResponse.json(
        {
          success: false,
          error: 'Survey is not accepting responses',
        },
        { status: 400 }
      );
    }
    
    // =====================================================
    // FUTURE: Identity & Eligibility Check
    // =====================================================
    // When FEATURES.IDENTITY is enabled:
    // 1. Verify SIWF signature
    // 2. Extract FID
    // 3. Check eligibility via Neynar
    // 4. DELETE FID immediately after check
    // 
    // if (FEATURES.IDENTITY) {
    //   requireIdentity();
    //   // Identity check would go here
    // }
    // =====================================================
    
    // Create anonymous response
    const response = await createResponse(id, answers, payoutAddress);
    
    return NextResponse.json(
      {
        success: true,
        data: response,
      },
      { status: 201 }
    );
  } catch (error) {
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

