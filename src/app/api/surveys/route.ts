/**
 * Survey API Routes
 * 
 * GET /api/surveys - List all surveys (optionally filter by status)
 * POST /api/surveys - Create a new survey
 */

import { NextRequest, NextResponse } from 'next/server';
import { 
  CreateSurveySchema, 
  SurveyStatus,
  ApiResponse,
  Survey,
} from '~/lib/db/schema';
import { createSurvey, listSurveys } from '~/lib/db/surveys';
import { requireFeature } from '~/lib/config';

/**
 * GET /api/surveys
 * 
 * List all surveys.
 * Query params:
 *   - status: Filter by status (DRAFT, PENDING_PAYMENT, ACTIVE, CLOSED)
 */
export async function GET(request: NextRequest): Promise<NextResponse<ApiResponse<Survey[]>>> {
  try {
    requireFeature('SURVEYS');
    
    const { searchParams } = new URL(request.url);
    const statusParam = searchParams.get('status');
    
    let status: SurveyStatus | undefined;
    if (statusParam && Object.values(SurveyStatus).includes(statusParam as SurveyStatus)) {
      status = statusParam as SurveyStatus;
    }
    
    const surveys = await listSurveys(status);
    
    return NextResponse.json({
      success: true,
      data: surveys,
    });
  } catch (error) {
    console.error('Error listing surveys:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to list surveys',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/surveys
 * 
 * Create a new survey.
 * Survey starts in DRAFT status.
 */
export async function POST(request: NextRequest): Promise<NextResponse<ApiResponse<Survey>>> {
  try {
    requireFeature('SURVEYS');
    
    const body = await request.json();
    
    // Validate input
    const parseResult = CreateSurveySchema.safeParse(body);
    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.errors.map(e => e.message).join(', '),
        },
        { status: 400 }
      );
    }
    
    const survey = await createSurvey(parseResult.data);
    
    return NextResponse.json(
      {
        success: true,
        data: survey,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating survey:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create survey',
      },
      { status: 500 }
    );
  }
}

