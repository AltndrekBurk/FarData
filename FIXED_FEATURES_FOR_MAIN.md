# 🔧 TEST MODE Düzeltmeleri → Main Branch için

Bu dosya, `odeme-test` branch'inde yapılan düzeltmeleri listeler.
**Main branch'e merge edildiğinde `TEST_MODE = false` yapılmalıdır!**

---

## 📋 Düzeltilen Hatalar

### 1. ❌ SIWF (Sign In With Farcaster) Takılma Sorunu

**Problem:**
- Anketi doldurup submit edince sistem SIWF doğrulamasında takılıyordu
- Frontend `siwfAddress` ve `siwfFid` alanlarını göndermiyordu
- Backend bu alanları zorunlu tutuyordu

**Çözüm:**
- `src/app/api/surveys/[id]/submit/route.ts`:
  - SIWF alanları artık `optional` (TEST_MODE'da)
  - TEST_MODE'da mock FID (12345) kullanılıyor
  - SIWF doğrulaması tamamen bypass ediliyor

- `src/app/surveys/[id]/page.tsx`:
  - TEST_MODE flag'i eklendi
  - Wallet bağlantısından sonra SIWF adımı atlanıyor
  - Doğrudan submit yapılıyor

**Main Branch İçin:**
```typescript
// src/app/surveys/[id]/page.tsx
const TEST_MODE = false; // ⚠️ PRODUCTION

// src/lib/config.ts  
TEST_MODE: false, // ⚠️ PRODUCTION
```

---

### 2. ❌ Neynar API Key Eksikliği

**Problem:**
- Neynar API key olmadığı için eligibility kontrolü başarısız oluyordu
- `checkEligibility` fonksiyonu hata veriyordu

**Çözüm (Zaten Mevcut):**
- `src/lib/neynar/eligibility.ts`:
  - `isTestMode()` kontrolü zaten var
  - TEST_MODE'da mock profile data kullanılıyor:
    - `followerCount: 150`
    - `accountAge: 90 days`
    - `castCount: 50`

**Main Branch İçin:**
```bash
# .env.local veya Vercel Environment Variables
NEYNAR_API_KEY=your_real_api_key_here
```

---

### 3. ❌ Survey Otomatik Aktifleşmeme

**Problem:**
- Survey oluşturulunca DRAFT modunda kalıyordu
- Browse Surveys'da görünmüyordu
- Manuel olarak "Ready to Fund" ve ödeme yapılması gerekiyordu

**Çözüm:**
- `src/lib/db/surveys.ts`:
  - TEST_MODE'da survey otomatik ACTIVE oluyor
  - Mock `paymentTxHash` atanıyor

- `src/app/dashboard/[id]/page.tsx`:
  - "🧪 Auto-Activate (Test Mode)" butonu eklendi

**Main Branch İçin:**
- Normal akış: DRAFT → Ready to Fund → PENDING_PAYMENT → Fund → ACTIVE

---

### 4. ❌ Payment Execution

**Problem:**
- Gerçek ödeme yapılamıyordu

**Çözüm:**
- TEST_MODE'da mock tx hash üretiliyor
- `test-tx-{timestamp}-{random}` formatında

**Main Branch İçin:**
```typescript
// src/app/api/surveys/[id]/submit/route.ts
// TODO: OnchainKit Transaction Tray entegrasyonu gerekli
const txHash = await executePayment(payoutAddress, payoutAmount, survey.poolToken);
```

---

## 🔄 Main Branch Merge Checklist

1. [ ] `src/lib/config.ts` → `TEST_MODE: false`
2. [ ] `src/app/surveys/[id]/page.tsx` → `const TEST_MODE = false`
3. [ ] `src/app/dashboard/[id]/page.tsx` → `const TEST_MODE = false`
4. [ ] Vercel'de `NEYNAR_API_KEY` environment variable ekle
5. [ ] Vercel'de `NEXT_PUBLIC_TEST_MODE` kaldır veya `false` yap
6. [ ] OnchainKit payment entegrasyonunu tamamla

---

## 📁 Değiştirilen Dosyalar

| Dosya | Değişiklik |
|-------|------------|
| `src/app/api/surveys/[id]/submit/route.ts` | SIWF bypass, mock FID |
| `src/app/surveys/[id]/page.tsx` | TEST_MODE flag, SIWF skip |
| `src/lib/neynar/eligibility.ts` | Mock profile data (zaten vardı) |
| `src/lib/db/surveys.ts` | Auto-activate surveys (zaten vardı) |
| `src/app/dashboard/[id]/page.tsx` | Auto-activate button (zaten vardı) |
| `src/lib/config.ts` | TEST_MODE flag (zaten vardı) |

---

## 🧪 Test Edilen Akış

1. ✅ Create Survey → Otomatik ACTIVE
2. ✅ Browse Surveys → Survey görünür
3. ✅ Fill Survey → Sorular cevaplanır
4. ✅ Connect Wallet → Coinbase Wallet bağlanır
5. ✅ Submit → SIWF atlanır, mock FID kullanılır
6. ✅ Eligibility → Mock data ile kontrol edilir
7. ✅ Payment → Mock tx hash üretilir
8. ✅ Dashboard → Analytics görünür

---

**Son Güncelleme:** 24 Aralık 2024
**Branch:** `odeme-test`

