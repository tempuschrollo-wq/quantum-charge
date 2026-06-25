# Supabase Cloud Save — Quantum Charge

Panduan lengkap untuk mengganti localStorage dengan cloud save menggunakan **Supabase Auth (Sign in with Web3 / Solana)** dan tabel `player_progress` dengan Row Level Security (RLS).

---

## 1. Setup Supabase Project

### 1.1 Buat project

1. Buka [https://supabase.com/dashboard](https://supabase.com/dashboard)
2. Klik **New Project**
3. Isi nama (`quantum-charge`), password database, dan region terdekat
4. Tunggu hingga project siap (~2 menit)

### 1.2 Ambil API credentials

1. Buka **Project Settings → API**
2. Salin:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon public** key → `VITE_SUPABASE_ANON_KEY`

> Jangan pernah commit **service_role** key ke frontend.

### 1.3 Enable Web3 Auth (Solana)

1. Buka **Authentication → Providers**
2. Scroll ke **Web3 Wallet** (di bagian Additional Providers)
3. **Enable** Web3 provider
4. Pastikan **Solana** aktif
5. Klik **Save**

Atau via `supabase/config.toml` (jika pakai CLI):

```toml
[auth.web3.solana]
enabled = true
```

### 1.4 Konfigurasi Redirect URLs

Supabase memvalidasi domain dari pesan sign-in. Tambahkan URL dev & production:

1. Buka **Authentication → URL Configuration**
2. Tambahkan ke **Redirect URLs**:
   - `http://localhost:5173/**`
   - `https://your-domain.vercel.app/**` (setelah deploy)

### 1.5 Environment variables

Salin `.env.example` ke `.env` dan isi:

```env
VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## 2. SQL Migration — Tabel + RLS

Jalankan migration di **SQL Editor** Supabase Dashboard, atau:

```bash
# Jika memakai Supabase CLI
supabase link --project-ref <your-project-ref>
supabase db push
```

File migration: [`supabase/migrations/20250625000000_player_progress.sql`](../supabase/migrations/20250625000000_player_progress.sql)

### Skema tabel

| Kolom | Tipe | Deskripsi |
|---|---|---|
| `wallet_address` | `text` | Alamat Solana wallet (unique) |
| `energy` | `integer` | Shield / energy (0–100) |
| `quantum_tokens_earned` | `integer` | Total credits yang diperoleh |
| `upgrades` | `jsonb` | Data tambahan (battle logs, archetype, dll.) |
| `last_updated` | `timestamptz` | Timestamp update terakhir |

Kolom tambahan internal:
- `id` (uuid, PK)
- `user_id` (uuid, FK ke `auth.users`)

### Isi `upgrades` (jsonb)

```json
{
  "battle_logs": [],
  "archetype": "Titan",
  "killed": 12,
  "charge": 340,
  "nft_address": "..."
}
```

### RLS Policies

| Policy | Operasi | Aturan |
|---|---|---|
| `player_progress_select_own` | SELECT | `user_id = auth.uid()` + wallet cocok |
| `player_progress_insert_own` | INSERT | Hanya row milik sendiri |
| `player_progress_update_own` | UPDATE | Hanya row milik sendiri |
| `player_progress_delete_own` | DELETE | Opsional — hapus cloud save |

Fungsi `current_wallet_address()` membaca wallet dari `auth.identities` (provider Web3) sehingga user tidak bisa menulis data wallet orang lain.

### Verifikasi migration

```sql
-- Cek tabel
select * from public.player_progress limit 5;

-- Cek RLS aktif
select relname, relrowsecurity
from pg_class
where relname = 'player_progress';
```

---

## 3. Integrasi Frontend (React + wallet-adapter)

### 3.1 Install dependency

```bash
pnpm add @supabase/supabase-js
# atau
npm install @supabase/supabase-js
```

### 3.2 Struktur file baru

```
src/
├── lib/
│   ├── supabase.ts                 # Supabase client
│   └── playerProgressMapper.ts     # Map game state ↔ DB row
├── types/
│   └── playerProgress.ts           # TypeScript types
├── providers/
│   └── SupabaseAuthProvider.tsx    # Auth + progress context
└── hooks/
    └── usePlayerProgress.ts        # Hook untuk komponen game
```

### 3.3 Provider hierarchy

`SupabaseAuthProvider` harus berada **di dalam** `SolanaWalletProvider`:

```tsx
// src/App.tsx
<SolanaWalletProvider>
  <SupabaseAuthProvider>
    <BrowserRouter>...</BrowserRouter>
  </SupabaseAuthProvider>
</SolanaWalletProvider>
```

### 3.4 Alur auth otomatis

```
User connect wallet (Phantom/Solflare)
        ↓
SupabaseAuthProvider detect wallet.connected
        ↓
supabase.auth.signInWithWeb3({ chain: 'solana', wallet, statement })
        ↓
User approve signature di wallet popup
        ↓
Session JWT dibuat → fetch player_progress dari cloud
        ↓
Game load battle logs & sync state dari Supabase
```

### 3.5 Simpan progress ke cloud

Setelah combat, beli item, atau buat operative baru:

```tsx
const { saveProgress } = usePlayerProgress();

await saveProgress(playerData, battleLogs, nftAddress);
```

---

## 4. Hook & Context API

### `useSupabaseAuth()` / `usePlayerProgress()`

```tsx
const {
  session,              // Supabase session (null jika belum login)
  isAuthLoading,        // Loading initial session
  isAuthenticated,      // true setelah signInWithWeb3 sukses
  isSigningIn,          // Sedang menunggu signature wallet
  progress,             // Row player_progress dari DB
  isProgressLoading,    // Sedang fetch progress
  isSavingProgress,     // Sedang upsert ke cloud
  walletAddress,        // Alamat wallet terhubung
  battleLogs,           // (usePlayerProgress) logs dari upgrades jsonb
  refreshProgress,      // () => fetch ulang dari Supabase
  saveProgress,         // (playerData, logs, nft?) => upsert cloud
  signInWithWallet,     // Manual re-sign (jarang dipakai)
  signOut,              // Logout Supabase
} = usePlayerProgress();
```

### Contoh di komponen game

```tsx
const { isAuthenticated, isSigningIn, battleLogs, saveProgress, refreshProgress } =
  usePlayerProgress();

// Load cloud logs setelah auth
useEffect(() => {
  if (isAuthenticated) {
    refreshProgress().then((row) => {
      if (row?.upgrades?.battle_logs) {
        setBattleLogs(row.upgrades.battle_logs);
      }
    });
  }
}, [isAuthenticated]);

// Setelah combat
const updatedLogs = [newLog, ...battleLogs].slice(0, 10);
setBattleLogs(updatedLogs);
await saveProgress(newPlayerData, updatedLogs, playerAssetAddress);
```

---

## 5. Troubleshooting

| Error | Penyebab | Solusi |
|---|---|---|
| `Web3 provider is disabled` (422) | Web3 belum di-enable | Enable di Auth → Providers |
| `Invalid login credentials` | Redirect URL salah | Tambahkan `http://localhost:5173/**` |
| RLS policy violation | Wallet tidak cocok / belum auth | Pastikan `signInWithWeb3` sukses dulu |
| Progress tidak muncul | Belum ada row | Normal — row dibuat saat `saveProgress` pertama kali |
| Signature popup tidak muncul | Wallet belum connected | Connect wallet sebelum auth |

### Debug JWT & wallet

```sql
-- Jalankan saat sudah login (di SQL Editor dengan user context)
select auth.uid(), public.current_wallet_address();
```

---

## 6. Keamanan

- **Anon key** aman di frontend — RLS membatasi akses data
- **Service role key** hanya untuk server-side / admin scripts
- Set **rate limit Web3** di Supabase jika perlu (`Authentication → Rate Limits`)
- Pertimbangkan **CAPTCHA** untuk production

---

## 7. Deploy checklist

- [ ] Migration SQL dijalankan di production Supabase project
- [ ] Web3 provider enabled
- [ ] Redirect URLs production ditambahkan
- [ ] `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` di Vercel env vars
- [ ] Test connect wallet → sign → combat → buka di device lain → progress sama
