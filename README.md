# Aetheris Chronicles

Web RPG **Dark-Fantasy MMORPG** yang dibangun sesuai skema database PostgreSQL/Supabase, Row Level Security (RLS), fungsi atomik `buy_marketplace_item`, seed data (10 item & 5 monster), dan standar visual `RPG_UI_Design_Skill.md`.

## Struktur Proyek
- `supabase/migrations/001_initial_schema.sql` — Skema lengkap 6 tabel, RLS, atomic RPC `buy_marketplace_item`, dan seed data 10 item + 5 monster.
- `src/types/db.ts` — Tipe TypeScript yang identik dengan skema database & palet warna *rarity*.
- `src/lib/supabase.ts` — Inisialisasi client Supabase (otomatis mendeteksi apakah kredensial tersedia).
- `src/lib/gameApi.ts` — Layer API yang mendukung Supabase RPC & fallback *Local Demo DB* (`localStorage`) dengan logika atomik identik.
- `src/components/` — `HudHeader`, `CombatArena`, `InventoryPanel`, `MarketplacePanel`, `LeaderboardPanel`, `ItemIcon`.

## Menjalankan Lokal
```bash
npm install
npm run dev
```

## Menghubungkan ke Supabase
1. Buat project baru di Supabase.
2. Buka **SQL Editor** dan jalankan isi file `supabase/migrations/001_initial_schema.sql`.
3. Salin `.env.example` menjadi `.env.local` lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
4. Jalankan ulang `npm run dev` atau deploy ke Vercel/Netlify.
