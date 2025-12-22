'use client';

import { useState } from 'react';
import { Survey } from '~/lib/db/schema';
import { 
  Transaction, 
  TransactionButton, 
  TransactionStatus,
  TransactionStatusLabel,
  TransactionStatusAction,
} from '@coinbase/onchainkit/transaction';
import { parseEther } from 'viem';
import { base } from 'wagmi/chains';

interface FundPoolProps {
  survey: Survey;
  onFunded: (txHash: string) => void;
}

/**
 * Pool funding component using OnchainKit Transaction.
 * Company uses this to fund the survey pool.
 */
export function FundPool({ survey, onFunded }: FundPoolProps) {
  const [error, setError] = useState<string | null>(null);
  
  // Simple ETH transfer for now
  // TODO: Replace with actual escrow contract call
  const calls = [
    {
      to: '0x0000000000000000000000000000000000000000' as const, // Placeholder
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
    <div className="p-6 bg-white rounded-xl border border-gray-200">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        Fund Survey Pool
      </h3>
      
      <div className="space-y-3 mb-6">
        <div className="flex justify-between">
          <span className="text-gray-600">Pool Amount</span>
          <span className="font-medium">{survey.poolAmount} {survey.poolToken}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Target Responses</span>
          <span className="font-medium">{survey.targetResponses}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-600">Reward per Response</span>
          <span className="font-medium text-green-600">{rewardPerResponse} {survey.poolToken}</span>
        </div>
      </div>
      
      {error && (
        <div className="p-4 mb-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
          {error}
        </div>
      )}
      
      <Transaction
        chainId={base.id}
        calls={calls}
        onSuccess={handleSuccess}
        onError={handleError}
      >
        <TransactionButton 
          text={`Fund ${survey.poolAmount} ${survey.poolToken}`}
          className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700"
        />
        <TransactionStatus>
          <TransactionStatusLabel />
          <TransactionStatusAction />
        </TransactionStatus>
      </Transaction>
      
      <p className="mt-4 text-xs text-gray-500 text-center">
        Funds will be used to reward survey participants
      </p>
    </div>
  );
}

