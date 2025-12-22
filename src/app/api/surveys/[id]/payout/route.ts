/**
 * Payout API Route
 * 
 * GET /api/surveys/[id]/payout - List pending payouts
 * POST /api/surveys/[id]/payout - Process a payout
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiResponse } from '~/lib/db/schema';
import { listPendingPayouts, processRewardPayout } from '~/lib/payments/rewards';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/surveys/[id]/payout
 * 
 * List all pending payouts for a survey.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  try {
    requireFeature('PAYMENTS');
    
    const { id } = await params;
    const payouts = await listPendingPayouts(id);
    
    return NextResponse.json({
      success: true,
      data: payouts,
    });
  } catch (error) {
    console.error('Error listing payouts:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list payouts',
      },
      { status: 500 }
    );
  }
}

const PayoutConfirmSchema = z.object({
  responseId: z.string().uuid(),
  txHash: z.string().regex(/^0x[a-fA-F0-9]{64}$/),
});

/**
 * POST /api/surveys/[id]/payout
 * 
 * Confirm a payout has been processed.
 */
export async function POST(
  request: NextRequest,
  { params: _params }: RouteParams
): Promise<NextResponse<ApiResponse<{ processed: boolean }>>> {
  try {
    requireFeature('PAYMENTS');
    
    const body = await request.json();
    
    // Validate input
    const parseResult = PayoutConfirmSchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.errors.map(e => e.message).join(', '),
        },
        { status: 400 }
      );
    }
    
    const { responseId, txHash } = parseResult.data;
    
    await processRewardPayout(responseId, txHash);
    
    return NextResponse.json({
      success: true,
      data: { processed: true },
    });
  } catch (error) {
    console.error('Error processing payout:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process payout',
      },
      { status: 500 }
    );
  }
}

