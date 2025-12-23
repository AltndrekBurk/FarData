/**
 * User Responses API Route
 * 
 * GET /api/responses?wallet=0x... - Get user's survey responses
 * 
 * Returns all responses submitted by a wallet address.
 * Used for "My Surveys" / "My Earnings" page.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse, SurveyResponse } from '~/lib/db/schema';
import { getResponsesByWallet } from '~/lib/db/responses';
import { getSurvey } from '~/lib/db/surveys';

/**
 * Extended response with survey info for display
 */
interface ResponseWithSurvey extends SurveyResponse {
  surveyTitle: string;
  surveyPoolToken: 'ETH' | 'USDC';
  rewardAmount: string;
}

/**
 * GET /api/responses
 * 
 * Get all responses for a wallet address.
 * 
 * Query params:
 *   - wallet: User's wallet address (required)
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<ResponseWithSurvey[]>>> {
  try {
    const { searchParams } = new URL(request.url);
    const walletParam = searchParams.get('wallet');
    
    // Validate wallet address
    if (!walletParam || !/^0x[a-fA-F0-9]{40}$/.test(walletParam)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Valid wallet address is required',
        },
        { status: 400 }
      );
    }
    
    // Get responses
    const responses = await getResponsesByWallet(walletParam);
    
    // Enrich with survey info
    const enrichedResponses: ResponseWithSurvey[] = await Promise.all(
      responses.map(async (response) => {
        const survey = await getSurvey(response.surveyId);
        
        // Calculate reward amount
        const rewardAmount = survey 
          ? (parseFloat(survey.poolAmount) / survey.targetResponses).toFixed(6)
          : '0';
        
        return {
          ...response,
          surveyTitle: survey?.title || 'Unknown Survey',
          surveyPoolToken: survey?.poolToken || 'ETH',
          rewardAmount,
        };
      })
    );
    
    return NextResponse.json({
      success: true,
      data: enrichedResponses,
    });
  } catch (error) {
    console.error('Error getting responses:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get responses',
      },
      { status: 500 }
    );
  }
}

