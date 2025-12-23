'use client';

import { useEffect } from 'react';
import sdk from '@farcaster/frame-sdk';

/**
 * MiniAppReady component
 * 
 * Calls sdk.actions.ready() when the app is loaded.
 * This signals to the Base App that the mini app is ready
 * and the splash screen can be dismissed.
 * 
 * Per Base Mini App requirements:
 * - Must call sdk.actions.ready() after app initialization
 * - Without this, splash screen persists indefinitely
 */
export function MiniAppReady() {
  useEffect(() => {
    const initMiniApp = async () => {
      try {
        // Signal that the mini app is ready
        // This dismisses the splash screen in the Base App
        await sdk.actions.ready();
        console.log('Mini App ready signal sent');
      } catch (error) {
        // Silently fail if not in a mini app context
        // This allows the app to work both standalone and as a mini app
        console.log('Not in mini app context or ready already called');
      }
    };

    initMiniApp();
  }, []);

  // This component doesn't render anything
  return null;
}

