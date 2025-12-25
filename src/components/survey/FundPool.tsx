'use client';

import { useState } from 'react';
import { Survey } from '~/lib/db/schema';
import { GlassCard } from '~/components/ui/GlassCard';
import {
  Transaction,
  TransactionButton,
  TransactionStatus,
  TransactionStatusLabel,
  TransactionStatusAction,
} from '@coinbase/onchainkit/transaction';
import { parseEther } from 'viem';
import { baseSepolia } from 'wagmi/chains';

/**
 * Pool contract address on Base Sepolia testnet
 * This is a placeholder - replace with actual escrow contract
 * 
 * For testing: Using a burn address to simulate funding
 * In production: Deploy actual escrow contract
 */
const POOL_ADDRESS = '0x000000000000000000000000000000000000dEaD' as const;

interface FundPoolProps {
  survey: Survey;
  onFunded: (txHash: string) => void;
}

/**
 * Pool funding component using OnchainKit Transaction.
 * Company uses this to fund the survey pool on Base Sepolia testnet.
 * 
 * NOTE: Currently using Base Sepolia for testing
 */
export function FundPool({ survey, onFunded }: FundPoolProps) {
  const [error, setError] = useState<string | null>(null);

  // Simple ETH transfer to pool address
  // TODO: Replace with actual escrow contract call
  const calls = [
    {
      to: POOL_ADDRESS,
      value: parseEther(survey.poolAmount),
      data: '0x' as const,
    },
  ];

  const handleSuccess = (response: { transactionReceipts: Array<{ transactionHash: string }> }) => {
    const txHash = response.transactionReceipts[0]?.transactionHash;
    if (txHash) {
      onFunded(txHash);
    }
  };

  const handleError = (err: { message?: string }) => {
    setError(err.message || 'Transaction failed');
  };

  const rewardPerResponse = (
    parseFloat(survey.poolAmount) / survey.targetResponses
  ).toFixed(6);

  return (
    <GlassCard className="p-6 border-white/10">
      <h3 className="text-lg font-semibold text-white mb-4">
        Fund Survey Pool
      </h3>

      <div className="space-y-3 mb-6">
        <div className="flex justify-between border-b border-white/5 pb-2">
          <span className="text-gray-400">Pool Amount</span>
          <span className="font-medium text-white">{survey.poolAmount} {survey.poolToken}</span>
        </div>
        <div className="flex justify-between border-b border-white/5 pb-2">
          <span className="text-gray-400">Target Responses</span>
          <span className="font-medium text-white">{survey.targetResponses}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-400">Reward per Response</span>
          <span className="font-medium text-primary">{rewardPerResponse} {survey.poolToken}</span>
        </div>
      </div>

      {error && (
        <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg text-red-200 text-sm">
          {error}
        </div>
      )}

      <Transaction
        chainId={baseSepolia.id}
        calls={calls}
        onSuccess={handleSuccess}
        onError={handleError}
      >
        <TransactionButton
          text={`Fund ${survey.poolAmount} ${survey.poolToken}`}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-3 rounded-xl font-medium hover:shadow-lg transition-all"
        />
        <TransactionStatus>
          <TransactionStatusLabel />
          <TransactionStatusAction />
        </TransactionStatus>
      </Transaction>

      <p className="mt-4 text-xs text-gray-500 text-center">
        Funds will be used to reward survey participants
      </p>
      
      {/* Testnet indicator */}
      <div className="mt-3 px-3 py-1.5 bg-yellow-500/10 border border-yellow-500/20 rounded-lg text-center">
        <p className="text-xs text-yellow-400 font-medium">
          ⚠️ Base Sepolia Testnet
        </p>
        <p className="text-[10px] text-yellow-400/60">
          Get test ETH from <a href="https://www.alchemy.com/faucets/base-sepolia" target="_blank" rel="noopener noreferrer" className="underline hover:text-yellow-300">faucet</a>
        </p>
      </div>
    </GlassCard>
  );
}

