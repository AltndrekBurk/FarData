# FarData Smart Contracts

Smart contracts for the FarData survey reward system on Base Sepolia.

## Setup

1. Install dependencies:
```bash
cd contracts
npm install
```

2. Create `.env` file with:
```
DEPLOYER_PRIVATE_KEY=0x...your_private_key...
BASESCAN_API_KEY=...optional_for_verification...
```

3. Get test ETH from [Base Sepolia Faucet](https://www.alchemy.com/faucets/base-sepolia)

## Deploy

```bash
npm run deploy:sepolia
```

## Contract: SurveyPool

### Functions

- `createPool(surveyId, targetResponses)` - Company creates pool with ETH
- `claimReward(surveyId, nonce, signature)` - Participant claims with backend signature
- `closePool(surveyId)` - Close pool and refund remaining
- `getPool(surveyId)` - Get pool info
- `canClaim(surveyId, participant)` - Check if can claim

### Flow

1. Company calls `createPool` with ETH
2. Participant completes survey
3. Backend verifies eligibility and generates signature
4. Participant calls `claimReward` with signature
5. Contract verifies signature and sends ETH

## Environment Variables (Main App)

After deployment, add to `.env.local`:
```
NEXT_PUBLIC_SURVEY_POOL_ADDRESS=0x...deployed_contract...
SIGNER_PRIVATE_KEY=0x...same_as_deployer...
```

