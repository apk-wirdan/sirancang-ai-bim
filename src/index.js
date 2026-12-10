/**
 * =====================================================================================
 *  SIRANCANG-AI — Cloudflare Workers + D1 SQLite Backend
 *  Fitur:
 *   - Migrasi penuh dari Google Apps Script + Google Sheets ke Cloudflare D1 SQLite
 *   - Auto-Migration database (tanpa PowerShell / tanpa Wrangler CLI)
 *   - Sistem Login, Registrasi & Akses Berbayar (Paywall Gate) dikontrol Role Admin
 *   - Pembayaran QRIS (APLIKASI WIRDAN) & Transfer GoPay (082281661514 a.n. Wira)
 *   - Panel Admin: Saklar Berbayar/Gratis, Harga, Masa Aktif, Verifikasi Bukti, User, AI
 *   - Gemini AI RAB Parser & Audit Anomali + Generator Laporan Resmi A4 (Cetak PDF)
 * =====================================================================================
 */

const KATEGORI_3D = ['pondasi', 'sloof', 'kolom', 'dinding', 'kusen', 'atap', 'lantai_finishing', 'lainnya'];
const KATEGORI_LABEL = {
  pondasi: 'Pondasi',
  sloof: 'Sloof & Lantai Kerja',
  kolom: 'Kolom Struktur',
  dinding: 'Dinding',
  kusen: 'Kusen Pintu & Jendela',
  atap: 'Struktur Atap',
  lantai_finishing: 'Lantai & Finishing',
  lainnya: 'Pekerjaan Lainnya'
};
const KATEGORI_WARNA = {
  pondasi: '#A16207',
  sloof: '#94A3B8',
  kolom: '#64748B',
  dinding: '#EA580C',
  kusen: '#92400E',
  atap: '#B91C1C',
  lantai_finishing: '#E2E8F0',
  lainnya: '#22D3EE'
};
const KATEGORI_PREFIX = {
  pondasi: 'P', sloof: 'S', kolom: 'K', dinding: 'D', kusen: 'KS', atap: 'A', lantai_finishing: 'L', lainnya: 'X'
};
const GEMINI_DEFAULT_MODEL = 'gemini-2.5-flash';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models/';
const BULAN_ID = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

const DEFAULT_RAB = [
  ['P-01', 'pondasi', 'Pasangan Pondasi Batu Kali 1PC:4PS (Keliling & Tengah)', 'm3', 18.5, 1150000, 1, 2, '#A16207'],
  ['S-01', 'sloof', 'Beton Bertulang Sloof 15/20 cm K-225 + Lantai Kerja', 'm3', 1.47, 4850000, 2, 3, '#94A3B8'],
  ['K-01', 'kolom', 'Beton Bertulang Kolom Struktur 20/20 cm K-225 (9 Titik)', 'm3', 1.26, 5250000, 3, 5, '#64748B'],
  ['D-01', 'dinding', 'Pasangan Dinding Bata Merah 1PC:4PS + Plester & Acian', 'm2', 170, 265000, 4, 7, '#EA580C'],
  ['KS-01', 'kusen', 'Kusen Pintu & Jendela Kayu Kamper + Kaca 5 mm', 'm3', 0.85, 17500000, 6, 8, '#92400E'],
  ['A-01', 'atap', 'Rangka Atap Baja Ringan + Penutup Genteng Metal', 'm2', 118, 245000, 7, 9, '#B91C1C'],
  ['L-01', 'lantai_finishing', 'Lantai Granit 60x60 Interior + Plat Halaman & Taman', 'm2', 80, 325000, 9, 12, '#E2E8F0']
];

const DEFAULT_SETTINGS = {
  paywall_enabled: '1',
  access_price: '50000',
  access_duration_days: '30',
  plan_name: 'Akses Pro SIRANCANG-AI 4D/5D BIM',
  plan_description: 'Akses penuh Simulator Konstruksi 3D/4D, Tabel RAB 5D D1 Cloud, Kurva S, AI Parse RAB & Cetak Laporan PDF A4.',
  qris_enabled: '1',
  qris_merchant_name: 'APLIKASI WIRDAN',
  qris_nmid: 'ID1026645650015',
  qris_image_url: '/assets/qris-wirdan.jpeg',
  gopay_enabled: '1',
  gopay_number: '082281661514',
  gopay_name: 'Wira',
  admin_whatsapp: '082281661514',
  gemini_api_key: '',
  gemini_model: GEMINI_DEFAULT_MODEL
};

const GEMINI_SYSTEM_INSTRUCTION = [
  'Anda adalah SIRANCANG-AI, mesin cerdas gabungan Quantity Surveyor (QS) senior dan 4D/5D BIM Engineer',
  'untuk proyek bangunan gedung di Indonesia (rumah tinggal, kantor kecil, gedung sederhana 1 lantai).',
  '',
  'TUGAS UTAMA:',
  '1. Ubah teks Rencana Anggaran Biaya (RAB) mentah (hasil copy-paste Excel/PDF, boleh berantakan) menjadi daftar item terstruktur.',
  '2. Petakan setiap item ke TEPAT SATU kategori_3d berikut:',
  '   - pondasi          : galian tanah, urugan pasir, aanstamping, pondasi batu kali/batu belah, footplat.',
  '   - sloof            : sloof beton bertulang, lantai kerja, plat lantai dasar.',
  '   - kolom            : kolom struktur, kolom praktis, ring balok.',
  '   - dinding          : pasangan bata/batako/hebel, plesteran, acian, pengecatan dinding.',
  '   - kusen            : kusen, daun pintu, daun jendela, kaca, alat penggantung & kunci.',
  '   - atap             : rangka atap (kayu/baja ringan), penutup atap/genteng, lisplang, bubungan.',
  '   - lantai_finishing : keramik/granit lantai, teras, paving/plat halaman, taman.',
  '   - lainnya          : persiapan, bowplank, plafon, instalasi listrik/air (MEP), sanitair, pekerjaan lain non-visual.',
  '3. Angka berformat Indonesia: titik = pemisah ribuan, koma = desimal ("1.150.000" = 1150000; "18,5" = 18.5).',
  '   harga_satuan dalam Rupiah (angka murni). Jika hanya ada jumlah harga, hitung harga_satuan = jumlah_harga / volume.',
  '4. Susun jadwal minggu (integer, mulai dari 1) mengikuti urutan logis konstruksi:',
  '   lainnya(persiapan) -> pondasi -> sloof -> kolom -> dinding -> kusen -> atap -> lantai_finishing.',
  '   Overlap wajar diperbolehkan. Durasi proporsional terhadap bobot biaya & volume. minggu_selesai >= minggu_mulai.',
  '5. Estimasi dimensi bangunan (panjang, lebar, tinggi dinding dalam meter) dari volume lantai, dinding & atap.',
  '6. AUDIT ANOMALI TEKNIS — periksa dan laporkan:',
  '   - rasio volume tidak wajar: luas cat ≈ 2 x luas pasangan dinding (dua sisi); plesteran ≈ 2 x luas pasangan bata;',
  '     luas atap ≈ 1,1-1,6 x luas lantai; volume pondasi batu kali ≈ 0,12-0,40 m3 per m2 lantai;',
  '   - harga satuan jauh di atas/bawah harga pasar wajar Indonesia; satuan tidak sesuai jenis pekerjaan;',
  '   - item duplikat, item wajib yang hilang, dan urutan jadwal yang tidak logis.',
  '   Gunakan level: critical (salah fatal), warning (perlu cek), info (catatan). Jika tidak ada anomali, beri minimal 1 info.',
  '7. Jawab HANYA dalam JSON sesuai skema. Gunakan Bahasa Indonesia yang ringkas dan teknis.'
].join('\n');

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    nama_proyek: { type: 'STRING' },
    dimensi_estimasi: {
      type: 'OBJECT',
      properties: {
        panjang: { type: 'NUMBER' },
        lebar: { type: 'NUMBER' },
        tinggi: { type: 'NUMBER' }
      }
    },
    items: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          id: { type: 'STRING' },
          kategori_3d: { type: 'STRING', enum: KATEGORI_3D },
          uraian: { type: 'STRING' },
          satuan: { type: 'STRING' },
          volume: { type: 'NUMBER' },
          harga_satuan: { type: 'NUMBER' },
          jumlah_harga: { type: 'NUMBER' },
          minggu_mulai: { type: 'INTEGER' },
          minggu_selesai: { type: 'INTEGER' }
        },
        required: ['kategori_3d', 'uraian', 'satuan', 'volume', 'harga_satuan', 'minggu_mulai', 'minggu_selesai']
      }
    },
    anomali: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          level: { type: 'STRING', enum: ['critical', 'warning', 'info'] },
          item_terkait: { type: 'STRING' },
          judul: { type: 'STRING' },
          deskripsi: { type: 'STRING' },
          rekomendasi: { type: 'STRING' }
        },
        required: ['level', 'judul', 'deskripsi']
      }
    },
    ringkasan: { type: 'STRING' }
  },
  required: ['items', 'anomali', 'ringkasan']
};

