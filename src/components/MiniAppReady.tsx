'use client';

import { useEffect } from 'react';
import { useMiniKit, useIsInMiniApp } from '@coinbase/onchainkit/minikit';

/**
 * MiniAppReady component
 * 
 * Per docs/llms-full.txt and Base Mini App requirements:
 * 1. Call setFrameReady() to dismiss splash screen
 * 2. Get context from MiniKitProvider (user info, client capabilities)
 * 
 * Context includes:
 * - user.fid, user.username, user.displayName, user.pfpUrl
 * - client.clientFid, client.added
 * - location (where mini app was opened from)
 */
export function MiniAppReady({ children }: { children?: React.ReactNode }) {
  const { setFrameReady, isFrameReady } = useMiniKit();

  useEffect(() => {
    // Signal that the mini app is ready - dismisses splash screen
    if (!isFrameReady) {
      setFrameReady().catch(() => {
        // Not in mini app context - silent fail is expected
      });
    }
  }, [setFrameReady, isFrameReady]);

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
  const { context, isFrameReady } = useMiniKit();
  const isInMiniAppResult = useIsInMiniApp();

  // `useIsInMiniApp` can be a boolean OR a query-like object depending on SDK version.
  // Normalize to a plain boolean for the rest of the app.
  const isInMiniApp =
    typeof isInMiniAppResult === 'boolean'
      ? isInMiniAppResult
      : !!(isInMiniAppResult as unknown as { data?: boolean })?.data;

  return {
    context,
    isReady: isFrameReady,
    isInMiniApp,
  };
}

/**
 * Re-export useful hooks from minikit
 */
export { useIsInMiniApp } from '@coinbase/onchainkit/minikit';
