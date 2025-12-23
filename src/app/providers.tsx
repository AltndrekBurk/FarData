'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { MiniKitProvider } from '@coinbase/onchainkit/minikit';
import { AuthKitProvider } from '@farcaster/auth-kit';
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

// AuthKit config for Sign In With Farcaster
const authKitConfig = {
  rpcUrl: 'https://mainnet.optimism.io',
  domain: 'fardata.vercel.app',
  siweUri: 'https://fardata.vercel.app/api/auth/siwf',
};

/**
 * Root providers for the Base Mini App
 * 
 * Provider hierarchy:
 * - WagmiProvider: Wallet connections (Base chain)
 * - QueryClientProvider: React Query for data fetching
 * - AuthKitProvider: Sign In With Farcaster (SIWF)
 * - MiniKitProvider: Base Mini App SDK
 * 
 * Per docs/llms-full.txt:
 * "SIWF / Quick Auth — Social identity with low friction"
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AuthKitProvider config={authKitConfig}>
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
        </AuthKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
