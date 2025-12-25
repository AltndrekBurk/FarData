'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { OnchainKitProvider } from '@coinbase/onchainkit';
import { MiniKitProvider } from '@coinbase/onchainkit/minikit';
import { baseSepolia } from 'wagmi/chains';
import { http, createConfig } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';

/**
 * Use Base Sepolia testnet for development/testing
 * Switch to `base` for production
 */
const CHAIN = baseSepolia;

// Wagmi config for Base Sepolia testnet
const wagmiConfig = createConfig({
  chains: [CHAIN],
  connectors: [
    coinbaseWallet({
      appName: 'FarData',
    }),
  ],
  transports: {
    [CHAIN.id]: http(),
  },
});

// React Query client
const queryClient = new QueryClient();

/**
 * Root providers for the Base Mini App
 * 
 * Provider hierarchy per docs/llms-full.txt:
 * - WagmiProvider: Wallet connections (Base Sepolia testnet)
 * - QueryClientProvider: React Query for data fetching
 * - OnchainKitProvider: Base blockchain components
 * - MiniKitProvider: Mini App SDK with context & ready signal
 * 
 * MiniKitProvider handles:
 * - sdk.context (user FID, username, pfp, etc.)
 * - sdk.actions.ready() signal
 * - autoConnect for wallet
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <OnchainKitProvider
          apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
          chain={CHAIN}
        >
          <MiniKitProvider
            enabled={true}
            notificationProxyUrl="/api/notify"
            autoConnect={true}
          >
            {children}
          </MiniKitProvider>
        </OnchainKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