let schemaInitialized = false;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Routing API
    if (path.startsWith('/api/')) {
      try {
        if (path === '/api/health') {
          return jsonRes({
            success: true,
            hasDB: !!env.DB,
            app: 'SIRANCANG-AI Cloudflare Workers + D1'
          });
        }

        if (!env.DB) {
          return jsonRes({
            success: false,
            code: 'DB_NOT_BOUND',
            message: 'Database D1 (binding "DB") belum terhubung. Buka Cloudflare Dashboard → Workers → Settings → Bindings → Add D1 database dengan Variable name "DB".'
          }, 503);
        }

        await ensureSchema(env.DB);
        return await handleApi(request, env, url);
      } catch (err) {
        return jsonRes({
          success: false,
          message: err && err.message ? err.message : 'Terjadi kesalahan pada server Worker.'
        }, 500);
      }
    }

    // Static assets (public/)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('SIRANCANG-AI Worker aktif. Folder public/ tidak ditemukan.', { status: 404 });
  }
};

// =====================================================================================
// 1. AUTO-MIGRATION & SEEDING D1 SQLITE (ZERO CLI / ZERO POWERSHELL)
// =====================================================================================
async function ensureSchema(db) {
  if (schemaInitialized) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      access_status TEXT NOT NULL DEFAULT 'unpaid',
      access_expires_at TEXT,
      created_at TEXT NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS payments (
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
      reviewed_by INTEGER
    )`,
    `CREATE TABLE IF NOT EXISTS rab_items (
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
      sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS ai_audits (
      user_id INTEGER PRIMARY KEY,
      audit_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
    `CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id)`,
    `CREATE INDEX IF NOT EXISTS idx_payments_status ON payments(status)`,
    `CREATE INDEX IF NOT EXISTS idx_rab_user ON rab_items(user_id)`
  ];

  await db.batch(statements.map(sql => db.prepare(sql)));

  // Seed default settings
  const now = new Date().toISOString();
  const settingStmts = Object.entries(DEFAULT_SETTINGS).map(([k, v]) =>
    db.prepare('INSERT OR IGNORE INTO app_settings (key, value, updated_at) VALUES (?, ?, ?)').bind(k, String(v), now)
  );
  await db.batch(settingStmts);

  // Seed default admin if no admin exists
  const adminRow = await db.prepare("SELECT id FROM users WHERE role = 'admin' LIMIT 1").first();
  if (!adminRow) {
    const hash = await hashPassword('admin123');
    const ins = await db.prepare(
      "INSERT OR IGNORE INTO users (name, email, password_hash, role, access_status, access_expires_at, created_at) VALUES (?, ?, ?, 'admin', 'active', NULL, ?)"
    ).bind('Wira (Admin)', 'admin@sirancang.id', hash, now).run();
    const insertedAdmin = await db.prepare("SELECT id FROM users WHERE email = 'admin@sirancang.id'").first();
    if (insertedAdmin) {
      await seedDefaultRabForUser(db, insertedAdmin.id);
    }
  }

  schemaInitialized = true;
}

async function getSettingsMap(db) {
  const { results } = await db.prepare('SELECT key, value FROM app_settings').all();
  const map = Object.assign({}, DEFAULT_SETTINGS);
  (results || []).forEach(r => { map[r.key] = r.value; });
  return map;
}

function toPublicConfig(s) {
  return {
    paywallEnabled: s.paywall_enabled === '1',
    accessPrice: Math.max(0, Math.round(toNumber_(s.access_price, 50000))),
    accessDurationDays: Math.max(0, Math.round(toNumber_(s.access_duration_days, 30))),
    planName: s.plan_name || DEFAULT_SETTINGS.plan_name,
    planDescription: s.plan_description || DEFAULT_SETTINGS.plan_description,
    qrisEnabled: s.qris_enabled !== '0',
    qrisMerchantName: s.qris_merchant_name || 'APLIKASI WIRDAN',
    qrisNmid: s.qris_nmid || 'ID1026645650015',
    qrisImageUrl: s.qris_image_url || '/assets/qris-wirdan.jpeg',
    gopayEnabled: s.gopay_enabled !== '0',
    gopayNumber: s.gopay_number || '082281661514',
    gopayName: s.gopay_name || 'Wira',
    adminWhatsapp: s.admin_whatsapp || '082281661514'
  };
}

// =====================================================================================
// 2. API ROUTER
// =====================================================================================
async function handleApi(request, env, url) {
  const method = request.method.toUpperCase();
  const path = url.pathname;
  const db = env.DB;

  // ── Public config
  if (method === 'GET' && path === '/api/public/config') {
    const settings = await getSettingsMap(db);
    return jsonRes({ success: true, config: toPublicConfig(settings) });
  }

  // ── Auth: Register
  if (method === 'POST' && path === '/api/auth/register') {
    const body = await readJson(request);
    const name = String(body.name || '').trim().substring(0, 80);
    const email = String(body.email || '').trim().toLowerCase().substring(0, 120);
    const password = String(body.password || '');

    if (name.length < 2) return jsonRes({ success: false, message: 'Nama lengkap minimal 2 karakter.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return jsonRes({ success: false, message: 'Format email tidak valid.' }, 400);
    if (password.length < 6) return jsonRes({ success: false, message: 'Password minimal 6 karakter.' }, 400);

    const existing = await db.prepare('SELECT id FROM users WHERE email = ?').bind(email).first();
    if (existing) return jsonRes({ success: false, message: 'Email sudah terdaftar. Silakan masuk (login).' }, 409);

    const now = new Date().toISOString();
    const hash = await hashPassword(password);
    const res = await db.prepare(
      "INSERT INTO users (name, email, password_hash, role, access_status, access_expires_at, created_at) VALUES (?, ?, ?, 'user', 'unpaid', NULL, ?)"
    ).bind(name, email, hash, now).run();

    const userId = res.meta && res.meta.last_row_id;
    const user = await db.prepare('SELECT id, name, email, role, access_status, access_expires_at, created_at FROM users WHERE id = ?').bind(userId).first();
    await seedDefaultRabForUser(db, user.id);

    const token = await createSessionToken(user.id, env);
    const settings = await getSettingsMap(db);
    const authPayload = await buildAuthState(db, user, settings);
    return jsonRes(Object.assign({ success: true, token }, authPayload), 201, {
      'Set-Cookie': buildSessionCookie(token, url.protocol === 'https:')
    });
  }

  // ── Auth: Login
  if (method === 'POST' && path === '/api/auth/login') {
    const body = await readJson(request);
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');

    if (!email || !password) return jsonRes({ success: false, message: 'Masukkan email dan password.' }, 400);

    const user = await db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
    if (!user) return jsonRes({ success: false, message: 'Email atau password salah.' }, 401);

    const valid = await verifyPassword(password, user.password_hash);
    if (!valid) return jsonRes({ success: false, message: 'Email atau password salah.' }, 401);

    const token = await createSessionToken(user.id, env);
    const settings = await getSettingsMap(db);
    const authPayload = await buildAuthState(db, user, settings);
    return jsonRes(Object.assign({ success: true, token }, authPayload), 200, {
      'Set-Cookie': buildSessionCookie(token, url.protocol === 'https:')
    });
  }

  // ── Auth: Logout
  if (method === 'POST' && path === '/api/auth/logout') {
    return jsonRes({ success: true, message: 'Berhasil keluar.' }, 200, {
      'Set-Cookie': clearSessionCookie(url.protocol === 'https:')
    });
  }

  // ── Auth: Me
  if (method === 'GET' && path === '/api/auth/me') {
    const settings = await getSettingsMap(db);
    const user = await getAuthenticatedUser(request, env);
    if (!user) {
      return jsonRes({
        success: true,
        authenticated: false,
        user: null,
        hasAccess: false,
        config: toPublicConfig(settings)
      });
    }
    const authPayload = await buildAuthState(db, user, settings);
    return jsonRes(Object.assign({ success: true }, authPayload));
  }

  // ── Routes below require authentication
  const currentUser = await getAuthenticatedUser(request, env);
  if (!currentUser) {
    return jsonRes({ success: false, code: 'UNAUTHORIZED', message: 'Silakan login terlebih dahulu.' }, 401);
  }
  const settings = await getSettingsMap(db);
  const accessInfo = evaluateAccess(currentUser, settings);

  // ── Payment: Submit proof (user)
  if (method === 'POST' && path === '/api/payments/submit') {
    const body = await readJson(request);
    const methodPay = String(body.method || '').toLowerCase();
    if (!['qris', 'gopay'].includes(methodPay)) {
      return jsonRes({ success: false, message: 'Metode pembayaran harus QRIS atau Transfer GoPay.' }, 400);
    }
    const senderName = String(body.senderName || currentUser.name || '').trim().substring(0, 80);
    const referenceNote = String(body.referenceNote || '').trim().substring(0, 180);
    const proofData = sanitizeProofDataUrl_(body.proofData);
    if (!senderName) return jsonRes({ success: false, message: 'Nama pengirim wajib diisi.' }, 400);
    if (!proofData) return jsonRes({ success: false, message: 'Unggah bukti transfer (gambar JPG/PNG/WebP).' }, 400);
    if (proofData.length > 900000) {
      return jsonRes({ success: false, message: 'Ukuran bukti transfer terlalu besar. Pilih gambar lebih kecil.' }, 400);
    }

    const amount = Math.max(0, Math.round(toNumber_(settings.access_price, 50000)));
    const now = new Date().toISOString();
    await db.prepare(
      `INSERT INTO payments (user_id, method, amount, sender_name, reference_note, proof_data, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
    ).bind(currentUser.id, methodPay, amount, senderName, referenceNote, proofData, now).run();

    // Update status user ke pending jika sebelumnya unpaid/expired
    if (currentUser.role !== 'admin' && currentUser.access_status !== 'active') {
      await db.prepare("UPDATE users SET access_status = 'pending' WHERE id = ?").bind(currentUser.id).run();
    }

    const updatedUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(currentUser.id).first();
    const authPayload = await buildAuthState(db, updatedUser, settings);
    return jsonRes(Object.assign({
      success: true,
      message: 'Bukti pembayaran terkirim! Admin akan segera memverifikasi akses Anda.'
    }, authPayload));
  }

  // ── Payment: My history
  if (method === 'GET' && path === '/api/payments/my') {
    const { results } = await db.prepare(
      'SELECT id, method, amount, sender_name, reference_note, status, admin_note, created_at, reviewed_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 20'
    ).bind(currentUser.id).all();
    return jsonRes({ success: true, payments: results || [] });
  }

  // ===================================================================================
  // ADMIN ROUTES (STRICT ROLE CHECK)
  // ===================================================================================
  if (path.startsWith('/api/admin/')) {
    if (currentUser.role !== 'admin') {
      return jsonRes({ success: false, code: 'FORBIDDEN', message: 'Akses ditolak: khusus role Admin.' }, 403);
    }

    if (method === 'GET' && path === '/api/admin/overview') {
      const usersRes = await db.prepare(
        `SELECT u.id, u.name, u.email, u.role, u.access_status, u.access_expires_at, u.created_at,
                (SELECT COUNT(*) FROM rab_items r WHERE r.user_id = u.id) AS rab_count
         FROM users u ORDER BY u.id DESC LIMIT 200`
      ).all();
      const paymentsRes = await db.prepare(
        `SELECT p.id, p.user_id, u.name AS user_name, u.email AS user_email, p.method, p.amount,
                p.sender_name, p.reference_note, p.proof_data, p.status, p.admin_note, p.created_at, p.reviewed_at
         FROM payments p JOIN users u ON u.id = p.user_id
         ORDER BY CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END, p.id DESC LIMIT 100`
      ).all();

      const users = usersRes.results || [];
      const payments = paymentsRes.results || [];
      const pendingCount = payments.filter(p => p.status === 'pending').length;
      const totalRevenue = payments.filter(p => p.status === 'approved').reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const activeUsers = users.filter(u => u.role === 'admin' || u.access_status === 'active').length;

      return jsonRes({
        success: true,
        stats: {
          totalUsers: users.length,
          activeUsers,
          pendingPayments: pendingCount,
          totalRevenue
        },
        settings: Object.assign({}, toPublicConfig(settings), {
          hasGeminiApiKey: !!(settings.gemini_api_key || env.GEMINI_API_KEY),
          geminiApiKeyMasked: settings.gemini_api_key ? maskKey_(settings.gemini_api_key) : (env.GEMINI_API_KEY ? '(dari Env Cloudflare)' : ''),
          geminiModel: settings.gemini_model || GEMINI_DEFAULT_MODEL
        }),
        users,
        payments
      });
    }

    if (method === 'POST' && path === '/api/admin/settings') {
      const body = await readJson(request);
      const now = new Date().toISOString();
      const updates = [];
      const setPair = (k, v) => updates.push(
        db.prepare('INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at')
          .bind(k, String(v), now)
      );

      if (body.paywallEnabled !== undefined) setPair('paywall_enabled', body.paywallEnabled ? '1' : '0');
      if (body.accessPrice !== undefined) setPair('access_price', Math.max(0, Math.round(toNumber_(body.accessPrice, 50000))));
      if (body.accessDurationDays !== undefined) setPair('access_duration_days', Math.max(0, Math.round(toNumber_(body.accessDurationDays, 30))));
      if (body.planName !== undefined) setPair('plan_name', String(body.planName).trim().substring(0, 100) || DEFAULT_SETTINGS.plan_name);
      if (body.planDescription !== undefined) setPair('plan_description', String(body.planDescription).trim().substring(0, 300));
      if (body.qrisEnabled !== undefined) setPair('qris_enabled', body.qrisEnabled ? '1' : '0');
      if (body.qrisMerchantName !== undefined) setPair('qris_merchant_name', String(body.qrisMerchantName).trim().substring(0, 80) || 'APLIKASI WIRDAN');
      if (body.qrisNmid !== undefined) setPair('qris_nmid', String(body.qrisNmid).trim().substring(0, 50));
      if (body.qrisImageUrl !== undefined && String(body.qrisImageUrl).trim()) {
        const img = String(body.qrisImageUrl).trim();
        if (img.startsWith('/assets/') || img.startsWith('https://') || sanitizeProofDataUrl_(img)) {
          setPair('qris_image_url', img);
        }
      }
      if (body.gopayEnabled !== undefined) setPair('gopay_enabled', body.gopayEnabled ? '1' : '0');
      if (body.gopayNumber !== undefined) setPair('gopay_number', String(body.gopayNumber).trim().substring(0, 30) || '082281661514');
      if (body.gopayName !== undefined) setPair('gopay_name', String(body.gopayName).trim().substring(0, 60) || 'Wira');
      if (body.adminWhatsapp !== undefined) setPair('admin_whatsapp', String(body.adminWhatsapp).trim().substring(0, 30) || '082281661514');
      if (body.geminiModel !== undefined) {
        const cleanModel = sanitizeModelId_(body.geminiModel) || GEMINI_DEFAULT_MODEL;
        setPair('gemini_model', cleanModel);
      }
      if (body.geminiApiKey !== undefined && String(body.geminiApiKey).trim() !== '__KEEP__') {
        setPair('gemini_api_key', String(body.geminiApiKey).trim());
      }

      if (updates.length) await db.batch(updates);
      const fresh = await getSettingsMap(db);
      return jsonRes({ success: true, message: 'Pengaturan berhasil disimpan ke D1.', config: toPublicConfig(fresh) });
    }

    if (method === 'POST' && path === '/api/admin/payments/review') {
      const body = await readJson(request);
      const paymentId = Number(body.paymentId);
      const action = String(body.action || '').toLowerCase();
      const adminNote = String(body.adminNote || '').trim().substring(0, 200);
      if (!paymentId || !['approve', 'reject'].includes(action)) {
        return jsonRes({ success: false, message: 'Parameter verifikasi pembayaran tidak valid.' }, 400);
      }

      const pay = await db.prepare('SELECT * FROM payments WHERE id = ?').bind(paymentId).first();
      if (!pay) return jsonRes({ success: false, message: 'Data pembayaran tidak ditemukan.' }, 404);

      const now = new Date().toISOString();
      if (action === 'approve') {
        const days = Math.max(0, Math.round(toNumber_(settings.access_duration_days, 30)));
        const expiresAt = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
        await db.batch([
          db.prepare("UPDATE payments SET status = 'approved', admin_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?")
            .bind(adminNote || 'Disetujui Admin', now, currentUser.id, paymentId),
          db.prepare("UPDATE users SET access_status = 'active', access_expires_at = ? WHERE id = ?")
            .bind(expiresAt, pay.user_id)
        ]);
        return jsonRes({
          success: true,
          message: 'Pembayaran disetujui dan akses pengguna telah diaktifkan!'
        });
      } else {
        await db.batch([
          db.prepare("UPDATE payments SET status = 'rejected', admin_note = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?")
            .bind(adminNote || 'Bukti pembayaran ditolak', now, currentUser.id, paymentId),
          db.prepare("UPDATE users SET access_status = 'rejected' WHERE id = ? AND role != 'admin' AND access_status != 'active'")
            .bind(pay.user_id)
        ]);
        return jsonRes({ success: true, message: 'Pembayaran ditolak.' });
      }
    }

    if (method === 'POST' && path === '/api/admin/users/update') {
      const body = await readJson(request);
      const userId = Number(body.userId);
      const action = String(body.action || '');
      if (!userId) return jsonRes({ success: false, message: 'User ID tidak valid.' }, 400);

      const target = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userId).first();
      if (!target) return jsonRes({ success: false, message: 'Pengguna tidak ditemukan.' }, 404);

      if (action === 'activate') {
        const days = body.days !== undefined
          ? Math.max(0, Math.round(toNumber_(body.days, 30)))
          : Math.max(0, Math.round(toNumber_(settings.access_duration_days, 30)));
        const expiresAt = days > 0 ? new Date(Date.now() + days * 86400000).toISOString() : null;
        await db.prepare("UPDATE users SET access_status = 'active', access_expires_at = ? WHERE id = ?")
          .bind(expiresAt, userId).run();
        return jsonRes({ success: true, message: `Akses ${target.name} diaktifkan.` });
      }

      if (action === 'revoke') {
        if (target.id === currentUser.id) return jsonRes({ success: false, message: 'Tidak dapat menonaktifkan akun Anda sendiri.' }, 400);
        await db.prepare("UPDATE users SET access_status = 'unpaid', access_expires_at = NULL WHERE id = ?").bind(userId).run();
        return jsonRes({ success: true, message: `Akses ${target.name} dicabut.` });
      }

      if (action === 'toggle_role') {
        if (target.id === currentUser.id) return jsonRes({ success: false, message: 'Tidak dapat mengubah role akun Anda sendiri.' }, 400);
        const nextRole = target.role === 'admin' ? 'user' : 'admin';
        await db.prepare('UPDATE users SET role = ? WHERE id = ?').bind(nextRole, userId).run();
        return jsonRes({ success: true, message: `Role ${target.name} diubah menjadi ${nextRole.toUpperCase()}.` });
      }

      if (action === 'delete') {
        if (target.id === currentUser.id) return jsonRes({ success: false, message: 'Tidak dapat menghapus akun Anda sendiri.' }, 400);
        await db.batch([
          db.prepare('DELETE FROM rab_items WHERE user_id = ?').bind(userId),
          db.prepare('DELETE FROM ai_audits WHERE user_id = ?').bind(userId),
          db.prepare('DELETE FROM payments WHERE user_id = ?').bind(userId),
          db.prepare('DELETE FROM users WHERE id = ?').bind(userId)
        ]);
        return jsonRes({ success: true, message: `Pengguna ${target.name} dihapus.` });
      }

      return jsonRes({ success: false, message: 'Aksi pengguna tidak dikenal.' }, 400);
    }

    if (method === 'POST' && path === '/api/admin/password') {
      const body = await readJson(request);
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6) return jsonRes({ success: false, message: 'Password baru minimal 6 karakter.' }, 400);

      const ok = await verifyPassword(currentPassword, currentUser.password_hash);
      if (!ok) return jsonRes({ success: false, message: 'Password saat ini salah.' }, 400);

      const nextHash = await hashPassword(newPassword);
      await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, currentUser.id).run();
      return jsonRes({ success: true, message: 'Password Admin berhasil diperbarui.' });
    }

    return jsonRes({ success: false, message: 'Endpoint admin tidak ditemukan.' }, 404);
  }

  // ===================================================================================
  // PROTECTED BIM SIMULATOR ROUTES (PAYWALL ENFORCED)
  // ===================================================================================
  if (!accessInfo.hasAccess) {
    return jsonRes({
      success: false,
      code: 'PAYMENT_REQUIRED',
      message: 'Akses berbayar diperlukan. Silakan selesaikan pembayaran via QRIS atau Transfer GoPay terlebih dahulu.'
    }, 402);
  }

  // ── GET /api/rab
  if (method === 'GET' && path === '/api/rab') {
    const data = await getRabPayloadForUser(db, currentUser);
    return jsonRes(data);
  }

  // ── POST /api/rab/update
  if (method === 'POST' && path === '/api/rab/update') {
    const body = await readJson(request);
    const updatedItems = Array.isArray(body.items) ? body.items : [];
    if (!updatedItems.length) {
      return jsonRes({ success: false, message: 'Tidak ada data perubahan yang dikirim.' }, 400);
    }

    const { results: existingRows } = await db.prepare(
      'SELECT * FROM rab_items WHERE user_id = ? ORDER BY sort_order ASC, id ASC'
    ).bind(currentUser.id).all();

    const byCode = {};
    (existingRows || []).forEach(r => { byCode[r.item_code] = r; });

    const stmts = [];
    let updatedRows = 0;

    updatedItems.forEach(u => {
      if (!u || !u.id) return;
      const cur = byCode[String(u.id).trim()];
      if (!cur) return;

      const volume = u.volume !== undefined ? round_(Math.max(0, toNumber_(u.volume, cur.volume)), 4) : cur.volume;
      const harga = u.hargaSatuan !== undefined ? round_(Math.max(0, toNumber_(u.hargaSatuan, cur.harga_satuan)), 2) : cur.harga_satuan;
      const mulai = u.mingguMulai !== undefined ? Math.max(1, Math.round(toNumber_(u.mingguMulai, cur.minggu_mulai))) : cur.minggu_mulai;
      let selesai = u.mingguSelesai !== undefined ? Math.max(1, Math.round(toNumber_(u.mingguSelesai, cur.minggu_selesai))) : cur.minggu_selesai;
      if (selesai < mulai) selesai = mulai;

      if (
        Math.abs(volume - cur.volume) > 1e-9 ||
        Math.abs(harga - cur.harga_satuan) > 1e-9 ||
        mulai !== cur.minggu_mulai ||
        selesai !== cur.minggu_selesai
      ) {
        stmts.push(
          db.prepare('UPDATE rab_items SET volume = ?, harga_satuan = ?, minggu_mulai = ?, minggu_selesai = ? WHERE id = ? AND user_id = ?')
            .bind(volume, harga, mulai, selesai, cur.id, currentUser.id)
        );
        updatedRows++;
      }
    });

    if (stmts.length) await db.batch(stmts);
    const data = await getRabPayloadForUser(db, currentUser);
    data.updatedRows = updatedRows;
    data.message = updatedRows
      ? `${updatedRows} item RAB berhasil tersimpan ke Cloudflare D1.`
      : 'Tidak ada perubahan nilai — data D1 sudah sinkron.';
    return jsonRes(data);
  }

  // ── POST /api/rab/reset
  if (method === 'POST' && path === '/api/rab/reset') {
    await db.batch([
      db.prepare('DELETE FROM rab_items WHERE user_id = ?').bind(currentUser.id),
      db.prepare('DELETE FROM ai_audits WHERE user_id = ?').bind(currentUser.id)
    ]);
    await seedDefaultRabForUser(db, currentUser.id);
    const data = await getRabPayloadForUser(db, currentUser);
    data.message = 'Data RAB berhasil dikembalikan ke 7 item default.';
    return jsonRes(data);
  }

  // ── POST /api/ai/parse
  if (method === 'POST' && path === '/api/ai/parse') {
    const body = await readJson(request);
    const rawText = String(body.rawText || '').trim();
    const userApiKey = String(body.userApiKey || '').trim();

    if (rawText.length < 10) return jsonRes({ success: false, message: 'Teks RAB terlalu pendek. Tempelkan tabel RAB lengkap.' }, 400);
    if (rawText.length > 60000) return jsonRes({ success: false, message: 'Teks RAB terlalu panjang (maks. 60.000 karakter).' }, 400);

    const apiKey = userApiKey || String(settings.gemini_api_key || '').trim() || String(env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return jsonRes({
        success: false,
        message: 'Gemini API Key belum diisi. Masukkan di form modal AI atau minta Admin mengisinya di Panel Admin / Cloudflare Env (GEMINI_API_KEY).'
      }, 400);
    }

    const ai = await callGemini_(apiKey, rawText, settings, db);
    const result = ai.data;
    const rows = aiItemsToRows_(result.items);
    if (!rows.length) {
      return jsonRes({ success: false, message: 'SIRANCANG-AI tidak menemukan item pekerjaan yang valid pada teks RAB.' }, 422);
    }

    const batchStmts = [db.prepare('DELETE FROM rab_items WHERE user_id = ?').bind(currentUser.id)];
    rows.forEach((r, idx) => {
      batchStmts.push(
        db.prepare(
          `INSERT INTO rab_items (user_id, item_code, kategori, uraian, satuan, volume, harga_satuan, minggu_mulai, minggu_selesai, warna, sort_order)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).bind(currentUser.id, r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], idx + 1)
      );
    });

    const dim = result.dimensi_estimasi || {};
    const audit = {
      generatedAt: formatWibNow_('dd/MM/yyyy HH:mm'),
      model: ai.model,
      namaProyek: String(result.nama_proyek || '').substring(0, 120),
      ringkasan: String(result.ringkasan || '').substring(0, 900),
      dimensi: {
        panjang: round_(toNumber_(dim.panjang, 0), 2),
        lebar: round_(toNumber_(dim.lebar, 0), 2),
        tinggi: round_(toNumber_(dim.tinggi, 0), 2)
      },
      jumlahItem: rows.length,
      anomali: sanitizeAnomali_(result.anomali)
    };

    batchStmts.push(
      db.prepare(
        `INSERT INTO ai_audits (user_id, audit_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(user_id) DO UPDATE SET audit_json = excluded.audit_json, updated_at = excluded.updated_at`
      ).bind(currentUser.id, JSON.stringify(audit), new Date().toISOString())
    );
    await db.batch(batchStmts);

    const data = await getRabPayloadForUser(db, currentUser);
    data.ai = audit;
    data.aiAudit = audit;
    data.message = `SIRANCANG-AI (${ai.model}) mengurai ${rows.length} item RAB, mendeteksi ${audit.anomali.length} catatan audit & menyimpan ke Cloudflare D1.` +
      (ai.switchedFrom ? ` Model ${ai.switchedFrom} tidak tersedia; otomatis beralih ke ${ai.model}.` : '');
    return jsonRes(data);
  }

  // ── POST /api/report (A4 Official HTML Report -> Print/Save PDF)
  if (method === 'POST' && path === '/api/report') {
    const payload = await readJson(request);
    const img3D = sanitizeDataUrl_(payload.img3D);
    const imgChart = sanitizeDataUrl_(payload.imgChart);
    if (!img3D) return jsonRes({ success: false, message: 'Gambar kanvas 3D kosong / tidak valid.' }, 400);
    if (!imgChart) return jsonRes({ success: false, message: 'Gambar Kurva S kosong / tidak valid.' }, 400);

    const fromDashboard = Array.isArray(payload.items) && payload.items.length > 0;
    let items;
    if (fromDashboard) {
      items = payload.items.slice(0, 200).map((o, i) => normalizeItem_(o, o.row || i + 2));
    } else {
      const rab = await getRabPayloadForUser(db, currentUser);
      items = rab.items;
    }
    if (!items.length) return jsonRes({ success: false, message: 'Tidak ada item RAB untuk dilaporkan.' }, 400);

    const totals = computeTotals_(items);
    const maxWeek = totals.maxMinggu;
    const week = Math.min(Math.max(toNumber_(payload.week, 0), 0), maxWeek);
    let serapan = 0;
    items.forEach(it => {
      it.progress = progressAt_(it, week);
      it.serapan = it.subtotal * it.progress;
      serapan += it.serapan;
    });
    const serapanPct = totals.total > 0 ? (serapan / totals.total) * 100 : 0;
    const faseAktif = items
      .filter(it => it.progress > 0 && it.progress < 1)
      .map(it => `${KATEGORI_LABEL[it.kategori]} (${formatNumId_(it.progress * 100, 0)}%)`);
    const uniqueFase = faseAktif.filter((v, i, a) => a.indexOf(v) === i);

    const dims = payload.dims || {};
    const dimsText = dims.L
      ? `${formatNumId_(dims.L, 2)} m × ${formatNumId_(dims.W, 2)} m × ${formatNumId_(dims.H, 2)} m (luas lantai ± ${formatNumId_(dims.A, 2)} m²)`
      : '-';

    const nowWib = getWibParts_();
    const ts = `${nowWib.yyyy}${nowWib.MM}${nowWib.dd}_${nowWib.HH}${nowWib.mm}${nowWib.ss}`;
    const fileName = `Laporan_SIRANCANG_AI_${ts}.pdf`;

    const html = buildReportHtml_({
      docNo: `SRC-AI/${nowWib.yyyy}${nowWib.MM}${nowWib.dd}/${nowWib.HH}${nowWib.mm}${nowWib.ss}`,
      tanggal: `${Number(nowWib.dd)} ${BULAN_ID[Number(nowWib.MM) - 1]} ${nowWib.yyyy}`,
      waktu: `${nowWib.HH}:${nowWib.mm} WIB`,
      spreadsheetName: `Cloudflare D1 • ${currentUser.name}`,
      sheetName: 'rab_items (D1 SQLite)',
      dimsText,
      week,
      maxWeek,
      faseAktif: uniqueFase.length ? uniqueFase.join(', ') : (week >= maxWeek ? 'Seluruh pekerjaan selesai' : (week <= 0 ? 'Belum ada pekerjaan fisik' : 'Jeda antar-pekerjaan')),
      serapan,
      serapanPct,
      total: totals.total,
      items,
      img3D,
      imgChart,
      anomalies: sanitizeReportAnomalies_(payload.anomalies),
      syncStatus: fromDashboard
        ? (payload.dirty ? 'Snapshot dashboard — terdapat perubahan yang BELUM disimpan ke D1' : 'Sinkron dengan Cloudflare D1 SQLite')
        : 'Dibaca langsung dari Cloudflare D1 SQLite',
      cameraView: String(payload.cameraView || 'Isometrik').substring(0, 30),
      printedBy: `${currentUser.name} (${currentUser.email})`
    });

    return jsonRes({
      success: true,
      fileName,
      html,
      sizeKB: Math.round(html.length / 1024),
      createdAt: `${nowWib.dd}/${nowWib.MM}/${nowWib.yyyy} ${nowWib.HH}:${nowWib.mm}:${nowWib.ss} WIB`
    });
  }

  return jsonRes({ success: false, message: 'Endpoint API tidak ditemukan.' }, 404);
}

