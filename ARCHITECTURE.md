# ARCHITECTURE.md

## Survey Mini App — Technical Architecture

This document describes the technical architecture for both MVP (Phase 1) and Future (Phase 2) implementations.

---

## Overview

The application is designed with a **phase-based architecture**:

* **Phase 1 (MVP):** Anonymous surveys with Neynar eligibility check (no AI)
* **Phase 2 (Future):** AI-powered segmentation with cast analysis

**Key Design Principle:** Phase 1 architecture is built to support Phase 2 without major refactoring.

---

## Phase 1 (MVP) Architecture

### Tech Stack

```
Frontend:
  - Next.js 15 (App Router)
  - React 19
  - @coinbase/minikit (Base Mini App)
  - @coinbase/onchainkit (Payments)
  - Tailwind CSS

Backend:
  - Next.js API Routes
  - Vercel Serverless
  - Neynar SDK (server-side, eligibility check)
  
Database:
  - TBD (Vercel Postgres / Supabase / Upstash)
  
Blockchain:
  - Base (payment settlements)

External APIs:
  - Neynar (Farcaster profile data - eligibility)
```

---

### Data Flow (MVP)

```
┌─────────────────────────────────────────┐
│           Base App (Mini App)           │
│                                         │
│  ┌─────────────────────────────────┐   │
│  │   Survey Create Flow            │   │
│  │   1. Define questions           │   │
│  │   2. Set eligibility criteria   │   │
│  │   3. Set pool amount            │   │
│  │   4. Pay via OnchainKit         │   │
│  └──────────────┬──────────────────┘   │
│                 ↓                       │
│  ┌─────────────────────────────────┐   │
│  │   Survey Fill Flow              │   │
│  │   1. Browse active surveys      │   │
│  │   2. Answer questions           │   │
│  │   3. Submit → SIWF auth         │   │
│  └──────────────┬──────────────────┘   │
└─────────────────┼───────────────────────┘
                  ↓
         ┌────────────────┐
         │   API Routes   │
         │                │
         │ 1. Verify SIWF │
         │ 2. Extract FID │ ← RAM only
         │ 3. Neynar API  │ ← Eligibility
         │ 4. DELETE FID  │ ← Critical!
         │ 5. Store anon  │
         │ 6. Execute pay │
         └────────┬───────┘
                  ↓
         ┌────────────────┐
         │    Database    │
         │                │
         │ - surveys      │
         │ - responses    │ ← Anonymous only
         │ - payments     │
         └────────────────┘
```

**FID is temporary (RAM only). Profile deleted after eligibility. No AI.**

---

### API Routes (MVP)

#### `POST /api/survey/create`

**Input:**
```typescript
{
  title: string
  questions: Array<{
    text: string
    options: string[]
  }>
  eligibilityCriteria: {
    minFollowers: number      // e.g., 100
    minAccountAgeDays: number // e.g., 30
    minCastCount: number      // e.g., 10
  }
  poolAmount: string // ETH/USDC
  targetResponses: number
}
```

**Output:**
```typescript
{
  surveyId: string
  escrowAddress: string
  status: "pending_payment"
}
```

---

#### `POST /api/survey/submit`

**Input:**
```typescript
{
  surveyId: string
  answers: Array<{
    questionId: string
    selectedOption: number
  }>
  siwfPayload: {
    signature: string
    message: string
    address: string
  }
}
```

**Server Process (Phase 1):**
```typescript
// 1. Verify SIWF signature
const verified = await verifySIWF(siwfPayload)
if (!verified) return { error: "invalid_signature" }

// 2. Extract FID (RAM only)
const fid = extractFID(siwfPayload.message)

// 3. Fetch profile from Neynar (RAM only)
const profile = await neynar.getUserByFid(fid)

// 4. Check eligibility
const eligible = checkEligibility(profile, survey.eligibilityCriteria)

// 5. DELETE immediately (critical!)
delete fid
delete profile

// 6. Handle result
if (!eligible) {
  return { error: "ineligible" }
}

// 7. Store anonymous response
await db.responses.insert({
  surveyId,
  answers,
  submittedAt: new Date()
})

// 8. Execute payment
const txHash = await executePayment(...)

return { responseId, payoutTxHash: txHash }
```

**Output:**
```typescript
{
  responseId: string
  payoutTxHash: string
  amount: string
}
// OR
{
  error: "ineligible" | "invalid_signature"
}
```

---

### Eligibility Check Function (Phase 1)

