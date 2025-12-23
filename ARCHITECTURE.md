Süper soru 👍
Şimdi bunu **temiz, canonical ve eskisiyle uyumlu** şekilde yapıyorum.

Aşağıda vereceğim şey:

* ✅ **Fardata vizyonuna tam uyumlu**
* ✅ **Eski survey mimarisini bozmuyor**
* ✅ **Phase 1 / Phase 2 / Phase 3 net ayrılmış**
* ✅ **Base Mini App reviewer + hackathon-safe**
* ✅ **app_rules.md + PHASES.md ile birebir uyumlu**

Bunu istersen **`ARCHITECTURE.md`** olarak koyabilirsin
ya da APP.md içindeki “Architecture” bölümünü bununla değiştirebilirsin.

---

# ARCHITECTURE.md

## Fardata — System Architecture

**Privacy-first research infrastructure for Farcaster, built as a Base Mini App on Base.**

This document defines the **technical and logical architecture** of Fardata, aligned with:

* `APP.md`
* `docs/app_rules.md`
* `PHASES.md`
* `docs/llms-full.txt`

---

## 1. Architectural Principles (Non-Negotiable)

1. **Server-side authority**

   * All sensitive logic runs on the server
   * Frontend is UI + trigger only

2. **Ephemeral identity**

   * FID exists only in RAM
   * Identity is deleted immediately after use

3. **Phase-gated capabilities**

   * Features activate strictly by phase
   * Future logic must not affect current behavior

4. **Privacy-by-design**

   * No raw social data persisted
   * No re-identification possible

---

## 2. High-Level System Overview

```
┌───────────────────────────────┐
│ Base App (Fardata Mini App UI) │
│  ├─ MiniKit Context            │
│  ├─ UI State (local only)      │
│  └─ OnchainKit Triggers        │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│ Next.js API Layer (Server)     │
│                               │
│  ├─ Auth Verification (SIWF)  │
│  ├─ Eligibility Engine        │
│  ├─ Feature Flag Router       │
│  ├─ Payment Orchestrator      │
│  └─ Storage Controller        │
│                               │
└───────────────┬───────────────┘
                │
                ▼
┌───────────────────────────────┐
│ Persistent Storage            │
│                               │
│  ├─ Research Tasks (Surveys)  │
│  ├─ Anonymous Responses       │
│  ├─ Aggregates / Analytics    │
│                               │
│  ❌ No identity data           │
│  ❌ No raw social data         │
└───────────────────────────────┘
```

---

## 3. Frontend Architecture (Mini App)

### Responsibilities

Frontend is intentionally **stateless and non-authoritative**.

**Allowed:**

* Render screens and flows
* Collect survey answers locally
* Trigger SIWF auth
* Trigger OnchainKit transactions
* Display aggregate analytics

**Forbidden:**

* Identity storage
* Neynar calls
* Eligibility logic
* AI logic

### Key Components

```
/app
 ├─ home (entry, no auth)
 ├─ create-task (researcher flow)
 ├─ task-list (available surveys)
 ├─ task-fill (answer UI)
 ├─ earnings
 └─ dashboard (aggregate only)
```

---

## 4. Backend Architecture (Core Logic)

### 4.1 API Layer (Next.js Routes)

```
/api
 ├─ /tasks
 │   ├─ create
 │   ├─ list
 │   ├─ submit
 │   └─ close
 │
 ├─ /eligibility
 │   └─ check
 │
 ├─ /payments
 │   ├─ fund
 │   └─ payout
 │
 └─ /analytics
     └─ aggregate
```

---

### 4.2 Eligibility Engine (Phase 1 Active)

**Purpose:**
Verify participant eligibility using **temporary Farcaster signals**.

**Flow:**

1. Verify SIWF signature
2. Extract FID (RAM only)
3. Fetch profile via Neynar (allowed fields only)
4. Compare against task criteria
5. DELETE FID + profile
6. Return boolean eligibility result

**Inputs (RAM only):**

* FID
* followerCount
* registeredAt
* castCount

**Outputs:**

* `eligible: boolean`

---

## 5. Feature Flag Router (Critical Layer)

All advanced logic passes through a **feature flag boundary**.

```
if (FEATURE_CONFIDENCE_SCORE) {
  // Phase 2 logic
}

if (FEATURE_AI_SEGMENTATION) {
  // Phase 3 logic
}
```

**Guarantee:**
Disabled features are **physically unreachable** at runtime.

---

## 6. Storage Architecture

### 6.1 Phase 1 Storage (CURRENT)

**Allowed persistent data:**

* taskId / surveyId
* question definitions
* anonymous answers
* timestamps
* payout transaction hash

**Explicitly forbidden:**

* FID
* wallet → response mapping
* raw social metrics

---

### 6.2 Phase 2+ Storage (FUTURE)

**Additional allowed fields (bucketized only):**

* ageBucket
* followerBucket
* activityBucket
* confidenceScore
* aiSegment

**No raw values ever stored.**

---

## 7. Payment Architecture (Base Chain)

### Responsibilities

* Lock reward pool upfront
* Enforce max participant count
* Distribute rewards automatically

### Flow

```
Researcher funds pool
        ↓
Task becomes ACTIVE
        ↓
Eligible participant submits
        ↓
Backend validates + deletes identity
        ↓
Onchain payout executed
```

**Key rule:**
Payments are **not linkable** to stored responses.

---

## 8. Phase-Based Capability Mapping

| Layer            | Phase 1     | Phase 2 | Phase 3         |
| ---------------- | ----------- | ------- | --------------- |
| SIWF Auth        | ✅           | ✅       | ✅               |
| Neynar           | Eligibility | Signals | Signals + casts |
| Identity Storage | ❌           | ❌       | ❌               |
| Bucketization    | ❌           | ✅       | ✅               |
| Confidence Score | ❌           | ✅       | ✅               |
| AI Segmentation  | ❌           | ❌       | ✅               |

---

## 9. Future Modules (Declared, Not Active)

### Identity Boundary

```
/lib/identity (interface only)
```

### Neynar Adapter

```
/lib/neynar (interface only)
```

### AI Engine

```
/lib/ai (interface only)
```

These modules **MUST NOT be invoked** until their feature flags are enabled.

---

## 10. Security Guarantees

* No identity persistence
* No cross-task correlation
* No fingerprinting
* Phase-locked execution paths

---

## 11. Architecture Invariants (Must Always Hold)

* Identity enters → eligibility check → deletion
* Storage never receives identity
* AI never sees raw data
* Frontend never trusts itself

---

## 12. Summary

This architecture ensures:

* ✅ Fardata is **research-grade**
* ✅ Base Mini App compliant
* ✅ Hackathon-ready
* ✅ Scientifically defensible
* ✅ Future-proof for AI research

