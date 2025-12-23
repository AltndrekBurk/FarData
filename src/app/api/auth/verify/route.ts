/**
 * Server-Side Wallet Verification API
 * 
 * POST /api/auth/verify - Verify wallet ownership via signature
 * 
 * Following docs/llms-full.txt:
 * "Server verification: Verify any signed payloads or tokens server-side.
 *  Enforce replay protection, expiration, and domain binding."
 */

import { NextRequest, NextResponse } from 'next/server';
import { verifyMessage } from 'viem';
import { ApiResponse } from '~/lib/db/schema';

interface VerifyRequest {
  address: string;
  message: string;
  signature: `0x${string}`;
}

interface VerifyResponse {
  verified: boolean;
  address: string;
  expiresAt: number;
}

// Simple in-memory nonce store (should be Redis in production)
const nonceStore = new Map<string, { nonce: string; expiresAt: number }>();

/**
 * GET /api/auth/verify
 * 
 * Get a nonce for wallet verification.
 * The nonce must be signed and sent back to verify ownership.
 */
export async function GET(
  request: NextRequest
): Promise<NextResponse<ApiResponse<{ nonce: string; message: string }>>> {
  const { searchParams } = new URL(request.url);
  const address = searchParams.get('address');
  
  if (!address || !/^0x[a-fA-F0-9]{40}$/.test(address)) {
    return NextResponse.json(
      { success: false, error: 'Valid address required' },
      { status: 400 }
    );
  }
  
  // Generate nonce with expiration (5 minutes)
  const nonce = `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
  const expiresAt = Date.now() + 5 * 60 * 1000;
  
  nonceStore.set(address.toLowerCase(), { nonce, expiresAt });
  
  // Create message to sign
  const message = `FarData Verification\n\nSign this message to verify your wallet ownership.\n\nNonce: ${nonce}\nAddress: ${address}\nDomain: fardata.vercel.app`;
  
  return NextResponse.json({
    success: true,
    data: { nonce, message },
  });
}

/**
 * POST /api/auth/verify
 * 
 * Verify wallet signature.
 * Returns verified status and session info.
 */
export async function POST(
  request: NextRequest
): Promise<NextResponse<ApiResponse<VerifyResponse>>> {
  try {
    const body: VerifyRequest = await request.json();
    const { address, message, signature } = body;
    
    // Validate inputs
    if (!address || !message || !signature) {
      return NextResponse.json(
        { success: false, error: 'Address, message, and signature required' },
        { status: 400 }
      );
    }
    
    // Verify address format
    if (!/^0x[a-fA-F0-9]{40}$/.test(address)) {
      return NextResponse.json(
        { success: false, error: 'Invalid address format' },
        { status: 400 }
      );
    }
    
    // Check nonce exists and not expired (replay protection)
    const stored = nonceStore.get(address.toLowerCase());
    if (!stored) {
      return NextResponse.json(
        { success: false, error: 'Nonce not found. Request a new one.' },
        { status: 400 }
      );
    }
    
    if (Date.now() > stored.expiresAt) {
      nonceStore.delete(address.toLowerCase());
      return NextResponse.json(
        { success: false, error: 'Nonce expired. Request a new one.' },
        { status: 400 }
      );
    }
    
    // Verify nonce is in message
    if (!message.includes(stored.nonce)) {
      return NextResponse.json(
        { success: false, error: 'Invalid nonce in message' },
        { status: 400 }
      );
    }
    
    // Verify domain binding
    if (!message.includes('fardata.vercel.app')) {
      return NextResponse.json(
        { success: false, error: 'Invalid domain in message' },
        { status: 400 }
      );
    }
    
    // Verify signature
    let isValid = false;
    try {
      isValid = await verifyMessage({
        address: address as `0x${string}`,
        message,
        signature,
      });
    } catch {
      return NextResponse.json(
        { success: false, error: 'Signature verification failed' },
        { status: 400 }
      );
    }
    
    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid signature' },
        { status: 401 }
      );
    }
    
    // Clear used nonce
    nonceStore.delete(address.toLowerCase());
    
    // Return verified response (session expires in 1 hour)
    const expiresAt = Date.now() + 60 * 60 * 1000;
    
    return NextResponse.json({
      success: true,
      data: {
        verified: true,
        address: address.toLowerCase(),
        expiresAt,
      },
    });
  } catch (error) {
    console.error('Verification error:', error);
    return NextResponse.json(
      { success: false, error: 'Verification failed' },
      { status: 500 }
    );
  }
}