// =====================================================================================
// 3. AUTH & SESSION HELPERS (WEB CRYPTO PBKDF2 + HMAC-SHA256)
// =====================================================================================
async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMat, 256);
  return `pbkdf2$${toBase64Url_(salt)}$${toBase64Url_(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2$')) return false;
  const parts = stored.split('$');
  if (parts.length !== 3) return false;
  const salt = fromBase64Url_(parts[1]);
  const expected = parts[2];
  const keyMat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMat, 256);
  const actual = toBase64Url_(new Uint8Array(bits));
  return timingSafeEqual_(actual, expected);
}

async function createSessionToken(userId, env) {
  const secret = String(env.SESSION_SECRET || 'SIRANCANG-AI-CF-D1-DEFAULT-SECRET-2026');
  const payload = {
    uid: userId,
    exp: Date.now() + 14 * 86400000
  };
  const payloadB64 = toBase64Url_(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  return `${payloadB64}.${toBase64Url_(new Uint8Array(sig))}`;
}

async function verifySessionToken(token, env) {
  if (!token || !token.includes('.')) return null;
  const [payloadB64, sigB64] = token.split('.');
  const secret = String(env.SESSION_SECRET || 'SIRANCANG-AI-CF-D1-DEFAULT-SECRET-2026');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payloadB64));
  if (!timingSafeEqual_(toBase64Url_(new Uint8Array(sig)), sigB64)) return null;
  try {
    const data = JSON.parse(new TextDecoder().decode(fromBase64Url_(payloadB64)));
    if (!data || !data.uid || Date.now() > Number(data.exp)) return null;
    return Number(data.uid);
  } catch (e) {
    return null;
  }
}

async function getAuthenticatedUser(request, env) {
  let token = '';
  const authHeader = request.headers.get('Authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }
  if (!token) {
    const cookie = request.headers.get('Cookie') || '';
    const m = cookie.match(/(?:^|;\s*)sirancang_session=([^;]+)/);
    if (m) token = decodeURIComponent(m[1]);
  }
  if (!token) return null;
  const uid = await verifySessionToken(token, env);
  if (!uid) return null;
  return await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(uid).first();
}

function evaluateAccess(user, settings) {
  if (!user) return { hasAccess: false, reason: 'unauthenticated', expired: false };
  if (user.role === 'admin') return { hasAccess: true, reason: 'admin', expired: false };
  if (settings.paywall_enabled !== '1') return { hasAccess: true, reason: 'free_mode', expired: false };
  if (user.access_status === 'active') {
    if (!user.access_expires_at) return { hasAccess: true, reason: 'lifetime', expired: false };
    const expMs = Date.parse(user.access_expires_at);
    if (!isNaN(expMs) && expMs > Date.now()) return { hasAccess: true, reason: 'active', expired: false };
    return { hasAccess: false, reason: 'expired', expired: true };
  }
  return { hasAccess: false, reason: user.access_status || 'unpaid', expired: false };
}

async function buildAuthState(db, user, settings) {
  const access = evaluateAccess(user, settings);
  const latestPayment = await db.prepare(
    'SELECT id, method, amount, sender_name, reference_note, status, admin_note, created_at, reviewed_at FROM payments WHERE user_id = ? ORDER BY id DESC LIMIT 1'
  ).bind(user.id).first();

  return {
    authenticated: true,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      accessStatus: access.expired ? 'expired' : user.access_status,
      accessExpiresAt: user.access_expires_at,
      createdAt: user.created_at
    },
    hasAccess: access.hasAccess,
    accessReason: access.reason,
    latestPayment: latestPayment || null,
    config: toPublicConfig(settings)
  };
}

function buildSessionCookie(token, isHttps) {
  return `sirancang_session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${14 * 86400}${isHttps ? '; Secure' : ''}`;
}
function clearSessionCookie(isHttps) {
  return `sirancang_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? '; Secure' : ''}`;
}

// =====================================================================================
// 4. D1 RAB HELPERS
// =====================================================================================
async function seedDefaultRabForUser(db, userId) {
  const existing = await db.prepare('SELECT COUNT(*) AS cnt FROM rab_items WHERE user_id = ?').bind(userId).first();
  if (existing && Number(existing.cnt) > 0) return;
  const stmts = DEFAULT_RAB.map((r, idx) =>
    db.prepare(
      `INSERT INTO rab_items (user_id, item_code, kategori, uraian, satuan, volume, harga_satuan, minggu_mulai, minggu_selesai, warna, sort_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).bind(userId, r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], idx + 1)
  );
  await db.batch(stmts);
}

