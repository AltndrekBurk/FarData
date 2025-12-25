/**
 * Health / Config Check API Route
 *
 * GET /api/health
 *
 * Purpose:
 * - Confirm Vercel backend is running
 * - Confirm required environment variables are available at runtime
 *
 * IMPORTANT:
 * - Never returns secret values (only booleans)
 * - Safe to call from frontend or browser
 */

import { NextResponse } from 'next/server';
import type { ApiResponse } from '~/lib/db/schema';
import { isFeatureEnabled } from '~/lib/config';
import { baseSepolia } from 'viem/chains';

interface HealthResponse {
  ok: true;
  runtime: 'vercel' | 'local';
  commit?: string;
  features: {
    NEYNAR_ELIGIBILITY: boolean;
    PAYMENTS: boolean;
    IDENTITY: boolean;
    USE_TESTNET: boolean;
  };
  env: {
    NEYNAR_API_KEY: boolean;
    SIGNER_PRIVATE_KEY: boolean;
    NEXT_PUBLIC_SURVEY_POOL_ADDRESS: boolean;
    NEXT_PUBLIC_ONCHAINKIT_API_KEY: boolean;
    PARTICIPATION_SALT: boolean;
  };
  chain: {
    id: number;
    name: string;
  };
}

export async function GET(): Promise<NextResponse<ApiResponse<HealthResponse>>> {
  const runtime: HealthResponse['runtime'] = process.env.VERCEL ? 'vercel' : 'local';
  const commit = process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);

  return NextResponse.json({
    success: true,
    data: {
      ok: true,
      runtime,
      commit,
      features: {
        NEYNAR_ELIGIBILITY: isFeatureEnabled('NEYNAR_ELIGIBILITY'),
        PAYMENTS: isFeatureEnabled('PAYMENTS'),
        IDENTITY: isFeatureEnabled('IDENTITY'),
        USE_TESTNET: isFeatureEnabled('USE_TESTNET'),
      },
      env: {
        NEYNAR_API_KEY: !!process.env.NEYNAR_API_KEY,
        SIGNER_PRIVATE_KEY: !!process.env.SIGNER_PRIVATE_KEY,
        NEXT_PUBLIC_SURVEY_POOL_ADDRESS: !!process.env.NEXT_PUBLIC_SURVEY_POOL_ADDRESS,
        NEXT_PUBLIC_ONCHAINKIT_API_KEY: !!process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY,
        PARTICIPATION_SALT: !!process.env.PARTICIPATION_SALT,
      },
      chain: {
        id: baseSepolia.id,
        name: baseSepolia.name,
      },
    },
  });
}


