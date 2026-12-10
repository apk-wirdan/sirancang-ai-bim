# 🏗️ SIRANCANG-AI — Cloudflare Workers + D1 SQLite Edition

Aplikasi **4D/5D BIM AI Simulator** yang telah dimigrasi penuh dari Google Apps Script + Google Sheets ke **Cloudflare Workers + Cloudflare D1 (SQLite)**, dilengkapi sistem **Akses Berbayar (QRIS APLIKASI WIRDAN & Transfer GoPay 082281661514 a.n. Wira)** yang dapat dikontrol sepenuhnya melalui **Panel Admin**.

---

## 🚀 Cara Deploy 100% Lewat Browser (Tanpa PowerShell / Tanpa Instalasi CLI)

### Langkah 1: Upload ke GitHub via Browser
1. Ekstrak file ZIP ini di komputer Anda.
2. Buka [github.com](https://github.com) → klik **New repository** (misalnya beri nama `sirancang-ai-bim`) → klik **Create repository**.
3. Pada halaman repositori baru, klik tautan **uploading an existing file**.
4. **Drag & drop** seluruh isi folder (file `wrangler.jsonc`, `package.json`, `schema.sql`, `README.md`, serta folder `src` dan `public`) ke area upload GitHub.
   > **Penting:** Pastikan file `wrangler.jsonc` berada di root repositori (bukan di dalam sub-folder).
5. Klik **Commit changes**.

### Langkah 2: Buat Database D1 SQLite di Cloudflare Dashboard
1. Masuk ke [dash.cloudflare.com](https://dash.cloudflare.com).
2. Di menu kiri, pilih **Storage & Databases** → **D1 SQL Database**.
3. Klik **Create** → beri nama `sirancang-bim-db` → klik **Create**.
   > Anda **tidak perlu** menjalankan SQL secara manual — tabel database akan dibuat **otomatis** saat aplikasi pertama kali dibuka!

### Langkah 3: Hubungkan GitHub ke Cloudflare Workers
1. Di menu kiri Cloudflare Dashboard, pilih **Workers & Pages** → klik **Create**.
2. Pilih tab **Workers** → klik **Import a repository** (Connect to Git).
3. Pilih repositori `sirancang-ai-bim` yang baru Anda buat di GitHub.
4. Pada pengaturan build:
   - **Project name:** `sirancang-ai-bim`
   - **Build command:** *(kosongkan saja)*
   - **Deploy command:** *(biarkan default `npx wrangler deploy`)*
5. Klik **Save and Deploy** dan tunggu ±30 detik hingga selesai.

### Langkah 4: Hubungkan Binding Database `DB` (Wajib!)
1. Setelah deploy selesai, buka Worker `sirancang-ai-bim` → masuk ke tab **Settings** → pilih **Bindings**.
2. Klik **Add** → pilih **D1 database**:
   - **Variable name:** `DB` *(harus huruf besar `DB`)*
   - **D1 database:** pilih `sirancang-bim-db`
3. Klik **Save** (Cloudflare otomatis menerapkan binding baru).
4. *(Opsional)* Di **Settings → Variables and Secrets**, Anda juga bisa menambahkan:
   - `SESSION_SECRET`: teks acak panjang untuk keamanan token login.
   - `GEMINI_API_KEY`: API key Gemini default (juga bisa diisi langsung dari Panel Admin di dalam aplikasi).

---

## 👑 Login Admin Default

Saat aplikasi pertama kali dibuka setelah D1 terhubung, akun Admin otomatis dibuat:
- **Email:** `admin@sirancang.id`
- **Password:** `admin123`

> **Segera ganti password Admin** setelah login melalui tombol **👑 Panel Admin → Tab Keamanan**.

---

## 💳 Fitur Akses Berbayar & Panel Admin
- **Kontrol Mode Berbayar (ON/OFF):** Admin dapat mengaktifkan/mematikan kewajiban bayar kapan saja.
- **Harga & Masa Aktif Fleksibel:** Ubah nominal harga (Rp) dan durasi masa aktif (hari, atau `0` untuk Akses Selamanya / Lifetime).
- **Metode Pembayaran Terintegrasi:**
  - **QRIS:** Menampilkan QRIS resmi **APLIKASI WIRDAN** (`NMID: ID1026645650015`).
  - **Transfer GoPay:** `082281661514` a.n. **Wira** (dengan tombol Salin Nomor 1-klik).
- **Verifikasi Bukti Transfer:** Pengguna mengunggah bukti pembayaran, Admin memverifikasi (Setujui / Tolak) di Panel Admin, atau aktivasi manual per pengguna.
