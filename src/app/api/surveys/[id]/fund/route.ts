/**
 * Pool Funding API Route
 * 
 * POST /api/surveys/[id]/fund - Confirm pool funding
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse, Survey } from '~/lib/db/schema';
import { confirmPoolFunding, getPoolFundingParams } from '~/lib/payments/pool';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

const FundConfirmSchema = z.object({
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
});

/**
 * GET /api/surveys/[id]/fund
 * 
 * Get pool funding parameters.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    requireFeature('PAYMENTS');
    
    const { id } = await params;
    const fundingParams = await getPoolFundingParams(id);
    
    return NextResponse.json({
      success: true,
      data: fundingParams,
    });
  } catch (error) {
    console.error('Error getting funding params:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get funding params',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/surveys/[id]/fund
 * 
 * Confirm pool funding after transaction is confirmed on-chain.
 * Activates the survey.
 */
export async function POST(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<Survey>>> {
  try {
    requireFeature('PAYMENTS');
    
    const { id } = await params;
    const body = await request.json();
    
    // Validate input
    const parseResult = FundConfirmSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.errors.map(e => e.message).join(', '),
        },
        { status: 400 }
      );
    }
    
    const { txHash } = parseResult.data;
    
    const survey = await confirmPoolFunding(id, txHash);
    
    return NextResponse.json({
      success: true,
      data: survey,
    });
  } catch (error) {
    console.error('Error confirming funding:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to confirm funding',
      },
      { status: 500 }
    );
  }
}