async function getRabPayloadForUser(db, user) {
  await seedDefaultRabForUser(db, user.id);
  const { results } = await db.prepare(
    'SELECT * FROM rab_items WHERE user_id = ? ORDER BY sort_order ASC, id ASC'
  ).bind(user.id).all();

  const items = (results || []).map((r, idx) => normalizeItem_({
    id: r.item_code,
    kategori: r.kategori,
    uraian: r.uraian,
    satuan: r.satuan,
    volume: r.volume,
    hargaSatuan: r.harga_satuan,
    mingguMulai: r.minggu_mulai,
    mingguSelesai: r.minggu_selesai,
    warna: r.warna
  }, idx + 2));

  const totals = computeTotals_(items);
  const auditRow = await db.prepare('SELECT audit_json FROM ai_audits WHERE user_id = ?').bind(user.id).first();
  let aiAudit = null;
  if (auditRow && auditRow.audit_json) {
    try { aiAudit = JSON.parse(auditRow.audit_json); } catch (e) { aiAudit = null; }
  }

  return {
    success: true,
    appName: 'SIRANCANG-AI',
    spreadsheetName: `Cloudflare D1 (${user.name})`,
    spreadsheetUrl: '',
    sheetName: 'rab_items (D1 SQLite)',
    items,
    totalBiaya: totals.total,
    maxMinggu: totals.maxMinggu,
    jumlahItem: items.length,
    syncedAt: formatWibNow_('dd/MM/yyyy HH:mm:ss'),
    aiAudit
  };
}

