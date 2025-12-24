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
  activateSurvey,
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
 *   - DRAFT -> ACTIVE (via activateFreeSurvey - for 0 ETH pools)
 *   - PENDING_PAYMENT -> ACTIVE (via fund confirmation)
 *   - ACTIVE -> CLOSED (manual close)
 */
const UpdateSurveySchema = z.object({
  action: z.enum(['submitForPayment', 'close', 'activateFreeSurvey']),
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
        
      case 'activateFreeSurvey':
        // For 0 ETH pool surveys - activate directly without payment
        const currentSurvey = await getSurvey(id);
        if (!currentSurvey) {
          return NextResponse.json(
            { success: false, error: 'Survey not found' },
            { status: 404 }
          );
        }
        
        // Verify pool amount is 0
        const poolAmount = parseFloat(currentSurvey.poolAmount);
        if (poolAmount !== 0) {
          return NextResponse.json(
            { success: false, error: 'Survey has non-zero pool amount. Use funding flow.' },
            { status: 400 }
          );
        }
        
        // Move through states: DRAFT -> PENDING_PAYMENT -> ACTIVE
        if (currentSurvey.status === SurveyStatus.DRAFT) {
          await submitForPayment(id);
        }
        
        // Activate with a marker for free surveys (no actual tx)
        survey = await activateSurvey(id, 'FREE_SURVEY_NO_PAYMENT');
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

