/**
 * Pool Funding Logic
 * 
 * Handles survey pool funding via OnchainKit transactions.
 * No identity data is processed.
 * 
 * Currently configured for Base Sepolia testnet.
 */

import { parseEther } from 'viem';
import { getSurvey, activateSurvey } from '~/lib/db/surveys';
import { requireFeature } from '~/lib/config';

/**
 * Network configuration
 * Currently: Base Sepolia testnet
 * Production: Switch to Base mainnet
 */
export const NETWORK_CONFIG = {
  name: 'Base Sepolia',
  chainId: 84532, // Base Sepolia chain ID
  isTestnet: true,
  explorerUrl: 'https://sepolia.basescan.org',
  faucetUrl: 'https://www.alchemy.com/faucets/base-sepolia',
} as const;

/**
 * Pool contract address on Base Sepolia testnet.
 * Using burn address for testing - replace with actual escrow contract
 * 
 * TODO: Deploy actual escrow contract on Base Sepolia
 */
export const POOL_CONTRACT_ADDRESS = '0x000000000000000000000000000000000000dEaD' as const;

/**
 * Get pool funding parameters for a survey.
 * Used by OnchainKit Transaction component.
 */
export async function getPoolFundingParams(surveyId: string) {
  requireFeature('PAYMENTS');
  
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  
  if (survey.status !== 'PENDING_PAYMENT') {
    throw new Error('Survey is not awaiting payment');
  }
  
  return {
    surveyId: survey.id,
    amount: survey.poolAmount,
    token: survey.poolToken,
    amountWei: parseEther(survey.poolAmount).toString(),
    targetResponses: survey.targetResponses,
    rewardPerResponse: calculateRewardPerResponse(survey.poolAmount, survey.targetResponses),
  };
}

/**
 * Calculate reward per response.
 * Simple equal split.
 */
export function calculateRewardPerResponse(
  poolAmount: string, 
  targetResponses: number
): string {
  const amount = parseFloat(poolAmount);
  return (amount / targetResponses).toFixed(18);
}

/**
 * Confirm pool funding.
 * Called after transaction is confirmed on-chain.
 */
export async function confirmPoolFunding(surveyId: string, txHash: string) {
  requireFeature('PAYMENTS');
  
  const survey = await activateSurvey(surveyId, txHash);
  if (!survey) {
    throw new Error('Failed to activate survey');
  }
  
  return survey;
}

/**
 * Get payment status for a survey.
 */
export async function getPaymentStatus(surveyId: string) {
  requireFeature('PAYMENTS');
  
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  
  return {
    surveyId: survey.id,
    status: survey.status,
    isPaid: survey.paymentTxHash !== null,
    txHash: survey.paymentTxHash,
    poolAmount: survey.poolAmount,
    poolToken: survey.poolToken,
  };
}

