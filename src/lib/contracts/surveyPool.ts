/**
 * SurveyPool Contract Integration
 * 
 * Handles interaction with the SurveyPool smart contract on Base Sepolia.
 * 
 * Contract functions:
 * - createPool: Company funds survey pool
 * - claimReward: Participant claims reward with signature
 * - getPool: Get pool info
 */

import { 
  createPublicClient, 
  createWalletClient, 
  http, 
  parseEther,
  keccak256,
  toBytes,
  encodeFunctionData,
  type Hex,
} from 'viem';
import { baseSepolia } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';

// Contract address on Base Sepolia (deployed 2025-12-25)
// Fallback to deployed address if env not set
export const SURVEY_POOL_ADDRESS = (process.env.NEXT_PUBLIC_SURVEY_POOL_ADDRESS || '0x925Ed633fB1A073155A133D45DB7dE92c3B1E198') as `0x${string}`;

// Contract ABI (only the functions we need)
export const SURVEY_POOL_ABI = [
  {
    name: 'createPool',
    type: 'function',
    stateMutability: 'payable',
    inputs: [
      { name: 'surveyId', type: 'bytes32' },
      { name: 'targetResponses', type: 'uint256' },
    ],
    outputs: [],
  },
  {
    name: 'claimReward',
    type: 'function',
    stateMutability: 'nonpayable',
    inputs: [
      { name: 'surveyId', type: 'bytes32' },
      { name: 'nonce', type: 'bytes32' },
      { name: 'signature', type: 'bytes' },
    ],
    outputs: [],
  },
  {
    name: 'getPool',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: 'surveyId', type: 'bytes32' }],
    outputs: [
      { name: 'totalAmount', type: 'uint256' },
      { name: 'remainingAmount', type: 'uint256' },
      { name: 'rewardPerResponse', type: 'uint256' },
      { name: 'targetResponses', type: 'uint256' },
      { name: 'currentResponses', type: 'uint256' },
      { name: 'creator', type: 'address' },
      { name: 'active', type: 'bool' },
    ],
  },
  {
    name: 'canClaim',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'surveyId', type: 'bytes32' },
      { name: 'participant', type: 'address' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
  {
    name: 'hasClaimed',
    type: 'function',
    stateMutability: 'view',
    inputs: [
      { name: 'surveyId', type: 'bytes32' },
      { name: 'participant', type: 'address' },
    ],
    outputs: [{ name: '', type: 'bool' }],
  },
] as const;

// Public client for read operations
export const publicClient = createPublicClient({
  chain: baseSepolia,
  transport: http(),
});

/**
 * Convert survey UUID to bytes32
 */
export function surveyIdToBytes32(surveyId: string): Hex {
  return keccak256(toBytes(surveyId));
}

/**
 * Get pool creation parameters for OnchainKit Transaction
 * Used by company to fund survey pool
 */
export function getCreatePoolCalldata(
  surveyId: string,
  targetResponses: number,
  poolAmountEth: string
) {
  const surveyIdBytes32 = surveyIdToBytes32(surveyId);
  
  return {
    to: SURVEY_POOL_ADDRESS,
    value: parseEther(poolAmountEth),
    data: encodeFunctionData({
      abi: SURVEY_POOL_ABI,
      functionName: 'createPool',
      args: [surveyIdBytes32, BigInt(targetResponses)],
    }),
  };
}

/**
 * Get claim reward calldata for OnchainKit Transaction
 * Used by participant to claim reward after eligibility check
 */
export function getClaimRewardCalldata(
  surveyId: string,
  nonce: Hex,
  signature: Hex
) {
  const surveyIdBytes32 = surveyIdToBytes32(surveyId);
  
  return {
    to: SURVEY_POOL_ADDRESS,
    value: 0n,
    data: encodeFunctionData({
      abi: SURVEY_POOL_ABI,
      functionName: 'claimReward',
      args: [surveyIdBytes32, nonce, signature],
    }),
  };
}

/**
 * Check if participant can claim reward
 */
export async function canParticipantClaim(
  surveyId: string,
  participantAddress: `0x${string}`
): Promise<boolean> {
  try {
    const surveyIdBytes32 = surveyIdToBytes32(surveyId);
    
    const result = await publicClient.readContract({
      address: SURVEY_POOL_ADDRESS,
      abi: SURVEY_POOL_ABI,
      functionName: 'canClaim',
      args: [surveyIdBytes32, participantAddress],
    });
    
    return result as boolean;
  } catch (error) {
    console.error('Error checking claim status:', error);
    return false;
  }
}

/**
 * Check if participant has already claimed
 */
export async function hasParticipantClaimed(
  surveyId: string,
  participantAddress: `0x${string}`
): Promise<boolean> {
  try {
    const surveyIdBytes32 = surveyIdToBytes32(surveyId);
    
    const result = await publicClient.readContract({
      address: SURVEY_POOL_ADDRESS,
      abi: SURVEY_POOL_ABI,
      functionName: 'hasClaimed',
      args: [surveyIdBytes32, participantAddress],
    });
    
    return result as boolean;
  } catch (error) {
    console.error('Error checking claimed status:', error);
    return false;
  }
}

/**
 * Get pool information
 */
export async function getPoolInfo(surveyId: string) {
  try {
    const surveyIdBytes32 = surveyIdToBytes32(surveyId);
    
    const result = await publicClient.readContract({
      address: SURVEY_POOL_ADDRESS,
      abi: SURVEY_POOL_ABI,
      functionName: 'getPool',
      args: [surveyIdBytes32],
    });
    
    const [
      totalAmount,
      remainingAmount,
      rewardPerResponse,
      targetResponses,
      currentResponses,
      creator,
      active,
    ] = result as [bigint, bigint, bigint, bigint, bigint, `0x${string}`, boolean];
    
    return {
      totalAmount,
      remainingAmount,
      rewardPerResponse,
      targetResponses: Number(targetResponses),
      currentResponses: Number(currentResponses),
      creator,
      active,
    };
  } catch (error) {
    console.error('Error getting pool info:', error);
    return null;
  }
}

