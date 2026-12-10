-- =============================================================================
-- SIRANCANG-AI (Cloudflare D1 SQLite Schema)
-- Catatan: Tabel-tabel ini OTOMATIS dibuat oleh Worker saat pertama kali
-- diakses (Auto-Migration), sehingga Anda TIDAK perlu menjalankan PowerShell
-- atau perintah Wrangler CLI. File ini disediakan sebagai referensi/cadangan
-- bila ingin melihat struktur tabel di D1 Console Cloudflare Dashboard.
-- =============================================================================

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'user',
  access_status TEXT NOT NULL DEFAULT 'unpaid',
  access_expires_at TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  method TEXT NOT NULL,
  amount INTEGER NOT NULL,
  sender_name TEXT,
  reference_note TEXT,
  proof_data TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS rab_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  item_code TEXT NOT NULL,
  kategori TEXT NOT NULL,
  uraian TEXT NOT NULL,
  satuan TEXT NOT NULL,
  volume REAL NOT NULL DEFAULT 0,
  harga_satuan REAL NOT NULL DEFAULT 0,
  minggu_mulai INTEGER NOT NULL DEFAULT 1,
  minggu_selesai INTEGER NOT NULL DEFAULT 1,
  warna TEXT NOT NULL DEFAULT '#22D3EE',
  sort_order INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS ai_audits (
  user_id INTEGER PRIMARY KEY,
  audit_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status);
CREATE INDEX IF NOT EXISTS idx_rab_user ON rab_items(user_id);
