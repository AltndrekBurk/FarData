/**
 * User Responses API Route
 * 
 * Per .cursorrules:
 * - "participant wallet address linked to responses" is FORBIDDEN
 * - Responses are anonymous - cannot be queried by wallet
 * 
 * This endpoint is DISABLED for privacy reasons.
 * Users track earnings via transaction hashes on BaseScan.
 */

import { NextResponse } from 'next/server';
import { ApiResponse } from '~/lib/db/schema';

/**
 * GET /api/responses
 * 
 * DISABLED - Privacy First Design
 * 
 * Per .cursorrules and docs/APP_RULES.md:
 * - Participant wallet addresses are NOT stored with responses
 * - Cannot query responses by wallet address
 * - Users track payments via transaction hash on BaseScan
 */
export async function GET(): Promise<NextResponse<ApiResponse<null>>> {
  return NextResponse.json(
    {
      success: false,
      error: 'This endpoint is disabled for privacy. Responses are stored anonymously without wallet addresses. Track your earnings via transaction hash on BaseScan.',
    },
    { status: 403 }
  );
}
