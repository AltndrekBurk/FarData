/**
 * Sign In With Farcaster (SIWF) Verification API
 * 
 * POST /api/auth/siwf - Verify SIWF message and signature
 * 
 * Per docs/APP_RULES.md Section 6 (Authentication Rules):
 * - All auth payloads MUST be verified server-side
 * - Replay protection and expiration REQUIRED
 * 
 * Per docs/llms-full.txt:
 * - "Server verification: Verify any signed payloads or tokens server-side"
 * - "Enforce replay protection, expiration, and domain binding"
 * 
 * IMPORTANT: FID is extracted here but NEVER stored.
 * It is returned to enable eligibility check, then must be deleted.
 */

import { NextRequest, NextResponse } from 'next/server';
import { createAppClient, viemConnector } from '@farcaster/auth-kit';
import { ApiResponse } from '~/lib/db/schema';
import { requireFeature } from '~/lib/config';

interface SIWFVerifyRequest {
  message: string;
  signature: `0x${string}`;
  nonce: string;
}

interface SIWFVerifyResponse {
  success: boolean;
  fid: number;
  // NOTE: Other profile data (username, bio, etc.) is NOT returned
  // per .cursorrules "FORBIDDEN (even temporarily)"
}

// In-memory nonce store for replay protection
// Production: Use Redis or similar
const usedNonces = new Set<string>();
const nonceExpiry = new Map<string, number>();

// Clean expired nonces periodically
function cleanExpiredNonces() {
  const now = Date.now();
  for (const [nonce, expiry] of nonceExpiry.entries()) {
    if (now > expiry) {
      usedNonces.delete(nonce);
      nonceExpiry.delete(nonce);
    }
  }
}

/**
 * POST /api/auth/siwf
 * 
 * Verify a Sign In With Farcaster message.
 * Returns ONLY the FID - no other profile data.
 * 
 * Per .cursorrules:
 * - FID may exist in RAM only
 * - FID must be deleted after eligibility check
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<SIWFVerifyResponse>>> {
  try {
    requireFeature('IDENTITY');
    
    const body: SIWFVerifyRequest = await request.json();
    const { message, signature, nonce } = body;
    
    // Validate inputs
    if (!message || !signature || !nonce) {
      return NextResponse.json(
        { success: false, error: 'Missing message, signature, or nonce' },
        { status: 400 }
      );
    }
    
    // Replay protection - check if nonce was already used
    cleanExpiredNonces();
    if (usedNonces.has(nonce)) {
      return NextResponse.json(
        { success: false, error: 'Nonce already used (replay attack prevention)' },
        { status: 400 }
      );
    }
    
    // Create Farcaster app client for verification
    const appClient = createAppClient({
      ethereum: viemConnector(),
    });
    
    // Verify the SIWF message
    const verifyResult = await appClient.verifySignInMessage({
      message,
      signature,
      nonce,
      domain: 'fardata.vercel.app',
      acceptAuthAddress: true, // Accept auth address signatures
    });
    
    if (!verifyResult.success) {
      return NextResponse.json(
        { success: false, error: 'SIWF verification failed' },
        { status: 401 }
      );
    }
    
    // Mark nonce as used (expires in 5 minutes)
    usedNonces.add(nonce);
    nonceExpiry.set(nonce, Date.now() + 5 * 60 * 1000);
    
    // Extract FID only - other profile data is forbidden per .cursorrules
    const fid = verifyResult.fid;
    
    if (!fid) {
      return NextResponse.json(
        { success: false, error: 'FID not found in verification result' },
        { status: 400 }
      );
    }
    
    // Return ONLY fid - nothing else
    // Per .cursorrules "FORBIDDEN (even temporarily): username, bio, profile image"
    return NextResponse.json({
      success: true,
      data: {
        success: true,
        fid,
      },
    });
  } catch (error) {
    console.error('SIWF verification error:', error);
    return NextResponse.json(
      { success: false, error: 'SIWF verification failed' },
      { status: 500 }
    );
  }
}

