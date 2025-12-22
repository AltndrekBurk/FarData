/**
 * Survey Analytics API Route
 * 
 * GET /api/surveys/[id]/analytics - Get aggregated survey analytics
 * 
 * IMPORTANT: No per-user analytics. Survey-level aggregation only.
 */

import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse, SurveyAnalytics } from '~/lib/db/schema';
import { getSurveyAnalytics } from '~/lib/db/responses';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/surveys/[id]/analytics
 * 
 * Get aggregated analytics for a survey.
 * 
 * Returns:
 * - Response count
 * - Completion rate
 * - Per-question option distribution
 * 
 * NO per-user or per-session data is returned.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<SurveyAnalytics>>> {
  try {
    requireFeature('ANALYTICS');
    
    const { id } = await params;
    const analytics = await getSurveyAnalytics(id);
    
    if (!analytics) {
      return NextResponse.json(
        {
          success: false,
          error: 'Survey not found',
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