```typescript
interface EligibilityCriteria {
  minFollowers: number
  minAccountAgeDays: number
  minCastCount: number
}

function checkEligibility(
  profile: NeynarProfile, 
  criteria: EligibilityCriteria
): boolean {
  // Check followers
  if (profile.followerCount < criteria.minFollowers) {
    return false
  }
  
  // Check account age
  const accountAgeDays = daysSince(profile.registeredAt)
  if (accountAgeDays < criteria.minAccountAgeDays) {
    return false
  }
  
  // Check activity (cast count)
  if (profile.castCount < criteria.minCastCount) {
    return false
  }
  
  return true
}

// Helper
function daysSince(date: Date): number {
  return Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24))
}
```

---

### Database Schema (MVP)

```sql
-- Surveys table
CREATE TABLE surveys (
  id UUID PRIMARY KEY,
  title TEXT NOT NULL,
  questions JSONB NOT NULL,
  eligibility_criteria JSONB NOT NULL, -- { minFollowers, minAccountAgeDays, minCastCount }
  pool_amount DECIMAL NOT NULL,
  target_responses INT NOT NULL,
  current_responses INT DEFAULT 0,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Responses table (anonymous - NO identity)
CREATE TABLE responses (
  id UUID PRIMARY KEY,
  survey_id UUID REFERENCES surveys(id),
  answers JSONB NOT NULL,
  submitted_at TIMESTAMP DEFAULT NOW()
  -- NO fid column
  -- NO username column
  -- NO profile data
);

-- Payments table
CREATE TABLE payments (
  id UUID PRIMARY KEY,
  response_id UUID REFERENCES responses(id),
  tx_hash TEXT NOT NULL,
  amount DECIMAL NOT NULL,
  paid_at TIMESTAMP DEFAULT NOW()
);
```

**No identity columns. Fully anonymous. FID is never stored.**

---

## Phase 2 (Future) Architecture

> **Not implemented yet. Design only.**

### Additional Tech Stack (Phase 2)

```
Added:
  - Neynar SDK (server-side)
  - Anthropic Claude API (AI segmentation)
  - Redis (ephemeral FID cache)
```

---

### Data Flow (Phase 2)

```
┌─────────────────────────────────────────┐
│           Base App (Mini App)           │
│                                         │
│  Survey Fill Flow (with auth):          │
│  1. Browse surveys                      │
│  2. Answer questions                    │
│  3. Submit → SIWF auth triggered        │
└──────────────┬──────────────────────────┘
               ↓
      ┌────────────────────┐
      │  API Routes        │
      │                    │
      │ 1. Verify SIWF     │
      │ 2. Extract FID     │ ← RAM only, never persist
      └────────┬───────────┘
               ↓
      ┌────────────────────┐
      │  Neynar Pipeline   │
      │                    │
      │ 1. Fetch profile   │ ← Server-side only
      │ 2. Fetch casts     │ ← RAM only
      │ 3. Check eligibility│
      └────────┬───────────┘
               ↓
      ┌────────────────────┐
      │  Privacy Pipeline  │
      │                    │
      │ 1. Bucketize data  │
      │ 2. Extract themes  │ ← NOT raw cast text
      │ 3. DELETE FID      │ ← Critical!
      │ 4. DELETE casts    │ ← Critical!
      └────────┬───────────┘
               ↓
      ┌────────────────────┐
      │  AI Segmentation   │
      │                    │
      │ Input:             │
      │  - Buckets only    │
      │  - Survey answers  │
      │  - Segment labels  │
      │                    │
      │ Output:            │
      │  - Segment         │
      │  - Confidence      │
      └────────┬───────────┘
               ↓
      ┌────────────────────┐
      │    Database        │
      │                    │
      │ - responses        │
      │ - anon_features    │ ← Buckets only
      │ - segments         │ ← AI output
      └────────────────────┘
```

**FID and raw casts NEVER reach database.**

---

### API Routes (Phase 2)

#### `POST /api/survey/submit` (Phase 2 version)

**Input:**
```typescript
{
  surveyId: string
  answers: Array<{ questionId: string, selectedOption: number }>
  siwfPayload: {
    signature: string
    message: string
    address: string
  }
}
```

**Server Process:**
```typescript
// 1. Verify SIWF
const verified = await verifySIWF(siwfPayload)
if (!verified) return error

// 2. Extract FID (RAM only)
const fid = extractFID(siwfPayload.message)

// 3. Fetch data (RAM only, server-side)
const profile = await neynar.getUserByFid(fid)
const casts = await neynar.getCastsByFid(fid, { limit: 20 })

// 4. Check eligibility
const eligible = checkEligibility(profile)
if (!eligible) {
  // Delete immediately
  delete profile
  delete casts
  return { error: "ineligible" }
}

// 5. Anonymize (irreversible)
const anonFeatures = {
  ageBucket: bucketAge(profile.registeredAt),
  followerBucket: bucketFollowers(profile.followerCount),
  activityLevel: bucketActivity(casts.length),
  contentThemes: extractThemes(casts) // NOT raw text
}

// 6. DELETE identity (critical!)
delete fid
delete profile
delete casts

// 7. AI segment
const segment = await claude.categorize({
  features: anonFeatures,
  answers: answers,
  segments: survey.segmentDefinitions
})

// 8. Store (anonymous only)
await db.responses.insert({
  surveyId,
  answers,
  anonFeatures,
  segment: segment.label,
  confidence: segment.confidence
})

// 9. Payment
const txHash = await payUser(...)

return { success: true, txHash }
```

