'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MiniKitProvider } from '@coinbase/onchainkit/minikit';
import { baseSepolia } from 'wagmi/chains';

/**
 * Use Base Sepolia testnet for development/testing
 * Switch to `base` for production
 */
const CHAIN = baseSepolia;

// React Query client
const queryClient = new QueryClient();

/**
 * Root providers for the Base Mini App
 * 
 * Per docs/llms-full.txt:
 * MiniKitProvider handles everything:
 * - WagmiProvider (wallet connections)
 * - OnchainKitProvider (Base components)
 * - sdk.context (user FID, username, pfp)
 * - sdk.actions.ready() signal
 * - autoConnect for wallet
 * 
 * Note: MiniKitProvider wraps OnchainKitProvider internally
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      <MiniKitProvider
        apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
        chain={CHAIN}
        notificationProxyUrl="/api/notify"
        autoConnect={true}
      >
        {children}
      </MiniKitProvider>
    </QueryClientProvider>
  );
}
