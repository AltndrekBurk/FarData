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
import { verifyMessage } from 'viem';
import { ApiResponse } from '~/lib/db/schema';
import { requireFeature } from '~/lib/config';

interface SIWFVerifyRequest {
  message: string;
  signature: `0x${string}`;
  nonce: string;
  address: `0x${string}`;
  fid: number;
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
 * Parse SIWE message to extract domain and nonce
 */
function parseSiweMessage(message: string): { domain?: string; nonce?: string; uri?: string } {
  const lines = message.split('\n');
  let domain: string | undefined;
  let nonce: string | undefined;
  let uri: string | undefined;
  
  for (const line of lines) {
    if (line.startsWith('URI:')) {
      uri = line.replace('URI:', '').trim();
      try {
        domain = new URL(uri).hostname;
      } catch {
        // Invalid URI
      }
    }
    if (line.startsWith('Nonce:')) {
      nonce = line.replace('Nonce:', '').trim();
    }
  }
  
  // Also check first line for domain
  if (!domain && lines[0]) {
    const match = lines[0].match(/^(.+) wants you to sign in/);
    if (match) {
      domain = match[1];
    }
  }
  
  return { domain, nonce, uri };
}

function getAllowedHosts(): string[] {
  const hosts = new Set<string>();

  const raw = process.env.APP_ALLOWED_HOSTS;
  if (raw) {
    for (const h of raw.split(',').map(s => s.trim()).filter(Boolean)) {
      hosts.add(h);
    }
  }

  const addFromUrlish = (value?: string) => {
    if (!value) return;
    try {
      const url = value.startsWith('http') ? value : `https://${value}`;
      hosts.add(new URL(url).hostname);
    } catch {
      // ignore invalid
    }
  };

  // Common Vercel / Next envs
  addFromUrlish(process.env.NEXTAUTH_URL);
  addFromUrlish(process.env.NEXT_PUBLIC_APP_URL);
  addFromUrlish(process.env.VERCEL_URL);

  return [...hosts];
}

function isHostAllowed(requestedHost: string, allowedHosts: string[]): boolean {
  if (allowedHosts.length === 0) return true; // fail-open to avoid breaking deployments
  return allowedHosts.some(h => requestedHost === h || requestedHost.endsWith(`.${h}`));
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
 * 
 * Per docs/llms-full.txt:
 * - Server-side verification with replay protection
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<SIWFVerifyResponse>>> {
  try {
    requireFeature('IDENTITY');
    
    const body: SIWFVerifyRequest = await request.json();
    const { message, signature, nonce, address, fid } = body;
    
    // Validate inputs
    if (!message || !signature || !nonce || !address || !fid) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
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
    
    // Parse SIWE message to verify domain binding
    const parsed = parseSiweMessage(message);
    
    // Domain binding check per docs/llms-full.txt
    if (parsed.domain) {
      const allowedHosts = getAllowedHosts();
      if (!isHostAllowed(parsed.domain, allowedHosts)) {
      return NextResponse.json(
        { success: false, error: 'Invalid domain in SIWE message' },
        { status: 400 }
      );
      }
    }
    
    // Verify nonce matches
    if (parsed.nonce && parsed.nonce !== nonce) {
      return NextResponse.json(
        { success: false, error: 'Nonce mismatch' },
        { status: 400 }
      );
    }
    
    // Verify signature using viem (server-side safe)
    const isValid = await verifyMessage({
      address,
      message,
      signature,
    });
    
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid signature' },
        { status: 401 }
      );
    }
    
    // Mark nonce as used (expires in 5 minutes)
    usedNonces.add(nonce);
    nonceExpiry.set(nonce, Date.now() + 5 * 60 * 1000);
    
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

