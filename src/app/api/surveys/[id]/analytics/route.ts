/**
 * Survey Analytics API Route
 * 
 * GET /api/surveys/[id]/analytics - Get aggregated survey analytics
 * 
 * IMPORTANT: 
 * - No per-user analytics. Survey-level aggregation only.
 * - Only survey owner can access analytics (ownership check required).
 */

import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse, SurveyAnalytics } from '~/lib/db/schema';
import { getSurveyAnalytics } from '~/lib/db/responses';
import { getSurvey, isOwner } from '~/lib/db/surveys';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/surveys/[id]/analytics
 * 
 * Get aggregated analytics for a survey.
 * 
 * Query params:
 *   - wallet: Owner wallet address (required for access control)
 * 
 * Returns:
 * - Response count
 * - Completion rate
 * - Per-question option distribution
 * 
 * NO per-user or per-session data is returned.
 * ONLY the survey owner can access this endpoint.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<SurveyAnalytics>>> {
  try {
    requireFeature('ANALYTICS');
    
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const walletParam = searchParams.get('wallet');
    
    // Check survey exists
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
    
    // Ownership check - wallet address must match survey owner
    if (!walletParam || !/^0x[a-fA-F0-9]{40}$/.test(walletParam)) {
      return NextResponse.json(
        {
          success: false,
          error: 'Wallet address required for authentication',
        },
        { status: 401 }
      );
    }
    
    const ownerCheck = await isOwner(id, walletParam);
    if (!ownerCheck) {
      return NextResponse.json(
        {
          success: false,
          error: 'Unauthorized: You do not own this survey',
        },
        { status: 403 }
      );
    }
    
    // Get analytics
    const analytics = await getSurveyAnalytics(id);
    
    if (!analytics) {
      return NextResponse.json(
        {
          success: false,
          error: 'Analytics not found',
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: analytics,
    });
  } catch (error) {
    console.error('Error getting analytics:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get analytics',
      },
      { status: 500 }
    );
  }
}

