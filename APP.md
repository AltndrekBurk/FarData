> ⚠️ This project follows Base Mini App rules.
> For MiniKit / OnchainKit / Auth constraints see:
> `docs/llms-full.txt`
# APP.md

## # Fardata — Privacy-First Research Mini App


**Base Mini App · Farcaster · Neynar · AI Segmentation · Privacy-First**

---

## 0. Canonical References (READ FIRST)

This project is governed by the following documents, in order of authority:

1. **APP.md** (this file) — product, architecture, flows
2. **docs/app_rules.md** — non-negotiable enforcement rules
3. **docs/llms-full.txt** — Base Mini App canonical LLM guide

If any implementation conflicts with these documents, **the implementation is invalid**.

---

## 1. Product Summary

This application is a **Base Mini App** that enables **# Fardata — Privacy-First Research Mini App
** inside the Base App (Farcaster ecosystem).

### Core Principles

* Identity is used **only temporarily** for eligibility checks
* Identity is **never persisted** or exposed
* Survey results are **anonymized** (AI segmentation in future phases)
* Payments are handled natively on **Base** via OnchainKit

### Development Phases

**MVP (Phase 1)** — # Fardata — Privacy-First Research Mini App
 with Eligibility Check
* Temporary FID usage (RAM only, for eligibility)
* Neynar integration (eligibility only, no cast content)
* Eligibility check: followers, account age, activity
* Anonymous response storage
* Manual analytics

**Phase 2** — AI Segmentation (Future)
* Everything from Phase 1
* Cast content fetching (RAM only)
* Cast theme extraction
* AI-powered segmentation (Claude)
* Bucketized feature storage
* Enhanced analytics dashboard

> **Current Status:** Phase 1 (MVP)  
> Neynar is used for eligibility only. No cast analysis. No AI.

---

## 2. Actors & Roles

There are **no explicit roles** stored in the system.

Roles are inferred by behavior:

* **Company** → creates and funds a survey
* **Participant** → fills a survey and earns rewards

No role state is persisted.

---

## 3. High-Level Architecture

```
Base App (Mini App UI)
  └── Next.js App Router
        ├── MiniKit (context + auth trigger)
        ├── OnchainKit (transaction trays)
        └── UI state only

Next.js API Routes (Server)
  ├── SIWF verification (server-side)
  ├── Neynar (RAM-only profile fetch)
  ├── Eligibility evaluation
  ├── Anonymization pipeline
  ├── AI segmentation (Claude)
  └── Payment orchestration (Base)
```

All sensitive logic lives **server-side**.

---

## 4. Base Mini App Compliance

This project strictly follows Base Mini App requirements:

* Minimal `OnchainKitProvider`
* Deferred authentication
* Progressive disclosure
* Server-side verification
* No custom wallet connect UX

The app is safe for Base review.

---

## 5. Navigation & Screens

### 5.1 Home Screen

Initial Mini App screen (no auth):

* **Create Survey**
* **Fill Survey & Earn**

---

### 5.2 Create Survey Flow (Company)

#### Step 1 — Eligibility Criteria

Company defines participant requirements:

* Minimum account age
* Follower bucket
* Engagement level

These are **constraints only**, not exposed to users.

---

#### Step 2 — AI Segment Definitions

Company provides semantic labels used by AI:

```
["active technical user", "casual user", "creator"]
```

These are **instructions**, not filters.

---

#### Step 3 — Survey Configuration

* 4–5 multiple-choice questions
* Target participant count
* Pool amount (ETH / USDC on Base)

---

#### Step 4 — Pool Funding

* Company pays upfront using **OnchainKit Transaction Tray**
* Funds are locked (escrow model)
* Survey becomes **ACTIVE** only after confirmation

---

## 6. Participant Flow (User)

### 6.1 MVP Flow (Phase 1) — With Eligibility Check

#### Step 1 — Browse Surveys

User sees:

* Pool size
* Question count
* Estimated time
* Eligibility hints (e.g., "Active users preferred")

---

#### Step 2 — Fill Survey

* No authentication
* No wallet interaction
* Answers collected locally (in browser state)

---

#### Step 3 — Submit (Deferred Auth)

Only on submit:

* SIWF / Quick Auth is triggered
* Clear explanation: "Verify eligibility for payment"
* User approves

Backend processes (RAM only):
1. Verify SIWF signature
2. Extract FID (temporary)
3. Fetch profile from Neynar (followers, age, activity)
4. Check eligibility against survey criteria
5. **DELETE FID and profile immediately**
6. If ineligible → reject, no data stored
7. If eligible → store anonymous response only
8. Execute payment (Base chain)

**FID is temporary (RAM only). Cast content is NOT fetched.**

---

### 6.2 Future Flow (Phase 2) — With AI Segmentation

#### Step 1 — Browse Surveys

Same as Phase 1

---

#### Step 2 — Fill Survey

Same as Phase 1 (no auth, local collection)

---

#### Step 3 — Submit (Deferred Auth)

Same auth trigger as Phase 1, but backend adds:

1. Verify signature
2. Extract FID (RAM only)
3. Fetch profile from Neynar (RAM only)
4. **Fetch casts from Neynar (RAM only)** ← Phase 2 only
5. Check eligibility
6. If eligible → **extract cast themes** ← Phase 2 only
7. **Bucketize all data** ← Phase 2 only
8. Delete FID, profile, and raw casts
9. **AI segmentation (Claude)** ← Phase 2 only
10. Store anonymous result with segment
11. Execute payment

