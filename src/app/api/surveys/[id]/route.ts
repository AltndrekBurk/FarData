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
 *   - PENDING_PAYMENT -> ACTIVE (via fund action)
 *   - DRAFT/PENDING_PAYMENT -> ACTIVE (via testActivate for testing)
 *   - ACTIVE -> CLOSED (manual close)
 */
const UpdateSurveySchema = z.object({
  action: z.enum(['submitForPayment', 'close', 'testActivate']),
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
      case 'testActivate':
        // Test mode: Activate without payment
        // First check current status
        const currentSurvey = await getSurvey(id);
        if (!currentSurvey) {
          return NextResponse.json(
            { success: false, error: 'Survey not found' },
            { status: 404 }
          );
        }
        
        // Allow activation from DRAFT or PENDING_PAYMENT
        if (currentSurvey.status === SurveyStatus.DRAFT) {
          // First move to PENDING_PAYMENT, then activate
          await submitForPayment(id);
        }
        
        // Now activate with a test tx hash
        const testTxHash = `0x${'0'.repeat(62)}01`; // Placeholder test tx hash
        survey = await activateSurvey(id, testTxHash);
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

