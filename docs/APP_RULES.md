# app_rules.md

## Survey Mini App — Non-Negotiable Application Rules

This document defines **hard, enforceable rules** for the Survey Mini App.
Any implementation that violates these rules **MUST NOT ship**.

These rules are fully aligned with:

* Base Mini App documentation
* MiniKit / OnchainKit requirements
* Neynar usage constraints
* Privacy-by-design principles

---

## 0. Phase-Specific Rules

This project has **two phases** with different rule strictness:

### Phase 1 (MVP) — Eligibility Check with Neynar

* FID collection (temporary, RAM only) → **identity rules apply**
* Neynar integration (eligibility only) → **strict API usage rules**
* No AI segmentation → no LLM input rules
* No cast content fetching → no cast analysis rules
* Anonymous response storage

### Phase 2 (Future) — AI Segmentation

* Everything from Phase 1
* Cast content fetching (temporary) → **cast deletion rules apply**
* AI segmentation → **LLM input constraints**
* Bucketization → **anonymization required**

**Current Implementation: Phase 1**

Rules marked with `[Phase 2 Only]` are **not enforced in Phase 1** but architecture must support them.

---

## 1. Identity & Privacy Rules (CRITICAL)

### 1.1 Phase 1 Rules (MVP) — Eligibility Check

#### 1.1.1 Identity Scope

* FID and profile data **MAY ONLY exist in RAM**
* Identity data **MUST NEVER** be:

  * Stored in a database
  * Logged to console
  * Sent to analytics tools
  * Returned to the frontend

#### 1.1.2 Identity Lifetime (Phase 1)

* Identity may be used **only for**:

  * Eligibility verification (followers, age, activity)
  * Duplicate participation prevention
  
* Identity **MUST be deleted immediately** after eligibility check
* No anonymization/bucketization in Phase 1 (just delete)

#### 1.1.3 Allowed Identity Data (Phase 1)

**Temporary (RAM only, deleted after check):**
* FID
* followerCount
* registeredAt (account age)
* castCount (activity level)

**FORBIDDEN (even temporarily):**
* Username
* Bio
* Cast content
* Profile image URL
* Any other profile data

**Violation = critical security failure.**

---

### 1.2 Phase 2 Rules — [Phase 2 Only]

#### 1.2.1 Additional Identity Data (Phase 2)

In addition to Phase 1 data, Phase 2 **MAY temporarily access**:

* Cast content (for theme extraction)
* Following/follower lists (for social graph analysis)

#### 1.2.2 Cast Content Handling

* Cast content **MUST be processed into themes only**
* Raw cast text **MUST be deleted immediately** after theme extraction
* Themes are non-identifying (e.g., "technical", "social")

#### 1.2.3 Anonymization Requirement

* All profile data **MUST be bucketized** before storage
* Bucketization **MUST be irreversible**
* Re-identification **MUST be impossible**

---

## 2. Neynar Usage Rules

### 2.1 General Rules (All Phases)

* Neynar API **MUST be called server-side only**
* Frontend **MUST NOT**:

  * Import Neynar SDK
  * Call Neynar endpoints
  * Receive raw Neynar responses

### 2.2 Phase 1 Rules — Eligibility Only

**Allowed Neynar Endpoints:**
* `getUserByFid()` — fetch profile for eligibility

**Allowed Data (RAM only, deleted immediately):**
* `followerCount` — for follower threshold check
* `registeredAt` — for account age check
* `castCount` — for activity level check (count only, no content)

**FORBIDDEN in Phase 1:**
* `getCastsByFid()` — cast content NOT allowed
* Storing any Neynar response
* Returning profile data to frontend
* Logging profile data

**Deletion Requirement:**
After eligibility check completes, ALL Neynar data MUST be deleted:

```typescript
// ✅ Correct Pattern (Phase 1)
const profile = await neynar.getUserByFid(fid)
const eligible = checkEligibility(profile, criteria)
profile = null  // DELETE immediately
fid = null      // DELETE immediately

// ❌ FORBIDDEN
await db.insert({ followerCount: profile.followerCount }) // Never persist!
```

### 2.3 Phase 2 Rules — [Phase 2 Only]

**Additional Allowed Endpoints:**
* `getCastsByFid()` — for cast theme extraction

**Additional Allowed Data (RAM only):**
* Cast content (for AI theme extraction)
* Following/follower lists

**Cast Content Handling:**
* Extract themes (e.g., "technical", "social")
* Delete raw cast text immediately
* Never store cast content

**Bucketization Required:**
* Raw values → buckets before any storage
* See Section 3 for bucket definitions

---

## 3. Anonymization Rules

### 3.1 Phase 1 — No Storage, Just Deletion

* Profile data is fetched for eligibility ONLY
* **No bucketization** in Phase 1
* **No storage** of profile data
* After eligibility check → **DELETE ALL**

**Phase 1 stores ONLY:**
* surveyId
* answers (multiple choice selections)
* timestamp

**NO identity-related data stored.**

### 3.2 Phase 2 Rules — [Phase 2 Only]

#### 3.2.1 Mandatory Bucketization

Raw values **MUST** be converted to buckets before storage:

* Account age → `0-3m`, `3-6m`, `6-12m`, `12-24m`, `24m+`
* Followers → `0-100`, `100-1k`, `1k-10k`, `10k+`
* Activity → `low`, `medium`, `high`
* Cast themes → `technical`, `social`, `creative` (derived, not raw text)

#### 3.2.2 Irreversibility

After anonymization:

