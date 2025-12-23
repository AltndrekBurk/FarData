'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { MiniKitProvider } from '@coinbase/onchainkit/minikit';
import { base } from 'wagmi/chains';
import { http, createConfig } from 'wagmi';
import { coinbaseWallet } from 'wagmi/connectors';

// Wagmi config for Base chain
const wagmiConfig = createConfig({
  chains: [base],
  connectors: [
    coinbaseWallet({
      appName: 'FarData Survey',
    }),
  ],
  transports: {
    [base.id]: http(),
  },
});

// React Query client
const queryClient = new QueryClient();

/**
 * Root providers for the Base Mini App
 * - WagmiProvider: Wallet connections
 * - QueryClientProvider: React Query for data fetching
 * - MiniKitProvider: Base Mini App SDK with auth
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <MiniKitProvider
          apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
          chain={base}
          config={{
            appearance: {
              name: 'FarData',
              logo: 'https://fardata.vercel.app/icon.png',
            },
          }}
        >
          {children}
        </MiniKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