**Output:**
```typescript
{
  responseId: string
  segment: string // e.g., "technical_user"
  confidence: number
  payoutTxHash: string
}
```

---

### Database Schema (Phase 2 additions)

```sql
-- Additional columns for responses table
ALTER TABLE responses ADD COLUMN anon_features JSONB;
ALTER TABLE responses ADD COLUMN segment TEXT;
ALTER TABLE responses ADD COLUMN confidence DECIMAL;

-- Example anon_features (stored):
{
  "ageBucket": "6-12m",
  "followerBucket": "1k-10k",
  "activityLevel": "high",
  "contentThemes": ["technical", "social"]
}
```

**Still no FID, no username, no raw casts.**

---

## Security Guarantees

### Phase 1 (MVP)
- ✅ Anonymous by design (no identity collected)
- ✅ No privacy pipeline needed
- ✅ Simple, auditable

### Phase 2 (Future)
- ✅ FID exists only in RAM (never persisted)
- ✅ Cast content deleted after theme extraction
- ✅ Anonymization is irreversible
- ✅ AI never sees raw identity
- ✅ Re-identification is impossible

---

## Feature Flags

To support phased rollout, use environment variables:

```bash
# .env

# Phase 1 (MVP) - Required
NEYNAR_API_KEY=your_key          # Required for eligibility check

# Phase 2 Features - Disabled in Phase 1
FEATURE_CAST_ANALYSIS=false      # Phase 1: false, Phase 2: true
FEATURE_AI_SEGMENTATION=false    # Phase 1: false, Phase 2: true

# Phase 2 - Required when enabled
ANTHROPIC_API_KEY=your_key       # Required for AI segmentation
```

Code example:

```typescript
// In API route - Phase 1 (eligibility only)
const profile = await neynar.getUserByFid(fid)
const eligible = checkEligibility(profile, criteria)

// DELETE immediately after check
delete profile
delete fid

if (!eligible) {
  return { error: "ineligible" }
}

// Phase 2 features (disabled in Phase 1)
if (process.env.FEATURE_CAST_ANALYSIS === 'true') {
  const casts = await neynar.getCastsByFid(fid, { limit: 20 })
  const themes = extractThemes(casts)
  delete casts // DELETE immediately
}

if (process.env.FEATURE_AI_SEGMENTATION === 'true') {
  const segment = await aiSegmentation(anonFeatures, answers)
}
```

---

## Deployment Strategy

### Phase 1 (MVP)
1. Deploy to Vercel
2. Configure Base Mini App manifest
3. Submit to Base App review
4. Launch with basic surveys

### Phase 2 (Future)
1. Enable feature flags incrementally
2. Test privacy pipeline in staging
3. Conduct privacy audit
4. Run re-identification tests
5. Deploy to production
6. Monitor FID deletion compliance

---

## Testing Strategy

### Phase 1 Tests
- [ ] Survey creation flow
- [ ] Survey submission (anonymous)
- [ ] Payment execution
- [ ] Database integrity

### Phase 2 Tests
- [ ] SIWF verification
- [ ] Neynar API integration
- [ ] FID deletion (audit logs)
- [ ] Anonymization correctness
- [ ] AI segmentation accuracy
- [ ] Re-identification impossibility
- [ ] Privacy compliance

---

## Compliance Checklist

### Phase 1 (MVP)
- [ ] SIWF authentication (deferred)
- [ ] Neynar eligibility check (server-side)
- [ ] FID deletion after check (verified)
- [ ] No cast content fetching
- [ ] No profile data persistence
- [ ] Anonymous response storage
- [ ] Base Mini App compatible
- [ ] OnchainKit payments
- [ ] UI/UX review

### Phase 2 (Future)
- [ ] Cast content fetching (RAM only)
- [ ] Cast deletion verification
- [ ] Bucketization correctness
- [ ] AI input validation
- [ ] Privacy-by-design audit
- [ ] GDPR compliance check
- [ ] AI ethics review
- [ ] Re-identification testing

---

**End of Architecture Document**

See also:
- `APP.md` — Product specification
- `docs/APP_RULES.md` — Enforcement rules
- `docs/llms-full.txt` — Base Mini App guide

