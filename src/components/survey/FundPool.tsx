'use client';

import { useState, useMemo } from 'react';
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
 */
export function FundPool({ survey, onFunded }: FundPoolProps) {
  const [txError, setTxError] = useState<string | null>(null);

  // Memoize calldata preparation to avoid re-runs and render-phase errors
  const { calls, preparationError, debugInfo } = useMemo(() => {
    try {
      const poolAmount = parseFloat(survey.poolAmount);
      // Basic validation
      if (isNaN(poolAmount) || poolAmount <= 0) {
        throw new Error('Invalid pool amount');
      }

      const calldata = getCreatePoolCalldata(
        survey.id,
        survey.targetResponses,
        survey.poolAmount
      );

      return {
        calls: [calldata],
        preparationError: null,
        debugInfo: `Survey ID: ${survey.id}, Target: ${survey.targetResponses}, Amount: ${survey.poolAmount}`
      };
    } catch (err: any) {
      return {
        calls: [],
        preparationError: err.message || 'Failed to prepare transaction',
        debugInfo: null
      };
    }
  }, [survey.id, survey.targetResponses, survey.poolAmount]);

  // Check if reward per response is too small
  const poolAmount = parseFloat(survey.poolAmount);
  const rewardPerResponse = survey.targetResponses > 0
    ? poolAmount / survey.targetResponses
    : 0;

  const handleSuccess = (response: { transactionReceipts?: Array<{ transactionHash: string }>; transactionHash?: string }) => {
    console.log('[FundPool] Transaction success response:', JSON.stringify(response, null, 2));
    
    // Try multiple ways to get transaction hash (OnchainKit may return different formats)
    const txHash = response.transactionReceipts?.[0]?.transactionHash 
      || response.transactionHash
      || (response as any).hash;
    
    if (txHash) {
      console.log('[FundPool] Transaction successful, hash:', txHash);
      setTxError(null);
      
      // Call onFunded callback
      try {
        onFunded(txHash);
      } catch (err) {
        console.error('[FundPool] Error calling onFunded callback:', err);
        setTxError('Transaction succeeded but failed to update quest status');
      }
    } else {
      console.error('[FundPool] No transaction hash found in response:', response);
      setTxError('Transaction succeeded but no hash received. Please refresh the page.');
    }
  };

  const handleError = (err: { message?: string; code?: string; data?: any }) => {
    console.error('[FundPool] Transaction error:', err);

    // More detailed error messages
    let errorMessage = 'Transaction failed';

    if (err.message) {
      errorMessage = err.message;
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

    setTxError(errorMessage);
  };

  const rewardPerResponseDisplay = rewardPerResponse.toFixed(6);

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

      {/* Show Preparation Error */}
      {preparationError && (
        <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-200 text-sm font-medium mb-1">Configuration Error</p>
          <p className="text-red-300/80 text-xs">{preparationError}</p>
        </div>
      )}

      {/* Show Transaction Error */}
      {txError && (
        <div className="p-4 mb-4 bg-red-500/10 border border-red-500/20 rounded-lg">
          <p className="text-red-200 text-sm font-medium mb-1">Transaction Failed</p>
          <p className="text-red-300/80 text-xs">{txError}</p>
        </div>
      )}

      {debugInfo && (
        <p className="text-[10px] text-gray-500 font-mono mb-2 text-center opacity-50">
          {debugInfo}
        </p>
      )}

      {calls.length > 0 && !preparationError ? (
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
          Get test ETH from faucet
        </p>
      </div>
    </GlassCard>
  );
}
