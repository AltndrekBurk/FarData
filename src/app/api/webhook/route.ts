/**
 * Webhook API Route for Base Mini App
 * 
 * POST /api/webhook - Handle frame webhooks
 * 
 * This endpoint receives webhooks from Base App for frame events.
 */

import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/webhook
 * 
 * Handle incoming webhooks from Base App.
 * Currently acknowledges all webhooks.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Log webhook for debugging (remove in production)
    console.log('Webhook received:', JSON.stringify(body, null, 2));
    
    // Acknowledge webhook
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { success: false, error: 'Invalid webhook payload' },
      { status: 400 }
    );
  }
}

/**
 * GET /api/webhook
 * 
 * Health check for webhook endpoint.
 */
export async function GET() {
  return NextResponse.json({ 
    status: 'ok',
    message: 'Webhook endpoint active' 
  });
}

