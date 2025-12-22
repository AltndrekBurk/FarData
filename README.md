# OGevent - Anonymous Survey Mini App

**Base Mini App · OnchainKit · Privacy-First**

🌐 **Live Demo**: [fardata.vercel.app](https://fardata.vercel.app/)

An incentivized survey platform that runs inside Base App, enabling companies to gather anonymous user insights while respecting privacy.

---

## 🎯 What is OGevent?

OGevent allows companies to create surveys and incentivize participation with crypto rewards on Base chain.

**Key Features:**
- 🔒 **Privacy-First**: No identity stored, no tracking
- 💰 **Crypto Rewards**: Pay participants instantly on Base
- 📊 **Real-time Analytics**: Survey-level aggregation only
- 📱 **Base Mini App**: Runs natively in Base App

---

## 🚀 Current Status

**MVP Active** — Core survey functionality

Anonymous surveys with no identity requirements. Future phases will add optional eligibility checks and AI segmentation.

---

## 🏗️ Tech Stack

- **Frontend**: Next.js 15, React 19, Tailwind CSS
- **Mini App SDK**: `@coinbase/onchainkit`
- **Payments**: Base chain (ETH)
- **Backend**: Next.js API Routes
- **Database**: In-memory (MVP) → Vercel Postgres (production)

---

## 🚦 Quick Start

### Prerequisites

```bash
node >= 18
npm >= 9
```

### Installation

```bash
# Clone the repo
git clone https://github.com/yourusername/OGevent.git
cd OGevent

# Install dependencies
npm install

# Run development server
npm run dev
```

### Environment Variables

```bash
# Required
NEXT_PUBLIC_URL=http://localhost:3000
NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_key

# Future - Not used yet
# NEYNAR_API_KEY=
# ANTHROPIC_API_KEY=
```

---

## 🎭 How It Works

### For Companies

1. **Create Survey** → Add questions and set reward pool
2. **Fund Pool** → Send ETH to fund participant rewards
3. **Collect Responses** → View aggregated analytics

### For Participants

1. **Browse Surveys** → Find active surveys
2. **Complete Survey** → Answer questions anonymously
3. **Get Paid** → Connect wallet to receive reward

---

## 📦 Project Structure

```
OGevent/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/surveys/        # Survey API routes
│   │   ├── dashboard/          # Company dashboard
│   │   └── surveys/            # Participant views
│   ├── components/
│   │   ├── survey/             # Survey components
│   │   └── dashboard/          # Dashboard components
│   └── lib/
│       ├── config.ts           # Feature flags
│       ├── db/                  # Database operations
│       ├── payments/           # Payment logic
│       ├── identity/           # Future: Identity boundary
│       ├── neynar.ts           # Future: Neynar interface
│       └── ai/                  # Future: AI segmentation
├── docs/
│   ├── APP_RULES.md            # Enforcement rules
│   └── llms-full.txt           # Base Mini App guide
└── README.md                   # This file
```

---

## 🔐 Feature Flags

All features are controlled via `src/lib/config.ts`:

```typescript
// CURRENT - Active
SURVEYS: true
PAYMENTS: true
ANALYTICS: true

// FUTURE - Disabled
IDENTITY: false
NEYNAR_ELIGIBILITY: false
NEYNAR_CASTS: false
AI_SEGMENTATION: false
```

---

## 🛠️ Development

### Scripts

```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run linter
```

---

## 🚢 Deployment

### Vercel (Recommended)

```bash
vercel --prod
```

---

## 🔒 Privacy Guarantees

- ✅ No identity stored
- ✅ No FID collection
- ✅ No user tracking
- ✅ No per-user analytics
- ✅ Anonymous responses only
- ✅ Wallet address used only for payout

---

## 📋 Compliance

This project follows:
- ✅ Base Mini App standards
- ✅ Privacy-by-design principles
- ✅ No identity collection in MVP

---

## 🔗 Links

- **Live App**: https://fardata.vercel.app/
- **Base Mini Apps**: https://docs.base.org/mini-apps/
- **OnchainKit**: https://onchainkit.xyz/

---

**Built with privacy-first principles on Base.**
