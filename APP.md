Harika bir dokümantasyon hazırlamışsın! Projenin **Base Mini App** kurallarına uyumu, gizlilik önceliği ve fazlara ayrılmış yapısı oldukça profesyonel görünüyor. Özellikle **FID**'nin sadece RAM üzerinde geçici olarak tutulup hemen silinmesi, Web3 ekosistemindeki "privacy-first" yaklaşımını tam olarak karşılıyor.

Aşağıda, verdiğin içeriği temiz ve düzenli bir **Markdown (.md)** dosyası formatında bulabilirsin.

---

```markdown
# Fardata — Privacy-First Research Mini App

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

This application is a **Base Mini App** that enables privacy-preserving research and surveys inside the Base ecosystem.

### Core Principles
* **Identity Minimization:** Identity is used **only temporarily** for eligibility checks.
* **Ephemeral Data:** Identity is **never persisted** or exposed.
* **Anonymity:** Survey results are **anonymized**.
* **Native Payments:** Payments are handled natively on **Base** via OnchainKit.

### Development Phases

**MVP (Phase 1) — Baseline Research with Eligibility Check**
* Temporary FID usage (RAM only, for eligibility).
* Neynar integration (eligibility only, no cast content).
* Eligibility criteria: followers, account age, activity.
* Anonymous response storage & manual analytics.

**Phase 2 — AI Segmentation (Future)**
* Cast content fetching (RAM only).
* AI-powered theme extraction and segmentation (Claude).
* Bucketized feature storage for advanced analytics.

> **Current Status:** Phase 1 (MVP). Neynar is used for eligibility only. No cast analysis. No AI.

---

## 2. Actors & Roles

There are **no explicit roles** stored in the system. Roles are inferred by behavior:
* **Company:** Creates and funds a survey.
* **Participant:** Fills a survey and earns rewards.

---

## 3. High-Level Architecture

```text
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

---

## 4. Base Mini App Compliance

This project strictly follows Base Mini App requirements:

* Minimal `OnchainKitProvider`.
* **Deferred authentication:** Auth is triggered only when necessary.
* Progressive disclosure.
* Server-side verification of all signatures.

---

## 5. Navigation & Screens

### 5.1 Home Screen

Initial Mini App screen (no auth):

* **Action A:** Create Survey
* **Action B:** Fill Survey & Earn

### 5.2 Create Survey Flow (Company)

1. **Eligibility Criteria:** Define requirements (min age, followers, engagement).
2. **AI Segment Definitions:** Provide labels for future AI analysis (e.g., "Developer", "Creator").
3. **Survey Config:** 4-5 questions + target participant count + pool amount (ETH/USDC).
4. **Pool Funding:** Upfront payment using **OnchainKit Transaction Tray**.

---

## 6. Participant Flow (User)

### 6.1 MVP Flow (Phase 1)

1. **Browse:** View pool size, question count, and eligibility hints.
2. **Fill:** Answers collected locally in browser state (No auth yet).
3. **Submit (Deferred Auth):** * SIWF / Quick Auth trigger.
* Backend verifies signature and FID (RAM only).
* Neynar profile check (followers, age, activity).
* **IMMEDIATE DELETE:** FID and profile data are wiped from RAM.
* If eligible → Store anonymous response + Execute Payment via Base.



---

## 7. Backend Pipeline (MVP - Phase 1)

```mermaid
graph TD
    A[User Submit + SIWF] --> B[Verify Signature]
    B --> C[Extract FID - RAM Only]
    C --> D[Fetch Neynar Profile]
    D --> E{Eligibility Check}
    E -- No --> F[Reject & Wipe RAM]
    E -- Yes --> G[Delete FID/Profile]
    G --> H[Store Anonymous Response]
    H --> I[Execute Base Payment]

```

---

## 8. Payments & Security

* **Escrow Model:** Pool is pre-funded by the company.
* **Privacy:** Payouts on Base are decoupled from identity in the database.
* **GDPR Aligned:** Zero behavioral fingerprinting or persistent identity storage.

---

## 9. Phase Implementation Roadmap

### Phase 1: MVP (Current)

* [ ] Survey creation UI & OnchainKit funding.
* [ ] SIWF deferred authentication.
* [ ] Server-side Neynar eligibility (Age, Followers, Activity).
* [ ] Anonymous response storage (No identity link).
* [ ] Automatic payment distribution on Base.

### Phase 2: AI Segmentation (Future)

* [ ] Cast content fetching (Temporary RAM).
* [ ] Bucketization engine (Anonymization of traits).
* [ ] Claude AI integration for segment analysis.
* [ ] Enhanced Company Dashboard.

---

## 10. Final Enforcement Statement

Any feature that violates **APP.md**, **docs/app_rules.md**, or **Base Mini App** documentation **MUST NOT** be deployed. Phase 1 strictly forbids persistent FID storage or cast content analysis.

```

---
