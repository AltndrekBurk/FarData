'use client';

import { useEffect } from 'react';
import { useMiniKit, useIsInMiniApp } from '@coinbase/onchainkit/minikit';

/**
 * MiniAppReady component
 * 
 * Per docs/llms-full.txt and Base Mini App requirements:
 * 1. Call setMiniAppReady() to dismiss splash screen
 * 2. Get context from MiniKitProvider (user info, client capabilities)
 * 
 * Context includes:
 * - user.fid, user.username, user.displayName, user.pfpUrl
 * - client.clientFid, client.added
 * - location (where mini app was opened from)
 */
export function MiniAppReady({ children }: { children?: React.ReactNode }) {
  const { setMiniAppReady, isMiniAppReady } = useMiniKit();

  useEffect(() => {
    // Signal that the mini app is ready - dismisses splash screen
    if (!isMiniAppReady) {
      setMiniAppReady().catch(() => {
        // Not in mini app context - silent fail is expected
      });
    }
  }, [setMiniAppReady, isMiniAppReady]);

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
export function useMiniAppContext() {
  const { context, isMiniAppReady } = useMiniKit();
  const isInMiniApp = useIsInMiniApp();

  return {
    context,
    isReady: isMiniAppReady,
    isInMiniApp,
  };
}

/**
 * Re-export useful hooks from minikit
 */
export { useIsInMiniApp } from '@coinbase/onchainkit/minikit';
