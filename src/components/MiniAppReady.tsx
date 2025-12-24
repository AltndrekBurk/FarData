'use client';

import { useEffect, useState, useCallback } from 'react';
import sdk from '@farcaster/frame-sdk';

/**
 * Mini App context from Farcaster SDK
 * Contains user info, client capabilities, etc.
 */
export interface MiniAppContext {
  user?: {
    fid?: number;
    username?: string;
    displayName?: string;
    pfpUrl?: string;
  };
  client?: {
    clientFid?: number;
    added?: boolean;
  };
  location?: {
    type?: string;
    cast?: {
      fid?: number;
      hash?: string;
    };
  };
}

/**
 * MiniAppReady component
 * 
 * Per docs/llms-full.txt and Base Mini App requirements:
 * 1. Call sdk.actions.ready() to dismiss splash screen
 * 2. Get context from SDK (user info, client capabilities)
 * 3. Provide wallet via sdk.wallet.ethProvider
 * 
 * Context includes:
 * - user.fid, user.username, user.displayName, user.pfpUrl
 * - client.clientFid, client.added
 * - location (where mini app was opened from)
 */
export function MiniAppReady({ children }: { children?: React.ReactNode }) {
  const [isReady, setIsReady] = useState(false);
  const [context, setContext] = useState<MiniAppContext | null>(null);
  const [_error, setError] = useState<string | null>(null);

  const initMiniApp = useCallback(async () => {
    try {
      // Get context from SDK (user info, etc.)
      // This is available before ready() is called
      const ctx = await sdk.context;
      if (ctx) {
        setContext(ctx as MiniAppContext);
        console.log('Mini App context:', ctx);
      }

      // Signal that the mini app is ready
      // This dismisses the splash screen in the Base App
      await sdk.actions.ready();
      setIsReady(true);
      console.log('Mini App ready signal sent');

    } catch (err) {
      // If not in mini app context, still mark as ready
      console.log('Not in mini app context:', err);
      setIsReady(true);
      setError('Not running in Mini App context');
    }
  }, []);

  useEffect(() => {
    initMiniApp();
  }, [initMiniApp]);

  // Export context for use in other components
  if (typeof window !== 'undefined') {
    (window as unknown as { __miniAppContext?: MiniAppContext | null }).__miniAppContext = context;
    (window as unknown as { __miniAppReady?: boolean }).__miniAppReady = isReady;
  }

  // Optionally render children or nothing
  return children ? <>{children}</> : null;
}

/**
 * Hook to access Mini App context
 * Use this to get user info from the hosting app
 * 
 * Per docs/llms-full.txt:
 * "Use client context: Prefill known fields (handle, pfp, address) 
 *  from the client to reduce typing and confusion"
 */
export function useMiniAppContext(): {
  context: MiniAppContext | null;
  isReady: boolean;
  isInMiniApp: boolean;
} {
  const [context, setContext] = useState<MiniAppContext | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Check window for context set by MiniAppReady
    const checkContext = () => {
      if (typeof window !== 'undefined') {
        const win = window as unknown as { 
          __miniAppContext?: MiniAppContext | null;
          __miniAppReady?: boolean;
        };
        setContext(win.__miniAppContext || null);
        setIsReady(win.__miniAppReady || false);
      }
    };

    checkContext();
    
    // Poll for updates (context might be set async)
    const interval = setInterval(checkContext, 100);
    setTimeout(() => clearInterval(interval), 3000); // Stop after 3s

    return () => clearInterval(interval);
  }, []);

  return {
    context,
    isReady,
    isInMiniApp: context !== null,
  };
}

/**
 * Get Ethereum provider from Mini App SDK
 * This provides wallet access without manual connection
 * 
 * Per docs/llms-full.txt:
 * "Wallet Auth — Uses the in-app smart wallet"
 */
export async function getMiniAppEthProvider() {
  try {
    const provider = await sdk.wallet.ethProvider;
    return provider;
  } catch {
    console.log('Mini App wallet provider not available');
    return null;
  }
}

/**
 * Open a URL from within the Mini App
 */
export async function openUrl(url: string) {
  try {
    await sdk.actions.openUrl(url);
  } catch {
    // Fallback for non-mini-app context
    window.open(url, '_blank');
  }
}

/**
 * Close the Mini App
 */
export async function closeMiniApp() {
  try {
    await sdk.actions.close();
  } catch {
    console.log('Not in mini app context, cannot close');
  }
}