* It must be **cryptographically and logically impossible**
  to reconstruct a user's identity
* Raw cast text must be deleted
* FID must be deleted
* All profile data must be deleted

If re-identification is possible, the system is invalid.

#### 3.2.3 Phase 2 Storage (Buckets Only)

**Allowed to store (Phase 2):**
* surveyId
* answers
* anonymizedFeatures (buckets only)
* segment (AI-generated)
* confidence score

**NEVER stored:**
* FID
* Raw follower count
* Raw cast content
* Username or profile data

---

## 4. AI (LLM) Rules — [Phase 2 Only]

> **Not applicable in MVP (Phase 1)** — No AI segmentation in MVP.

### 4.1 Phase 2 AI Input Constraints

AI models **MAY ONLY receive**:

* Anonymized feature buckets (not raw values)
* Survey answers
* Company-defined segment labels
* Derived cast themes (e.g., "technical content", NOT raw cast text)

AI models **MUST NEVER receive**:

* FID
* Wallet address
* Username
* Raw cast text
* Any unique identifier

### 4.2 Phase 2 AI Output Constraints

AI output **MUST**:

* Be non-identifying
* Be segment-level only
* Include confidence scores
* Include reasoning (for audit trail)

AI output **MUST NOT**:

* Reference individuals
* Generate identifiers
* Attempt fingerprinting
* Store raw cast analysis

### 4.3 Architecture Preparation (MVP)

While AI is not used in MVP:

* API routes must be designed to support Phase 2
* Separate AI logic into modular functions (not called in Phase 1)
* Use feature flags to enable/disable AI pipeline

---

## 5. Storage Rules

### 5.1 Allowed Persistent Storage

The following may be stored:

* Survey definitions
* Survey questions
* Anonymized responses
* AI segment labels
* Aggregate analytics

### 5.2 Forbidden Persistent Storage

The following **MUST NEVER** be stored:

* FID
* Wallet address
* IP address
* User agent
* Raw social data

---

## 6. Authentication Rules (Base Compliance)

### 6.1 Authentication Timing

* Authentication **MUST be deferred** until:

  * Survey submission
  * Payment actions

* No authentication on first app open

### 6.2 Authentication Method

* SIWF / Quick Auth is the **primary identity mechanism**
* Wallet auth **ONLY** for payments
* Context data (`useMiniKit`) is **UI hint only**

### 6.3 Verification

* All auth payloads **MUST be verified server-side**
* Replay protection and expiration **REQUIRED**

---

## 7. Frontend Rules

Frontend **MUST NOT**:

* Call Neynar
* Perform AI inference
* Store identity state
* Bypass backend verification

Frontend **MAY**:

* Display anonymized data
* Trigger auth flows
* Trigger payment trays

---

## 8. Company Access Rules

Companies:

* MAY view aggregated results
* MAY view segment-level analytics

Companies **MUST NOT**:

* See individual answers
* Track repeat users
* Correlate responses across surveys

---

## 9. Payment Rules

* Survey pool **MUST be funded upfront**
* Payments are executed on **Base chain only**
* Payouts **MUST NOT** reference stored identity

---

## 10. Compliance & Enforcement

### 10.1 Enforcement Policy

If **any rule** in this document is violated:

* Feature MUST NOT ship
* Deployment MUST be blocked
* Refactor is mandatory

### 10.2 Phase-Specific Enforcement

**Phase 1 (MVP):**
* FID used temporarily for eligibility (RAM only)
* Neynar used for eligibility data (server-side only)
* FID/profile MUST be deleted after eligibility check
* Cast content MUST NOT be fetched
* AI segmentation MUST NOT be implemented
* Rules marked `[Phase 2 Only]` are NOT enforced

**Phase 2 (Future):**
* ALL rules apply strictly
* Cast content handling rules apply
* Bucketization is mandatory
* AI input constraints are mandatory
* Zero tolerance for identity leakage

### 10.3 Review Standard

**Phase 1 Review:**
* Base Mini App review (basic compliance)
* UI/UX validation
* Payment integration

**Phase 2 Review:**
* Privacy audit (critical)
* Ethical data usage review
* AI output validation
* Re-identification testing

---

## 11. Canonical References

* `APP.md` — Product spec with phase roadmap
* `docs/llms-full.txt` — Base Mini App canonical guide
* Base Mini App Documentation — Official docs

---

## 12. Implementation Checklist

### Phase 1 (MVP) Checklist

- [ ] SIWF auth (deferred, on submit)
- [ ] Neynar SDK (server-side only, eligibility)
- [ ] FID extraction (RAM only)
- [ ] Profile fetch: followers, age, castCount (RAM only)
- [ ] Eligibility check implementation
- [ ] FID/profile deletion after check
- [ ] NO cast content fetching
- [ ] NO AI/LLM integration
- [ ] Anonymous response storage
- [ ] Base payment integration
- [ ] Survey create UI (with eligibility criteria)
- [ ] Survey fill UI
- [ ] Architecture supports Phase 2 (modular design)

### Phase 2 (Future) Checklist

- [ ] Cast content fetching (RAM only)
- [ ] Theme extraction from casts
- [ ] Raw cast deletion
- [ ] Bucketization engine
- [ ] AI segmentation (Claude)
- [ ] Bucket storage
- [ ] Privacy audit passed
- [ ] Re-identification testing passed

---

**End of Rules — No Exceptions**

**Current Phase: 1 (MVP) — Neynar eligibility enabled, AI/casts disabled.**
