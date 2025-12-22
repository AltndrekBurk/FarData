# PHASES.md

## Quick Reference: What's in Each Phase

---

## 🚀 Phase 1: MVP (CURRENT)

### ✅ What's IN

| Feature | Status |
|---------|--------|
| Survey creation (with eligibility criteria) | ✅ Implement |
| Survey filling | ✅ Implement |
| SIWF authentication (deferred, on submit) | ✅ Implement |
| FID collection (temporary, RAM only) | ✅ Implement |
| Neynar eligibility check (server-side) | ✅ Implement |
| Eligibility: followers, age, activity | ✅ Implement |
| FID/profile deletion after check | ✅ Critical |
| Anonymous responses | ✅ Implement |
| Base chain payments | ✅ Implement |
| Company dashboard (basic) | ✅ Implement |

### ❌ What's OUT

| Feature | Status |
|---------|--------|
| Cast content fetching | ❌ Not in Phase 1 |
| Cast analysis/themes | ❌ Not in Phase 1 |
| Bucketization (advanced) | ❌ Not in Phase 1 |
| AI segmentation | ❌ Not in Phase 1 |

### 🔒 Privacy Rules (Phase 1)

- FID exists only in RAM (never stored)
- Profile data: followers, age, activity (RAM only)
- Eligibility check → immediate deletion
- No cast content accessed
- Anonymous response storage only

### 🏗️ Architecture Requirements

- Modular code (easy to add Phase 2)
- Feature flags ready
- API routes designed for future expansion
- Database schema supports Phase 2 additions

---

## 🔮 Phase 2: AI Segmentation (FUTURE)

### ✅ What's ADDED (on top of Phase 1)

| Feature | Description |
|---------|-------------|
| Cast Content Fetching | Fetch recent casts (RAM only) |
| Cast Theme Extraction | Extract themes (NOT raw text) |
| Bucketization | Convert all data to anonymous buckets |
| AI Segmentation | Claude categorizes users based on buckets |
| Segment Storage | Store AI-generated segments |
| Enhanced Dashboard | Segment-based analytics |

### 🛡️ Additional Privacy Rules (Phase 2)

- Cast content fetched → themes extracted → raw text deleted
- Bucketization before storage (irreversible)
- AI receives buckets only (no raw data)
- Re-identification must be impossible

---

## 📊 Comparison

| Capability | Phase 1 | Phase 2 |
|------------|---------|---------|
| **FID Collection** | ✅ Temporary (RAM) | ✅ Temporary (RAM) |
| **Authentication** | ✅ SIWF (deferred) | ✅ SIWF (deferred) |
| **Neynar Profile** | ✅ Eligibility only | ✅ Eligibility + analysis |
| **Cast Content** | ❌ Not accessed | ✅ Fetched → themes → deleted |
| **Bucketization** | ❌ No (just delete) | ✅ Yes (anonymize + store) |
| **AI Segmentation** | ❌ No | ✅ Yes (anonymous input) |
| **Privacy Risk** | ⚠️ Managed (strict rules) | ⚠️ Managed (stricter rules) |
| **Company Insights** | 📊 Basic analytics | 📊 AI-powered segments |

---

## 🎯 Decision Tree

```
Start Survey Submission
       ↓
SIWF Auth triggered
       ↓
Verify signature
       ↓
Extract FID (RAM only)
       ↓
Fetch profile from Neynar:
  - followerCount
  - registeredAt
  - castCount
       ↓
Check eligibility
       ↓
DELETE FID + profile (critical!)
       ↓
    ┌─────┴─────┐
 Ineligible    Eligible
    ↓            ↓
 Reject       Is Phase 2?
    ↓            ↓
  END       ┌────┴────┐
            NO        YES
            ↓          ↓
        Phase 1     Phase 2
            ↓          ↓
        Store       Fetch casts
        anon        (RAM only)
        response        ↓
            ↓       Extract themes
        Pay user        ↓
                    DELETE casts
                        ↓
                    Bucketize
                        ↓
                    AI segment
                        ↓
                    Store anon
                        ↓
                    Pay user
```