**User never sees the AI processing.**

---

## 7. Backend Pipeline

### 7.1 MVP Pipeline (Phase 1) — With Eligibility Check

```
User submits survey + SIWF auth
       ↓
Verify SIWF signature (server-side)
       ↓
Extract FID (RAM only, temporary)
       ↓
Fetch profile from Neynar:
  - followerCount
  - registeredAt (account age)
  - castCount (activity level)
  ⚠️ NO cast content fetched
       ↓
Check eligibility against survey criteria
       ↓
DELETE FID + profile (critical!)
       ↓
If ineligible → reject, return error
       ↓
If eligible → Store anonymous response:
  - surveyId
  - answers (multiple choice)
  - timestamp
  ⚠️ NO identity stored
       ↓
Execute payment (Base chain)
```

**FID is temporary (RAM only). Profile data is deleted immediately.**
**No cast content. No AI. No bucketization.**

---

### 7.2 Future Pipeline (Phase 2) — AI Segmentation

> **Not implemented in Phase 1. Architecture is prepared for this flow.**

#### 7.2.1 Identity Verification (RAM only)

* Verify SIWF signature
* Extract FID
* No persistence

#### 7.2.2 Neynar Profile + Cast Fetch

* Server-side only
* Fetch profile (followers, age, etc.)
* **Fetch recent casts (e.g., last 10-20)** ← Phase 2 only
* Temporary in-memory usage

#### 7.2.3 Eligibility Evaluation

Profile + cast activity compared to requirements:

* Account age
* Follower count
* Cast frequency
* Content relevance (AI pre-check) ← Phase 2 only

If ineligible → data discarded immediately.

#### 7.2.4 Anonymization (Irreversible) — Phase 2 Only

Raw profile + cast data converted to buckets:

```
ageBucket: "6-12m"
followerBucket: "1k-10k"
activityLevel: "high"
contentThemes: ["technical", "social"] (from casts, not raw text)
```

Immediately after:

* Raw casts deleted
* FID deleted
* Only bucketed features remain

#### 7.2.5 AI Segmentation — Phase 2 Only

Claude receives **only**:

* Anonymized feature buckets
* Survey answers
* Segment definitions (from company)

Claude returns:

```json
{ 
  "segment": "technical_user",
  "confidence": 0.85,
  "reasoning": "High activity + technical survey responses"
}
```

**Important:** AI never sees FID, username, or raw cast text.

#### 7.2.6 Persistent Storage

**Phase 1 stores:**
* surveyId
* answers
* timestamp

**Phase 2 adds:**
* anonymizedFeatures (buckets only)
* segment (AI-generated)
* confidence

No identity exists in either phase.

---

## 8. Payments

* Pool is pre-funded by company
* Each eligible participant receives a share
* Payments executed on Base
* Payouts are not linkable to stored identity

---

## 9. Company Dashboard

Companies can see:

* Segment distributions
* Aggregated answer analytics
* Confidence scores

Companies **cannot**:

* See individuals
* Re-identify users
* Track participation across surveys

---

## 10. Security & Ethics Guarantees

* Identity minimization
* Purpose limitation
* No behavioral fingerprinting
* GDPR-aligned data handling

---

## 11. Deployment

* Platform: Vercel
* Runtime: Base App
* APIs: Neynar, Anthropic (Claude)

---

## 12. Phase Implementation Roadmap

### Phase 1: MVP (Current)

**Scope:**
- [ ] Survey creation UI (with eligibility criteria)
- [ ] Survey fill UI
- [ ] SIWF authentication (deferred, on submit)
- [ ] Neynar eligibility check (server-side, RAM only)
- [ ] FID extraction and deletion (temporary)
- [ ] Anonymous response storage
- [ ] Payment integration (Base chain)
- [ ] Company dashboard (raw anonymous results)

**In Phase 1:**
- ✅ FID collection (temporary, RAM only)
- ✅ Neynar integration (eligibility only)
- ✅ Profile data: followers, age, activity
- ✅ Eligibility check
- ✅ Immediate FID/profile deletion

**NOT in Phase 1:**
- ❌ Cast content fetching
- ❌ Cast analysis/themes
- ❌ Bucketization (advanced)
- ❌ AI segmentation

**Architecture:** Future-proof (Phase 2 ready)

---

### Phase 2: AI Segmentation (Future)

**Scope (additions to Phase 1):**
- [ ] Cast content fetching (RAM only)
- [ ] Cast theme extraction
- [ ] Bucketization engine (anonymization)
- [ ] Claude AI integration
- [ ] Segment storage
- [ ] Enhanced analytics dashboard

**Requirements:**
- Must follow `docs/app_rules.md` strictly
- All FID/cast data must be ephemeral (RAM only)
- Cast content deleted after theme extraction
- AI receives only anonymized features
- Zero re-identification risk

---

## 13. Final Enforcement Statement

Any feature that violates:

* APP.md
* docs/app_rules.md
* Base Mini App documentation

**MUST NOT be deployed.**

**Phase-Specific Enforcement:**
* Phase 1: FID/profile must be deleted immediately after eligibility check
* Phase 1: Cast content MUST NOT be fetched
* Phase 1: AI segmentation MUST NOT be implemented
* Phase 2: All Phase 1 rules apply PLUS cast deletion and anonymization

This document is authoritative.
