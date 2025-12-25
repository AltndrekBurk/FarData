/**
 * Backend Signer for Claim Signatures
 * 
 * SERVER-SIDE ONLY - Never import in frontend
 * 
 * Creates signatures for eligible participants to claim rewards.
 * Signature is verified by the smart contract.
 */

import { 
  createWalletClient, 
  http, 
  keccak256, 
  toBytes,
  encodePacked,
  type Hex,
} from 'viem';
import { baseSepolia } from 'viem/chains';
import { privateKeyToAccount } from 'viem/accounts';
import { surveyIdToBytes32 } from './surveyPool';

// Contract address
const SURVEY_POOL_ADDRESS = process.env.NEXT_PUBLIC_SURVEY_POOL_ADDRESS as `0x${string}`;
const CHAIN_ID = baseSepolia.id; // 84532

/**
 * Generate a unique nonce for claim
 */
export function generateNonce(): Hex {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substring(2);
  return keccak256(toBytes(`${timestamp}-${random}`));
}

/**
 * Create claim signature for a participant
 * 
 * @param surveyId Survey UUID
 * @param participantAddress Participant wallet address
 * @param nonce Unique nonce to prevent replay
 * @returns Signature that can be used to claim reward
 */
export async function createClaimSignature(
  surveyId: string,
  participantAddress: `0x${string}`,
  nonce: Hex
): Promise<Hex> {
  const privateKey = process.env.SIGNER_PRIVATE_KEY as Hex;
  
  if (!privateKey) {
    throw new Error('SIGNER_PRIVATE_KEY not configured');
  }
  
  if (!SURVEY_POOL_ADDRESS) {
    throw new Error('SURVEY_POOL_ADDRESS not configured');
  }
  
  const account = privateKeyToAccount(privateKey);
  
  const walletClient = createWalletClient({
    account,
    chain: baseSepolia,
    transport: http(),
  });
  
  const surveyIdBytes32 = surveyIdToBytes32(surveyId);
  
  // Create message hash matching contract's verification
  // keccak256(abi.encodePacked(surveyId, participant, nonce, chainId, contractAddress))
  const messageHash = keccak256(
    encodePacked(
      ['bytes32', 'address', 'bytes32', 'uint256', 'address'],
      [surveyIdBytes32, participantAddress, nonce, BigInt(CHAIN_ID), SURVEY_POOL_ADDRESS]
    )
  );
  
  // Sign the message (will add Ethereum signed message prefix)
  const signature = await walletClient.signMessage({
    message: { raw: messageHash as Hex },
  });
  
  return signature;
}

/**
 * Get signer address (for verification)
 */
export function getSignerAddress(): `0x${string}` | null {
  const privateKey = process.env.SIGNER_PRIVATE_KEY as Hex;
  
  if (!privateKey) {
    return null;
  }
  
  const account = privateKeyToAccount(privateKey);
  return account.address;
}