---

## 🚦 Feature Flags

Use these environment variables to control phases:

```bash
# Phase 1 (MVP) Configuration
FEATURE_CAST_ANALYSIS=false
FEATURE_AI_SEGMENTATION=false

# Required for Phase 1
NEYNAR_API_KEY=your_key  # Required for eligibility

# Phase 2 (Future) Configuration
FEATURE_CAST_ANALYSIS=true
FEATURE_AI_SEGMENTATION=true

# Required for Phase 2
ANTHROPIC_API_KEY=your_key
```

---

## 📝 Implementation Order

### Phase 1 Tasks (Current Sprint)

1. [ ] Setup Base Mini App kit (MiniKit + OnchainKit)
2. [ ] Implement survey create UI (with eligibility criteria)
3. [ ] Implement survey fill UI
4. [ ] Setup database (anonymous schema)
5. [ ] SIWF authentication (deferred, on submit)
6. [ ] Neynar integration (server-side, eligibility only)
7. [ ] Eligibility check pipeline
8. [ ] FID/profile deletion after check
9. [ ] API: POST /survey/create
10. [ ] API: POST /survey/submit
11. [ ] Integrate OnchainKit payments
12. [ ] Company dashboard (basic)
13. [ ] Deploy to Vercel
14. [ ] Submit to Base App

**Timeline: 3-4 weeks**

---

### Phase 2 Tasks (Future)

1. [ ] Cast content fetching (RAM only)
2. [ ] Cast theme extraction
3. [ ] Raw cast deletion
4. [ ] Bucketization engine
5. [ ] Claude AI integration
6. [ ] Segment storage
7. [ ] Privacy audit
8. [ ] Re-identification testing
9. [ ] Enhanced analytics dashboard
10. [ ] Privacy policy updates

**Timeline: 2-3 weeks (after Phase 1)**

---

## 🔒 Privacy Matrix

| Data Type | Phase 1 (RAM) | Phase 1 (DB) | Phase 2 (RAM) | Phase 2 (DB) |
|-----------|---------------|--------------|---------------|--------------|
| Survey answers | ✅ Collect | ✅ Store | ✅ Collect | ✅ Store |
| FID | ✅ Temp | ❌ Never | ✅ Temp | ❌ Never |
| followerCount | ✅ Temp | ❌ Never | ✅ Temp | ❌ Never |
| registeredAt | ✅ Temp | ❌ Never | ✅ Temp | ❌ Never |
| castCount | ✅ Temp | ❌ Never | ✅ Temp | ❌ Never |
| Username | ❌ No | ❌ Never | ❌ No | ❌ Never |
| Raw casts | ❌ No | ❌ Never | ✅ Temp | ❌ Never |
| Cast themes | ❌ No | ❌ No | ✅ Extract | ✅ Bucket |
| Age bucket | ❌ No | ❌ No | ✅ Compute | ✅ Store |
| Follower bucket | ❌ No | ❌ No | ✅ Compute | ✅ Store |
| AI segment | ❌ No | ❌ No | ✅ Generate | ✅ Store |

---

## 🎓 Key Principles

### Phase 1
> "Identity is temporary. Eligibility is checked, then deleted. Nothing is stored."

### Phase 2
> "Identity is ephemeral. Anonymization is irreversible. AI sees buckets, not people."

---

## 📚 Related Documents

- **APP.md** — Full product specification
- **ARCHITECTURE.md** — Technical architecture for both phases
- **docs/APP_RULES.md** — Enforcement rules (phase-specific)
- **docs/llms-full.txt** — Base Mini App guide

---

**Current Status:** Phase 1 (MVP) in development  
**Phase 1 includes:** SIWF + Neynar eligibility  
**Phase 2 Start:** TBD (after Phase 1 launch + validation)

