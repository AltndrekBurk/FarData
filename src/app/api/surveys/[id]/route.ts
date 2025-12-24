/**
 * Single Survey API Routes
 * 
 * GET /api/surveys/[id] - Get survey details
 * PATCH /api/surveys/[id] - Update survey status
 */

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { 
  SurveyStatus,
  ApiResponse,
  Survey,
} from '~/lib/db/schema';
import { 
  getSurvey, 
  updateSurveyStatus,
  submitForPayment,
} from '~/lib/db/surveys';
import { requireFeature } from '~/lib/config';

interface RouteParams {
  params: Promise<{ id: string }>;
}

/**
 * GET /api/surveys/[id]
 * 
 * Get survey details by ID.
 */
export async function GET(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<Survey>>> {
  try {
    requireFeature('SURVEYS');
    
    const { id } = await params;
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
    
    return NextResponse.json({
      success: true,
      data: survey,
    });
  } catch (error) {
    console.error('Error getting survey:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to get survey',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/surveys/[id]
 * 
 * Update survey status.
 * Valid transitions:
 *   - DRAFT -> PENDING_PAYMENT (via submitForPayment action)
 *   - PENDING_PAYMENT -> ACTIVE (via fund action)
 *   - ACTIVE -> CLOSED (manual close)
 */
const UpdateSurveySchema = z.object({
  action: z.enum(['submitForPayment', 'close']),
});

export async function PATCH(
  request: NextRequest,
  { params }: RouteParams
): Promise<NextResponse<ApiResponse<Survey>>> {
  try {
    requireFeature('SURVEYS');
    
    const { id } = await params;
    const body = await request.json();
    
    // Validate input
    const parseResult = UpdateSurveySchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.errors.map(e => e.message).join(', '),
        },
        { status: 400 }
      );
    }
    
    const { action } = parseResult.data;
    let survey: Survey | null = null;
    
    switch (action) {
      case 'submitForPayment':
        survey = await submitForPayment(id);
        break;
      case 'close':
        survey = await updateSurveyStatus(id, SurveyStatus.CLOSED);
        break;
    }
    
    if (!survey) {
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
      data: survey,
    });
  } catch (error) {
    console.error('Error updating survey:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update survey',
      },
      { status: 500 }
    );
  }
}

