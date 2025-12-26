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
import { baseSepolia } from 'wagmi/chains';
import { getCreatePoolCalldata, SURVEY_POOL_ADDRESS } from '~/lib/contracts/surveyPool';

interface FundPoolProps {
  survey: Survey;
  onFunded: (txHash: string) => void;
}

/**
 * Pool funding component using OnchainKit Transaction.
 * Company uses this to fund the survey pool on Base Sepolia testnet.
 * 
 * Calls SurveyPool.createPool() to:
 * 1. Create a pool mapping for this survey
 * 2. Deposit ETH for participant rewards
 * 
 * NOTE: Currently using Base Sepolia for testing
 */
export function FundPool({ survey, onFunded }: FundPoolProps) {
  const [error, setError] = useState<string | null>(null);
  const [debugInfo, setDebugInfo] = useState<string | null>(null);

  // Validate inputs before creating calldata
  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = poolAmount / survey.targetResponses;

  // Check if reward per response is too small (contract requires > 0)
  if (rewardPerResponse <= 0) {
    console.error('[FundPool] Invalid reward per response:', rewardPerResponse);
  }

  // Create pool call - deposits ETH and creates survey mapping
  let poolCalldata;
  let calls: any[] = [];
  
  try {
    poolCalldata = getCreatePoolCalldata(
      survey.id,
      survey.targetResponses,
      survey.poolAmount
    );
    
    calls = [poolCalldata];
    
    // Debug info
    if (typeof window !== 'undefined') {
      setDebugInfo(`Survey ID: ${survey.id}, Target: ${survey.targetResponses}, Amount: ${survey.poolAmount} ETH`);
    }
  } catch (err) {
    console.error('[FundPool] Error creating calldata:', err);
    const errorMsg = err instanceof Error ? err.message : 'Unknown error';
    if (typeof window !== 'undefined') {
      setError(`Failed to prepare transaction: ${errorMsg}`);
    }
  }

  const handleSuccess = (response: { transactionReceipts: Array<{ transactionHash: string }> }) => {
    const txHash = response.transactionReceipts[0]?.transactionHash;
    if (txHash) {
      console.log('[FundPool] Transaction successful:', txHash);
      setError(null);
      setDebugInfo(null);
      onFunded(txHash);
    } else {
      console.error('[FundPool] No transaction hash in response:', response);
      setError('Transaction succeeded but no hash received');
    }
  };

  const handleError = (err: { message?: string; code?: string; data?: any }) => {
    console.error('[FundPool] Transaction error:', err);
    
    // More detailed error messages
    let errorMessage = 'Transaction failed';
    
    if (err.message) {
      errorMessage = err.message;
      
      // Check for common contract errors
      if (err.message.includes('Pool already exists') || err.message.includes('Pool was used before')) {
        errorMessage = 'This quest pool has already been created. Please check the quest status.';
      } else if (err.message.includes('Reward too small') || err.message.includes('Must send ETH')) {
        errorMessage = `Reward per response is too small (${rewardPerResponse.toFixed(9)} ETH). Please increase pool amount or decrease target responses.`;
      } else if (err.message.includes('user rejected') || err.message.includes('denied')) {
        errorMessage = 'Transaction was rejected. Please approve the transaction in your wallet.';
      } else if (err.message.includes('insufficient funds')) {
        errorMessage = 'Insufficient ETH balance. Please add more ETH to your wallet.';
      }
    }
    
    setError(errorMessage);
  };

  const rewardPerResponseDisplay = (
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
          <span className="font-medium text-primary">{rewardPerResponseDisplay} {survey.poolToken}</span>
        </div>
        {rewardPerResponse <= 0 && (
          <div className="p-2 mt-2 bg-yellow-500/10 border border-yellow-500/20 rounded text-yellow-200 text-xs">
            ⚠️ Warning: Reward per response is too small. Contract may reject this transaction.
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-200 text-sm font-medium mb-1">Request denied.</p>
          <p className="text-red-300/80 text-xs">{error}</p>
          {debugInfo && (
            <p className="text-red-400/60 text-[10px] mt-2 font-mono">{debugInfo}</p>
          )}
        </div>
      )}

      {calls.length > 0 ? (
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
      ) : (
        <button
          disabled
          className="w-full bg-gray-600 text-gray-400 py-3 rounded-xl font-medium cursor-not-allowed"
        >
          Cannot prepare transaction
        </button>
      )}

      <p className="mt-4 text-xs text-gray-500 text-center">
        Funds will be deposited to the SurveyPool contract
      </p>
      
      {/* Contract info */}
      <div className="mt-3 p-3 bg-white/5 border border-white/10 rounded-lg">
        <p className="text-[10px] text-gray-500 mb-1">Contract Address:</p>
        <p className="text-[10px] text-gray-400 font-mono break-all">
          {SURVEY_POOL_ADDRESS}
        </p>
      </div>
      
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

