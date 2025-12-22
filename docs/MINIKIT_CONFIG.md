# MiniKit Configuration

Bu dosya projenin Base Mini App / MiniKit yapılandırmasını belgelemektedir.

## Manifest Lokasyonu

**Production:** `public/.well-known/farcaster.json`

**URL:** https://fardata.vercel.app/.well-known/farcaster.json

---

## accountAssociation

Domain doğrulaması için Farcaster imzası.

```json
{
  "header": "eyJmaWQiOi0xLCJ0eXBlIjoiYXV0aCIsImtleSI6IjB4QUViREM1ZTFlMzg1NzI0RGFmOWJjMGVFQWNmNTcxMzA5Y2ZmOTFkRSJ9",
  "payload": "eyJkb21haW4iOiJmYXJkYXRhLnZlcmNlbC5hcHAifQ",
  "signature": "..."
}
```

**Header (decoded):**
```json
{"fid":-1,"type":"auth","key":"0xAEbDC5e1e385724Daf9bc0eEAcf571309cff91dE"}
```

**Payload (decoded):**
```json
{"domain":"fardata.vercel.app"}
```

---

## Frame Configuration

| Alan | Değer |
|------|-------|
| version | 1 |
| name | OGevent Survey |
| homeUrl | https://fardata.vercel.app |
| iconUrl | https://fardata.vercel.app/icon.png |
| splashImageUrl | https://fardata.vercel.app/splash.png |
| splashBackgroundColor | #0052FF |
| webhookUrl | https://fardata.vercel.app/api/webhook |
| primaryCategory | social |
| tags | survey, rewards, base, privacy |

---

## Layout Metadata

`src/app/layout.tsx` dosyasında:

```tsx
export const metadata: Metadata = {
  title: APP_NAME,
  description: APP_DESCRIPTION,
  other: {
    'base:app_id': '69493cdfd77c069a945be57f',
  },
};
```

---

## Provider Setup

`src/app/providers.tsx` dosyasında:

```tsx
<OnchainKitProvider
  apiKey={process.env.NEXT_PUBLIC_ONCHAINKIT_API_KEY}
  chain={base}
>
  {children}
</OnchainKitProvider>
```

---

## Endpoints

| Endpoint | Açıklama |
|----------|----------|
| `/` | Ana sayfa |
| `/surveys` | Survey listesi |
| `/surveys/[id]` | Survey detay |
| `/dashboard` | Company dashboard |
| `/api/webhook` | Frame webhook |
| `/.well-known/farcaster.json` | Manifest |

---

## Assets

| Dosya | Boyut | Kullanım |
|-------|-------|----------|
| `/icon.png` | 512x512 | App icon |
| `/splash.png` | 1200x630 | Splash screen |

---

## Environment Variables

```bash
# Required
NEXT_PUBLIC_URL=https://fardata.vercel.app
NEXT_PUBLIC_ONCHAINKIT_API_KEY=your_key

# Future
# NEYNAR_API_KEY=
# ANTHROPIC_API_KEY=
```

---

## Referanslar

- [Base Mini Apps Docs](https://docs.base.org/mini-apps/)
- [OnchainKit](https://onchainkit.xyz/)
- [Farcaster Frames](https://docs.farcaster.xyz/reference/frames/)

