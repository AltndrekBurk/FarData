'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { WagmiProvider } from 'wagmi';
import { OnchainKitProvider } from '@coinbase/onchainkit';
import { AuthKitProvider } from '@farcaster/auth-kit';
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
 * - WagmiProvider: Wallet connections (Base Sepolia testnet)
 * - QueryClientProvider: React Query for data fetching
 * - AuthKitProvider: Sign In With Farcaster (SIWF)
 * - OnchainKitProvider: Base Mini App SDK
 * 
 * Per docs/llms-full.txt:
 * "SIWF / Quick Auth — Social identity with low friction"
 * 
 * NOTE: Currently using Base Sepolia testnet for testing
 */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <AuthKitProvider config={authKitConfig}>
          <OnchainKitProvider
            apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
            chain={CHAIN}
          >
            {children}
          </OnchainKitProvider>
        </AuthKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