// =====================================================================================
// 5. GEMINI AI CLIENT
// =====================================================================================
async function callGemini_(apiKey, rawText, settings, db) {
  const configured = sanitizeModelId_(settings.gemini_model) || GEMINI_DEFAULT_MODEL;
  const fallbackChain = [configured, 'gemini-2.5-flash', 'gemini-2.0-flash'];
  const tried = {};
  let model = configured;
  let useThinking = true;

  for (let attempt = 0; attempt < 4; attempt++) {
    tried[model] = true;
    const res = await fetch(`${GEMINI_API_BASE}${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify(buildGeminiRequest_(model, rawText, useThinking))
    });
    const code = res.status;
    const raw = await res.text();

    if (code === 200) {
      if (model !== configured) {
        await db.prepare(
          'INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
        ).bind('gemini_model', model, new Date().toISOString()).run();
      }
      return { data: parseGeminiResponse_(raw), model, switchedFrom: model !== configured ? configured : '' };
    }

    const msg = extractGeminiError_(raw);
    if (code === 404 || /no longer available|not found|deprecated|not supported for generateContent/i.test(msg)) {
      const suggested = (msg.match(/models\/[a-z0-9][a-z0-9.\-]*/gi) || [])
        .map(s => sanitizeModelId_(s))
        .filter(m => m && !tried[m])[0];
      const next = suggested || fallbackChain.find(m => m && !tried[m]) || '';
      if (next) { model = next; continue; }
    }
    if (code === 400 && useThinking && /thinking/i.test(msg)) {
      useThinking = false;
      continue;
    }
    throw new Error(`Gemini API error (${code}, model ${model}): ${msg}`);
  }
  throw new Error(`Gemini API: tidak ada model yang dapat dipakai (dicoba: ${Object.keys(tried).join(', ')}).`);
}

function buildGeminiRequest_(model, rawText, useThinking) {
  const major = Number((/^gemini-(\d+)/.exec(model) || [])[1] || 0);
  const generationConfig = {
    responseMimeType: 'application/json',
    responseSchema: GEMINI_RESPONSE_SCHEMA,
    maxOutputTokens: 16384
  };
  if (major < 3) generationConfig.temperature = 0.2;
  if (useThinking && major >= 2) {
    generationConfig.thinkingConfig = major >= 3 ? { thinkingLevel: 'low' } : { thinkingBudget: 1024 };
  }
  return {
    systemInstruction: { parts: [{ text: GEMINI_SYSTEM_INSTRUCTION }] },
    contents: [{
      role: 'user',
      parts: [{ text: 'Analisis teks RAB berikut, urai menjadi item terstruktur, susun jadwal 4D dan audit anomalinya.\n\n=== TEKS RAB MENTAH ===\n' + rawText }]
    }],
    generationConfig
  };
}

function extractGeminiError_(raw) {
  try { return JSON.parse(raw).error.message || raw.substring(0, 300); } catch (e) { return String(raw || '').substring(0, 300); }
}

function sanitizeModelId_(s) {
  const id = String(s || '').trim().replace(/^models\//i, '').replace(/\.+$/, '');
  return /^[a-z0-9][a-z0-9.\-]{1,62}$/i.test(id) ? id : '';
}

function parseGeminiResponse_(raw) {
  const json = JSON.parse(raw);
  const cand = json.candidates && json.candidates[0];
  if (!cand || !cand.content || !cand.content.parts) {
    const reason = (json.promptFeedback && json.promptFeedback.blockReason) || (cand && cand.finishReason) || 'respon kosong';
    throw new Error(`Gemini tidak mengembalikan hasil (${reason}).`);
  }
  const out = cand.content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
  if (cand.finishReason === 'MAX_TOKENS') {
    throw new Error('Respon Gemini terpotong (MAX_TOKENS). Kurangi jumlah baris RAB per proses.');
  }
  return parseJsonLoose_(out);
}

function parseJsonLoose_(text) {
  const s = String(text || '').trim();
  try {
    return JSON.parse(s);
  } catch (e) {
    const cleaned = s.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) return JSON.parse(cleaned.substring(start, end + 1));
    throw new Error('Format JSON dari Gemini tidak valid.');
  }
}

function aiItemsToRows_(aiItems) {
  const counters = {};
  const used = {};
  const colorIndex = {};
  const rows = [];
  (Array.isArray(aiItems) ? aiItems : []).slice(0, 150).forEach(raw => {
    if (!raw) return;
    const uraian = String(raw.uraian || raw.uraian_pekerjaan || '').trim();
    if (!uraian) return;
    const kategori = normalizeKategori_(raw.kategori_3d || raw.kategori);
    const volume = Math.max(0, toNumber_(raw.volume, 0));
    let harga = Math.max(0, toNumber_(raw.harga_satuan, 0));
    if (!harga && volume > 0 && raw.jumlah_harga) harga = Math.max(0, toNumber_(raw.jumlah_harga, 0) / volume);
    const mulai = Math.max(1, Math.round(toNumber_(raw.minggu_mulai, 1)));
    const selesai = Math.max(mulai, Math.round(toNumber_(raw.minggu_selesai, mulai)));

    let id = String(raw.id || '').trim().toUpperCase().replace(/\s+/g, '-').substring(0, 16);
    if (!id || used[id]) {
      do {
        counters[kategori] = (counters[kategori] || 0) + 1;
        id = `${KATEGORI_PREFIX[kategori]}-${('0' + counters[kategori]).slice(-2)}`;
      } while (used[id]);
    }
    used[id] = true;

    colorIndex[kategori] = (colorIndex[kategori] || 0) + 1;
    const warna = shadeHex_(KATEGORI_WARNA[kategori], (colorIndex[kategori] - 1) * 0.14);

    rows.push([
      id, kategori, uraian.substring(0, 300), String(raw.satuan || 'ls').trim().substring(0, 20),
      round_(volume, 4), Math.round(harga), mulai, selesai, warna
    ]);
  });
  return rows;
}

function sanitizeAnomali_(arr) {
  const levels = ['critical', 'warning', 'info'];
  return (Array.isArray(arr) ? arr : []).slice(0, 12).map(a => {
    a = a || {};
    const level = String(a.level || '').toLowerCase();
    return {
      level: levels.indexOf(level) >= 0 ? level : 'info',
      itemTerkait: String(a.item_terkait || a.itemTerkait || '').substring(0, 80),
      judul: String(a.judul || 'Catatan audit').substring(0, 140),
      deskripsi: String(a.deskripsi || '').substring(0, 500),
      rekomendasi: String(a.rekomendasi || '').substring(0, 300)
    };
  });
}

// =====================================================================================
// 6. GENERATOR LAPORAN RESMI A4 (HTML PRINT-TO-PDF)
// =====================================================================================
function buildReportHtml_(d) {
  const e = escapeHtml_;
  const weeks = [];
  for (let w = 1; w <= d.maxWeek; w++) weeks.push(w);
  const activeCol = Math.max(1, Math.ceil(d.week));
  const smallWeekFont = d.maxWeek > 18 ? '5.5pt' : '6.5pt';

  const rabRows = d.items.map((it, i) =>
    `<tr><td class="c">${i + 1}</td>` +
    `<td><b>${e(it.uraian)}</b><br><span class="muted">${e(it.id)} · ${e(KATEGORI_LABEL[it.kategori])}</span></td>` +
    `<td class="r">${formatNumId_(it.volume, 2)}</td><td class="c">${e(it.satuan)}</td>` +
    `<td class="r">${formatNumId_(it.hargaSatuan, 0)}</td><td class="r">${formatNumId_(it.subtotal, 0)}</td>` +
    `<td class="r">${formatNumId_(it.bobot, 2)}</td><td class="c">M${it.mingguMulai}–M${it.mingguSelesai}</td>` +
    `<td class="r">${formatNumId_(it.progress * 100, 1)}</td><td class="r">${formatNumId_(it.serapan, 0)}</td></tr>`
  ).join('');

  const weeklyPlan = weeks.map(() => 0);
  const scheduleRows = d.items.map((it, i) => {
    const dur = it.mingguSelesai - it.mingguMulai + 1;
    const perWeek = it.bobot / dur;
    const cells = weeks.map((w, wi) => {
      const active = w >= it.mingguMulai && w <= it.mingguSelesai;
      if (active) weeklyPlan[wi] += perWeek;
      const border = w === activeCol ? 'border-left:1.5pt solid #F59E0B;border-right:1.5pt solid #F59E0B;' : '';
      return active
        ? `<td class="wk" style="background:${it.warna};color:${contrastText_(it.warna)};${border}">${formatNumId_(perWeek, 2)}</td>`
        : `<td class="wk" style="${border}"></td>`;
    }).join('');
    return `<tr><td class="c">${i + 1}</td><td>${e(truncate_(it.uraian, 42))}</td><td class="r">${formatNumId_(it.bobot, 2)}</td>${cells}</tr>`;
  }).join('');

  let cum = 0;
  const weeklyCells = weeklyPlan.map((v, wi) => {
    const border = weeks[wi] === activeCol ? 'border-left:1.5pt solid #F59E0B;border-right:1.5pt solid #F59E0B;' : '';
    return `<td class="wk" style="${border}">${formatNumId_(v, 2)}</td>`;
  }).join('');
  const cumCells = weeklyPlan.map((v, wi) => {
    cum += v;
    const border = weeks[wi] === activeCol ? 'border-left:1.5pt solid #F59E0B;border-right:1.5pt solid #F59E0B;' : '';
    return `<td class="wk" style="font-weight:bold;${border}">${formatNumId_(Math.min(cum, 100), 2)}</td>`;
  }).join('');
  const weekHeader = weeks.map(w => {
    const style = w === activeCol ? ' style="background:#F59E0B;color:#0F172A;"' : '';
    return `<th class="wk"${style}>${w}</th>`;
  }).join('');

  const levelLabel = { critical: 'KRITIS', warning: 'PERINGATAN', info: 'INFO' };
  const levelColor = { critical: '#B91C1C', warning: '#B45309', info: '#0369A1' };
  const auditRows = d.anomalies.map((a, i) =>
    `<tr><td class="c">${i + 1}</td><td class="c"><b style="color:${levelColor[a.level]}">${levelLabel[a.level]}</b></td>` +
    `<td><b>${e(a.judul)}</b><br>${e(a.deskripsi)}</td><td class="c">${e(a.sumber)}</td></tr>`
  ).join('');

  const css = [
    '@page { size: A4 portrait; margin: 14mm 12mm 14mm 12mm; }',
    'body { font-family: Arial, Helvetica, sans-serif; font-size: 8.5pt; color: #0F172A; margin: 0; background: #fff; }',
    '.print-bar { position: sticky; top: 0; background: #0F172A; color: #fff; padding: 10px 16px; display: flex; justify-content: space-between; align-items: center; gap: 12px; z-index: 99; }',
    '.print-bar button { background: #0EA5E9; color: #fff; border: 0; padding: 8px 16px; border-radius: 8px; font-weight: bold; cursor: pointer; font-size: 13px; }',
    '.sheet-page { max-width: 210mm; margin: 14px auto; padding: 12mm; background: #fff; box-shadow: 0 4px 24px rgba(0,0,0,0.12); }',
    '@media print { .print-bar { display: none !important; } .sheet-page { max-width: none; margin: 0; padding: 0; box-shadow: none; } }',
    'table { border-collapse: collapse; width: 100%; }',
    '.kop td { vertical-align: middle; }',
    '.logo { width: 54px; height: 54px; background: #0F172A; color: #22D3EE; font-size: 20pt; font-weight: bold; text-align: center; line-height: 54px; border: 2px solid #06B6D4; }',
    '.kop-title { font-size: 11.5pt; font-weight: bold; letter-spacing: 0.3pt; color: #0F172A; }',
    '.kop-sub { font-size: 7.5pt; color: #475569; }',
    '.kop-line { border-bottom: 3px double #0F172A; height: 4px; }',
    '.doc-title { text-align: center; font-size: 11pt; font-weight: bold; margin: 10px 0 2px 0; text-decoration: underline; }',
    '.doc-no { text-align: center; font-size: 8pt; color: #334155; margin-bottom: 8px; }',
    'h3 { font-size: 9pt; background: #0F172A; color: #FFFFFF; padding: 4px 6px; margin: 12px 0 5px 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    '.meta td { border: 0.6pt solid #94A3B8; padding: 4px 6px; }',
    '.meta td.k { background: #F1F5F9; font-weight: bold; width: 30%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    '.grid th { background: #E2E8F0; border: 0.6pt solid #64748B; padding: 3px; font-size: 7.5pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }',
    '.grid td { border: 0.6pt solid #94A3B8; padding: 3px 4px; font-size: 7.5pt; vertical-align: top; }',
    '.grid tfoot td { background: #F1F5F9; font-weight: bold; }',
    '.c { text-align: center; } .r { text-align: right; } .muted { color: #64748B; font-size: 6.5pt; }',
    `.wk { font-size: ${smallWeekFont}; text-align: center; padding: 2px 1px !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }`,
    '.vis td { border: 0.6pt solid #94A3B8; padding: 5px; text-align: center; vertical-align: top; width: 50%; }',
    '.vis .cap { font-size: 7.5pt; font-weight: bold; background: #F1F5F9; }',
    '.vis img { max-width: 100%; height: auto; }',
    '.ttd td { text-align: center; vertical-align: top; padding: 4px; width: 50%; font-size: 8.5pt; }',
    '.foot { margin-top: 14px; font-size: 6.5pt; color: #64748B; border-top: 0.6pt solid #CBD5E1; padding-top: 4px; }',
    '.pb { page-break-before: always; }'
  ].join('\n');

  return `<!DOCTYPE html><html lang="id"><head><meta charset="UTF-8"><title>${e(d.docNo)} — Laporan SIRANCANG-AI</title><style>${css}</style></head><body>` +
    `<div class="print-bar"><div><b>📄 Laporan Resmi A4 SIRANCANG-AI</b> — Pilih <i>Save as PDF / Simpan sebagai PDF</i> pada dialog cetak</div><button onclick="window.print()">🖨️ Cetak / Simpan PDF</button></div>` +
    `<div class="sheet-page">` +
    `<table class="kop"><tr><td style="width:62px;"><div class="logo">4D</div></td><td style="padding-left:10px;">` +
    `<div class="kop-title">SIRANCANG-AI — SISTEM INFORMASI RENCANA ANGGARAN &amp; RANCANG BANGUN 4D BERBASIS AI</div>` +
    `<div class="kop-sub">Platform Simulasi Konstruksi 4D (3D + Waktu / Kurva S) &amp; 5D (Biaya + AHSP) • Cloudflare Workers + D1 SQLite &amp; Gemini AI</div>` +
    `</td></tr></table><div class="kop-line"></div>` +
    `<div class="doc-title">LAPORAN SIMULASI KONSTRUKSI 4D &amp; RENCANA ANGGARAN BIAYA 5D</div>` +
    `<div class="doc-no">Nomor: ${e(d.docNo)} &nbsp;|&nbsp; Tanggal: ${e(d.tanggal)}, ${e(d.waktu)}</div>` +
    `<h3>A. INFORMASI PROYEK &amp; STATUS SIMULASI</h3><table class="meta">` +
    `<tr><td class="k">Sumber Database</td><td>${e(d.spreadsheetName)} › <b>${e(d.sheetName)}</b> (${d.items.length} item pekerjaan)</td></tr>` +
    `<tr><td class="k">Dimensi Estimasi AI (P × L × T)</td><td>${e(d.dimsText)}</td></tr>` +
    `<tr><td class="k">Status Timeline 4D</td><td>Minggu ke-<b>${formatNumId_(d.week, 1)}</b> dari ${d.maxWeek} minggu (${formatNumId_(d.week / d.maxWeek * 100, 1)}% waktu pelaksanaan) • Fase aktif: ${e(d.faseAktif)}</td></tr>` +
    `<tr><td class="k">Serapan Anggaran (Rencana)</td><td><b>${formatRupiah_(d.serapan)}</b> — ${formatNumId_(d.serapanPct, 2)}% dari total RAB</td></tr>` +
    `<tr><td class="k">Total RAB</td><td><b>${formatRupiah_(d.total)}</b><br><i>Terbilang: ${e(terbilangRupiah_(d.total))}</i></td></tr>` +
    `<tr><td class="k">Status Data</td><td>${e(d.syncStatus)}</td></tr>` +
    `<tr><td class="k">Dicetak oleh</td><td>${e(d.printedBy)}</td></tr></table>` +
    `<h3>B. VISUALISASI 4D — MODEL KONSTRUKSI 3D &amp; KURVA S RENCANA</h3><table class="vis"><tr>` +
    `<td class="cap">Gambar 1. Tangkapan Layar Konstruksi 3D<br>(Minggu ke-${formatNumId_(d.week, 1)} • Tampak ${e(d.cameraView)})</td>` +
    `<td class="cap">Gambar 2. Grafik Kurva S Rencana<br>(Garis putus jingga = minggu aktif)</td></tr><tr>` +
    `<td><img src="${d.img3D}" width="330"></td><td><img src="${d.imgChart}" width="330"></td></tr></table>` +
    `<div class="pb"></div><h3>C. RINCIAN ANGGARAN BIAYA (5D BIM) &amp; JADWAL PELAKSANAAN</h3>` +
    `<table class="grid"><thead><tr><th style="width:4%">No</th><th>Uraian Pekerjaan</th><th style="width:7%">Volume</th><th style="width:5%">Sat</th>` +
    `<th style="width:11%">Harga Satuan (Rp)</th><th style="width:12%">Jumlah Harga (Rp)</th><th style="width:6%">Bobot (%)</th>` +
    `<th style="width:8%">Jadwal</th><th style="width:7%">Progres (%)</th><th style="width:11%">Nilai Serapan (Rp)</th></tr></thead>` +
    `<tbody>${rabRows}</tbody><tfoot><tr><td colspan="5" class="r">JUMLAH TOTAL RAB</td><td class="r">${formatNumId_(d.total, 0)}</td>` +
    `<td class="r">100,00</td><td class="c">${d.maxWeek} mgg</td><td class="r">${formatNumId_(d.serapanPct, 2)}</td><td class="r">${formatNumId_(d.serapan, 0)}</td></tr></tfoot></table>` +
    `<h3>C.2 TIME SCHEDULE &amp; BOBOT RENCANA MINGGUAN (%)</h3>` +
    `<table class="grid"><thead><tr><th style="width:4%">No</th><th style="width:26%">Uraian</th><th style="width:6%">Bobot</th>${weekHeader}</tr></thead>` +
    `<tbody>${scheduleRows}</tbody><tfoot><tr><td colspan="3" class="r">Rencana Mingguan (%)</td>${weeklyCells}</tr>` +
    `<tr><td colspan="3" class="r">Kumulatif Rencana / Kurva S (%)</td>${cumCells}</tr></tfoot></table>` +
    (auditRows ? `<h3>D. CATATAN AUDIT ANOMALI TEKNIS SIRANCANG-AI</h3><table class="grid"><thead><tr><th style="width:4%">No</th><th style="width:12%">Level</th><th>Temuan &amp; Deskripsi</th><th style="width:14%">Sumber</th></tr></thead><tbody>${auditRows}</tbody></table>` : '') +
    `<h3>${auditRows ? 'E' : 'D'}. LEMBAR PENGESAHAN</h3><table class="ttd"><tr>` +
    `<td>Mengetahui / Menyetujui,<br><b>Pejabat Pembuat Komitmen (PPK)</b><br><br><br><br><br><br><b><u>(..........................................................)</u></b><br>NIP. ..........................................</td>` +
    `<td>.........................., ${e(d.tanggal)}<br>Disusun oleh,<br><b>Tim Teknis Perencana</b><br><br><br><br><br><br><b><u>(..........................................................)</u></b><br>NIP/NIK. ..........................................</td>` +
    `</tr></table>` +
    `<div class="foot">Dokumen ini dihasilkan otomatis oleh SIRANCANG-AI pada ${e(d.tanggal)} pukul ${e(d.waktu)}. Estimasi dimensi, jadwal &amp; koefisien AHSP bersifat indikatif dan wajib diverifikasi oleh tenaga ahli bersertifikat sebelum digunakan sebagai dokumen kontrak.</div>` +
    `</div></body></html>`;
}

// =====================================================================================
// 7. UTILITAS UMUM
// =====================================================================================
function jsonRes(obj, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }, extraHeaders)
  });
}

async function readJson(request) {
  try { return await request.json(); } catch (e) { return {}; }
}

function toBase64Url_(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url_(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return arr;
}

function timingSafeEqual_(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function maskKey_(k) {
  if (!k) return '';
  if (k.length <= 8) return '••••••••';
  return k.slice(0, 4) + '••••••••' + k.slice(-4);
}

function normalizeItem_(o, row) {
  const kategori = normalizeKategori_(o.kategori);
  const mulai = Math.max(1, Math.round(toNumber_(o.mingguMulai, 1)));
  const selesai = Math.max(mulai, Math.round(toNumber_(o.mingguSelesai, mulai)));
  return {
    row: Number(row) || 0,
    id: String(o.id || '').trim() || `${KATEGORI_PREFIX[kategori]}-${row}`,
    kategori,
    uraian: String(o.uraian || '').trim() || '(Tanpa uraian)',
    satuan: String(o.satuan || '').trim(),
    volume: round_(Math.max(0, toNumber_(o.volume, 0)), 4),
    hargaSatuan: round_(Math.max(0, toNumber_(o.hargaSatuan, 0)), 2),
    mingguMulai: mulai,
    mingguSelesai: selesai,
    warna: normalizeHex_(o.warna, KATEGORI_WARNA[kategori]),
    subtotal: 0,
    bobot: 0
  };
}

function computeTotals_(items) {
  let total = 0;
  let maxMinggu = 1;
  items.forEach(it => {
    it.subtotal = round_(it.volume * it.hargaSatuan, 2);
    total += it.subtotal;
    maxMinggu = Math.max(maxMinggu, it.mingguSelesai);
  });
  items.forEach(it => {
    it.bobot = total > 0 ? round_((it.subtotal / total) * 100, 4) : 0;
  });
  return { total: round_(total, 2), maxMinggu };
}

function progressAt_(it, week) {
  const start = it.mingguMulai - 1;
  const dur = Math.max(1, it.mingguSelesai - it.mingguMulai + 1);
  if (week <= start) return 0;
  if (week >= it.mingguSelesai) return 1;
  return Math.min(1, Math.max(0, (week - start) / dur));
}

function sanitizeDataUrl_(s) {
  if (typeof s !== 'string') return '';
  const m = s.match(/^data:image\/(png|jpeg);base64,/);
  if (!m) return '';
  const body = s.substring(m[0].length);
  if (!body || /[^A-Za-z0-9+/=]/.test(body)) return '';
  return s;
}

function sanitizeProofDataUrl_(s) {
  if (typeof s !== 'string') return '';
  const m = s.match(/^data:image\/(png|jpeg|jpg|webp);base64,/);
  if (!m) return '';
  const body = s.substring(m[0].length);
  if (!body || /[^A-Za-z0-9+/=]/.test(body)) return '';
  return s;
}

function sanitizeReportAnomalies_(arr) {
  const levels = ['critical', 'warning', 'info'];
  return (Array.isArray(arr) ? arr : []).slice(0, 12)
    .filter(a => a && levels.indexOf(String(a.level)) >= 0)
    .map(a => ({
      level: String(a.level),
      judul: String(a.judul || '').substring(0, 140),
      deskripsi: String(a.deskripsi || '').substring(0, 400),
      sumber: String(a.sumber || 'SIRANCANG-AI').substring(0, 30)
    }));
}

function normalizeKategori_(v) {
  const s = String(v || '').toLowerCase().trim().replace(/[\s\-]+/g, '_');
  if (KATEGORI_3D.indexOf(s) >= 0) return s;
  if (/pondasi|fondasi|galian|urug/.test(s)) return 'pondasi';
  if (/sloof|lantai_kerja/.test(s)) return 'sloof';
  if (/kolom|ring/.test(s)) return 'kolom';
  if (/dinding|bata|plester|aci|cat/.test(s)) return 'dinding';
  if (/kusen|pintu|jendela|kaca/.test(s)) return 'kusen';
  if (/atap|genteng|rangka/.test(s)) return 'atap';
  if (/lantai|finishing|keramik|granit|halaman|taman/.test(s)) return 'lantai_finishing';
  return 'lainnya';
}

function toNumber_(v, fallback) {
  if (typeof v === 'number') return isFinite(v) ? v : fallback;
  if (v === null || v === undefined) return fallback;
  let s = String(v).trim().replace(/rp\.?/i, '').replace(/\s/g, '');
  if (!s) return fallback;
  const hasDot = s.indexOf('.') >= 0;
  const hasComma = s.indexOf(',') >= 0;
  if (hasDot && hasComma) {
    s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (hasComma) {
    s = /^-?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  } else if (hasDot && /^-?\d{1,3}(\.\d{3})+$/.test(s)) {
    s = s.replace(/\./g, '');
  }
  const n = parseFloat(s.replace(/[^0-9.\-]/g, ''));
  return isFinite(n) ? n : fallback;
}

function round_(n, d) {
  const f = Math.pow(10, d || 0);
  return Math.round((Number(n) || 0) * f) / f;
}

function normalizeHex_(v, fallback) {
  let s = String(v || '').trim();
  if (/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) s = '#' + s;
  if (/^#[0-9a-f]{3}$/i.test(s)) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  return /^#[0-9a-f]{6}$/i.test(s) ? s.toUpperCase() : (fallback || '#22D3EE');
}

function contrastText_(hex) {
  const h = normalizeHex_(hex, '#FFFFFF');
  const r = parseInt(h.substr(1, 2), 16);
  const g = parseInt(h.substr(3, 2), 16);
  const b = parseInt(h.substr(5, 2), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6 ? '#0F172A' : '#FFFFFF';
}

function shadeHex_(hex, amt) {
  const h = normalizeHex_(hex, '#22D3EE');
  const a = Math.min(Math.max(amt || 0, 0), 0.7);
  const ch = [1, 3, 5].map(i => {
    const c = parseInt(h.substr(i, 2), 16);
    const v = Math.round(c + (255 - c) * a);
    return ('0' + v.toString(16)).slice(-2);
  });
  return ('#' + ch.join('')).toUpperCase();
}

function formatNumId_(n, d) {
  const num = Number(n) || 0;
  const fixed = Math.abs(num).toFixed(d || 0).split('.');
  const intPart = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (num < 0 ? '-' : '') + intPart + (fixed[1] ? ',' + fixed[1] : '');
}

function formatRupiah_(n) {
  return 'Rp ' + formatNumId_(Math.round(Number(n) || 0), 0);
}

function getWibParts_() {
  const d = new Date(Date.now() + 7 * 3600000);
  const p = n => String(n).padStart(2, '0');
  return {
    yyyy: String(d.getUTCFullYear()),
    MM: p(d.getUTCMonth() + 1),
    dd: p(d.getUTCDate()),
    HH: p(d.getUTCHours()),
    mm: p(d.getUTCMinutes()),
    ss: p(d.getUTCSeconds())
  };
}

function formatWibNow_(pattern) {
  const w = getWibParts_();
  return pattern
    .replace('yyyy', w.yyyy)
    .replace('MM', w.MM)
    .replace('dd', w.dd)
    .replace('HH', w.HH)
    .replace('mm', w.mm)
    .replace('ss', w.ss);
}

function escapeHtml_(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function truncate_(s, n) {
  s = String(s || '');
  return s.length > n ? s.substring(0, n - 1) + '…' : s;
}

function terbilangRupiah_(n) {
  const v = Math.floor(Math.abs(Number(n) || 0));
  if (v === 0) return 'Nol rupiah';
  const words = terbilang_(v).replace(/\s+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1) + ' rupiah';
}

function terbilang_(n) {
  const s = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
  if (n < 12) return s[n];
  if (n < 20) return terbilang_(n - 10) + ' belas';
  if (n < 100) return terbilang_(Math.floor(n / 10)) + ' puluh ' + terbilang_(n % 10);
  if (n < 200) return 'seratus ' + terbilang_(n - 100);
  if (n < 1000) return terbilang_(Math.floor(n / 100)) + ' ratus ' + terbilang_(n % 100);
  if (n < 2000) return 'seribu ' + terbilang_(n - 1000);
  if (n < 1e6) return terbilang_(Math.floor(n / 1000)) + ' ribu ' + terbilang_(n % 1000);
  if (n < 1e9) return terbilang_(Math.floor(n / 1e6)) + ' juta ' + terbilang_(n % 1e6);
  if (n < 1e12) return terbilang_(Math.floor(n / 1e9)) + ' miliar ' + terbilang_(n % 1e9);
  if (n < 1e15) return terbilang_(Math.floor(n / 1e12)) + ' triliun ' + terbilang_(n % 1e12);
  return String(n);
}
