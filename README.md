# AR BISNIS PRO — Login dan Onboarding Organisasi

Paket ini adalah tahap awal aplikasi AR BISNIS PRO. Paket ZIP asli disimpan terpisah sebagai cadangan.

## Penting
- Gunakan hanya project Supabase **AR-BISNIS-PRO**.
- Jangan jalankan `supabase/schema.sql` dari ZIP ini pada project yang sudah memiliki tabel `organizations`, `branches`, `memberships`, dan `finance_transactions`. Skema lama dalam ZIP adalah skema single-user dan bukan skema multi-tenant yang sedang diaudit.
- Aplikasi ini memakai tabel dan RPC yang sudah ada: `memberships`, `organizations`, `branches`, dan `create_my_organization`.
- Tidak ada kredensial Supabase yang disertakan. Isi variabel lingkungan sendiri.

## Konfigurasi
Buat `.env.local` dari `.env.example`, lalu isi:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Publishable key atau anon key lama)

Jangan pernah memakai `service_role`/secret key pada browser, `NEXT_PUBLIC_*`, atau GitHub.

## Menjalankan lokal
```bash
npm install
npm run dev
```
Buka `http://localhost:3000`.

## Cakupan paket ini
- Daftar akun dan login melalui Supabase Auth.
- Onboarding organisasi dan cabang pertama melalui RPC `create_my_organization`.
- Membaca membership, organisasi, dan cabang sesuai RLS.
- Modul transaksi, penggajian, supplier, laporan, undangan Admin/Kasir, billing, dan lisensi belum termasuk tahap ini.

## Sebelum deploy
1. Isi Environment Variables di Vercel dengan URL dan Publishable/anon key dari project AR-BISNIS-PRO.
2. Pastikan redirect URL Supabase Auth mencakup domain preview/produksi Vercel yang akan digunakan.
3. Build dan uji login, pendaftaran, pembuatan organisasi, serta RLS dengan akun uji.
4. Jangan deploy ke produksi sebelum pengujian dan persetujuan pemilik.
