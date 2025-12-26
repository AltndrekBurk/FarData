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
          error: 'Quest not found',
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
    
    // First, verify survey exists
    const existingSurvey = await getSurvey(id);
    if (!existingSurvey) {
      console.error(`[PATCH /api/surveys/${id}] Survey not found for action: ${action}`);
      return NextResponse.json(
        {
          success: false,
          error: `Quest not found (ID: ${id})`,
        },
        { status: 404 }
      );
    }
    
    let survey: Survey | null = null;
    
    switch (action) {
      case 'submitForPayment':
        try {
          survey = await submitForPayment(id);
        } catch (error) {
          console.error(`[PATCH /api/surveys/${id}] submitForPayment error:`, error);
          return NextResponse.json(
            {
              success: false,
              error: error instanceof Error ? error.message : 'Failed to submit for payment',
            },
            { status: 400 }
          );
        }
        break;
        
      case 'close':
        survey = await updateSurveyStatus(id, SurveyStatus.CLOSED);
        break;
        
      case 'activateFreeSurvey':
        // For 0 ETH pool surveys - activate directly without payment
        // Verify pool amount is 0
        const poolAmount = parseFloat(existingSurvey.poolAmount);
        if (poolAmount !== 0) {
          return NextResponse.json(
            { success: false, error: 'Quest has non-zero pool amount. Use funding flow.' },
            { status: 400 }
          );
        }
        
        // Move through states: DRAFT -> PENDING_PAYMENT -> ACTIVE
        if (existingSurvey.status === SurveyStatus.DRAFT) {
          try {
            await submitForPayment(id);
          } catch (error) {
            console.error(`[PATCH /api/surveys/${id}] submitForPayment in activateFreeSurvey error:`, error);
            return NextResponse.json(
              {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to submit for payment',
              },
              { status: 400 }
            );
          }
        }
        
        // Activate with a marker for free surveys (no actual tx)
        try {
          survey = await activateSurvey(id, 'FREE_SURVEY_NO_PAYMENT');
        } catch (error) {
          console.error(`[PATCH /api/surveys/${id}] activateSurvey error:`, error);
          return NextResponse.json(
            {
              success: false,
              error: error instanceof Error ? error.message : 'Failed to activate quest',
            },
            { status: 400 }
          );
        }
        break;
    }
    
    if (!survey) {
      console.error(`[PATCH /api/surveys/${id}] Survey is null after action: ${action}`);
      return NextResponse.json(
        {
          success: false,
          error: `Failed to update quest (ID: ${id})`,
        },
        { status: 500 }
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

