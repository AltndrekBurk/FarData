/**
 * Reward Distribution Logic
 * 
 * Handles reward payouts to survey participants.
 * 
 * IMPORTANT: No identity data is used.
 * Rewards are sent to the wallet address provided at submission.
 */

import { parseEther, formatEther } from 'viem';
import { getSurvey, calculateRewardPerResponse } from '~/lib/db/surveys';
import { getResponse, markResponsePaid, getPendingPayouts } from '~/lib/db/responses';
import { requireFeature } from '~/lib/config';

/**
 * Calculate the reward amount for a single response.
 */
export async function getRewardAmount(surveyId: string): Promise<{
  amountEther: string;
  amountWei: bigint;
}> {
  requireFeature('PAYMENTS');
  
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  
  const amountEther = calculateRewardPerResponse(survey);
  const amountWei = parseEther(amountEther);
  
  return {
    amountEther,
    amountWei,
  };
}

/**
 * Process a reward payout for a response.
 * Records the transaction hash.
 */
export async function processRewardPayout(
  responseId: string,
  txHash: string
): Promise<void> {
  requireFeature('PAYMENTS');
  
  const response = await getResponse(responseId);
  if (!response) {
    throw new Error('Response not found');
  }
  
  if (response.payoutTxHash) {
    throw new Error('Response already paid');
  }
  
  const { amountEther } = await getRewardAmount(response.surveyId);
  
  await markResponsePaid(responseId, txHash, amountEther);
}

/**
 * Get all pending payouts for a survey.
 */
export async function listPendingPayouts(surveyId: string) {
  requireFeature('PAYMENTS');
  
  const survey = await getSurvey(surveyId);
  if (!survey) {
    throw new Error('Survey not found');
  }
  
  const { amountEther, amountWei } = await getRewardAmount(surveyId);
  const pendingResponses = await getPendingPayouts(surveyId);
  
  return {
    surveyId,
    rewardPerResponse: amountEther,
    rewardPerResponseWei: amountWei.toString(),
    pendingPayouts: pendingResponses.map(r => ({
      responseId: r.id,
      payoutAddress: r.payoutAddress,
      submittedAt: r.submittedAt,
    })),
    totalPending: pendingResponses.length,
    totalPendingAmount: formatEther(amountWei * BigInt(pendingResponses.length)),
  };
}

/**
 * Prepare payout transaction parameters.
 * Used by OnchainKit for transaction execution.
 */
export async function preparePayoutTransaction(
  responseId: string
): Promise<{
  to: `0x${string}`;
  value: bigint;
  responseId: string;
}> {
  requireFeature('PAYMENTS');
  
  const response = await getResponse(responseId);
  if (!response) {
    throw new Error('Response not found');
  }
  
  if (response.payoutTxHash) {
    throw new Error('Response already paid');
  }
  
  const { amountWei } = await getRewardAmount(response.surveyId);
  
  return {
    to: response.payoutAddress as `0x${string}`,
    value: amountWei,
    responseId,
  };
}

