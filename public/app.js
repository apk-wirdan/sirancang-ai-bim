'use strict';
/* =====================================================================================
 * SIRANCANG-AI — Javascript.html (Edisi SketchUp Pro + Interior & Exterior Studio)
 * Client Engine: Three.js 3D/4D • Interior Furniture & Lighting • Exterior & Characters
 *                Biaya 5D & AHSP SNI • Kurva S (Chart.js) • Gemini AI • PDF Google Drive
 * ===================================================================================== */

// ─────────────────────────────────────────────────────────────────────────────────────
// 1. KONFIGURASI, KONSTANTA & STATE GLOBAL
// ─────────────────────────────────────────────────────────────────────────────────────
const HAS_GAS = true; // Cloudflare Workers + D1 SQLite API

const CATEGORY_ORDER = ['pondasi', 'sloof', 'kolom', 'dinding', 'kusen', 'atap', 'lantai_finishing', 'lainnya'];
const STRUCTURAL_CATEGORIES = CATEGORY_ORDER.slice(0, 7);
const CATEGORY_META = {
  pondasi: { label: 'Pondasi Batu Kali', icon: '🪨' },
  sloof: { label: 'Sloof & Lantai Kerja', icon: '🧱' },
  kolom: { label: 'Kolom & Ring Balok', icon: '🏛️' },
  dinding: { label: 'Dinding & Fasad', icon: '🧱' },
  kusen: { label: 'Kusen Pintu & Jendela', icon: '🚪' },
  atap: { label: 'Struktur Atap & Genteng', icon: '🏠' },
  lantai_finishing: { label: 'Lantai, Interior & Taman', icon: '🛋️' },
  lainnya: { label: 'Pekerjaan Lainnya (non-3D)', icon: '🧰' }
};
const DEFAULT_COLORS = {
  pondasi: '#A16207', sloof: '#94A3B8', kolom: '#64748B', dinding: '#EA580C',
  kusen: '#92400E', atap: '#B91C1C', lantai_finishing: '#E2E8F0', lainnya: '#22D3EE'
};
const SKETCHUP_PALETTE = {
  pondasi: '#8C7A6B',
  sloof: '#94A3B8',
  kolom: '#CBD5E1',
  dindingExt: '#F7F5F0',
  dindingInt: '#EFECE6',
  dindingAccent: '#475569',
  plint: '#334155',
  kusen: '#6D3B1A',
  daunPintu: '#854D27',
  atap: '#B43E24',
  nokAtap: '#7C2D12',
  lisplang: '#F8FAFC',
  lantai: '#F8FAFC'
};

const ELEV = { PONDASI_TOP: 0.6, FLOOR: 0.8 };
const SAK_SEMEN_KG = 50;
const WEEKS_PER_SECOND = 0.75;
const CAMERA_LABEL = { iso: 'Isometrik', atas: 'Atas', depan: 'Depan', interior: 'Interior' };

const DEMO_ROWS = [
  ['P-01', 'pondasi', 'Pasangan Pondasi Batu Kali 1PC:4PS (Keliling & Tengah)', 'm3', 18.5, 1150000, 1, 2, '#A16207'],
  ['S-01', 'sloof', 'Beton Bertulang Sloof 15/20 cm K-225 + Lantai Kerja', 'm3', 1.47, 4850000, 2, 3, '#94A3B8'],
  ['K-01', 'kolom', 'Beton Bertulang Kolom Struktur 20/20 cm K-225 (9 Titik)', 'm3', 1.26, 5250000, 3, 5, '#64748B'],
  ['D-01', 'dinding', 'Pasangan Dinding Bata Merah 1PC:4PS + Plester & Acian', 'm2', 170, 265000, 4, 7, '#EA580C'],
  ['KS-01', 'kusen', 'Kusen Pintu & Jendela Kayu Kamper + Kaca 5 mm', 'm3', 0.85, 17500000, 6, 8, '#92400E'],
  ['A-01', 'atap', 'Rangka Atap Baja Ringan + Penutup Genteng Metal', 'm2', 118, 245000, 7, 9, '#B91C1C'],
  ['L-01', 'lantai_finishing', 'Lantai Granit 60x60, Furnitur Interior & Lanskap Taman', 'm2', 80, 325000, 9, 12, '#E2E8F0']
];
const DEMO_STORE = {
  items: DEMO_ROWS.map(r => ({
    id: r[0], kategori: r[1], uraian: r[2], satuan: r[3], volume: r[4],
    hargaSatuan: r[5], mingguMulai: r[6], mingguSelesai: r[7], warna: r[8]
  }))
};

const SAMPLE_RAB = [
  'RAB RUMAH TINGGAL TYPE 70 — 1 LANTAI (T.A. 2026)',
  'NO | URAIAN PEKERJAAN | VOL | SAT | HARGA SATUAN (Rp) | JUMLAH (Rp)',
  'I. PEKERJAAN PERSIAPAN',
  '1  Pembersihan lokasi & pasang bowplank            70     m2    25.000',
  'II. PEKERJAAN TANAH & PONDASI',
  '1  Galian tanah pondasi                            28,5   m3    95.000',
  '2  Urugan pasir bawah pondasi t=10cm               3,6    m3    285.000',
  '3  Pasangan pondasi batu kali 1PC:4PS              19,2   m3    1.175.000',
  'III. PEKERJAAN BETON BERTULANG',
  '1  Sloof beton 15/20 K-225                         1,45   m3    4.900.000',
  '2  Kolom struktur 20/20 K-225                      1,30   m3    5.300.000',
  '3  Ring balok 15/20                                1,40   m3    5.100.000',
  'IV. PEKERJAAN DINDING',
  '1  Pasangan bata merah 1PC:4PS                     165    m2    155.000',
  '2  Plesteran 1PC:4PS tebal 15 mm                   330    m2    65.000',
  '3  Acian semen                                     330    m2    35.000',
  '4  Pengecatan dinding interior & eksterior 2 lapis 980    m2    32.000',
  'V. PEKERJAAN KUSEN, PINTU & JENDELA',
  '1  Kusen aluminium 4" + kaca 5 mm                  48     m\'    285.000',
  '2  Daun pintu panel kayu + kunci                   5      unit  2.450.000',
  'VI. PEKERJAAN ATAP',
  '1  Rangka atap baja ringan C75                     115    m2    185.000',
  '2  Penutup atap genteng metal pasir                115    m2    95.000',
  'VII. PEKERJAAN LANTAI & HALAMAN',
  '1  Lantai granit 60x60                             72     m2    285.000',
  '2  Paving block halaman K-300                      30     m2    145.000',
  'VIII. PEKERJAAN MEP',
  '1  Instalasi listrik (titik lampu & stop kontak)   18     titik 385.000'
].join('\n');

const APP = {
  items: [],
  original: [],
  totalBiaya: 0,
  maxMinggu: 12,
  currentWeek: 0,
  serapan: 0,
  dims: { L: 10, W: 8, H: 3.4, A: 80, wallArea: 0, roofArea: 0, pondasiVol: 0, clampedH: false, source: 'default' },
  timeline: {},
  meta: {},
  aiAudit: null,
  ruleAudit: [],
  dirty: false,
  playing: false,
  speed: 1,
  busy: false,
  aiBusy: false,
  firstLoad: true,
  cameraView: 'iso',
  syncConfirmUntil: 0
};

/** Konfigurasi Studio Desain Interior & Eksterior */
const STUDIO = {
  cutawayInterior: false,      // Mode Belah Atap & Dinding Pendek (Dollhouse View)
  layoutPreset: 'A',           // 'A' (Standar Keluarga) | 'B' (Open-Space Modern)
  lightingMode: 'day',         // 'day' | 'sunset' | 'warm_indoor' | 'night'
  showLivingRoom: true,        // Sofa, Meja Tamu, Karpet, Kabinet TV
  showKitchenDining: true,     // Kitchen Set Lengkap, Kulkas, Meja Makan & Kursi
  showBedroom: true,           // Tempat Tidur, Lemari Pakaian (Wardrobe), Meja Rias/Kerja
  showBathroom: true,          // Kamar Mandi (Kloset, Shower, Wastafel)
  showCarportCar: true,        // Mobil SUV 3D & Kanopi Carport
  showExteriorFence: true,     // Pagar Besi Minimalis, Batu Alam & Gerbang Carport
  showVegetation: true,        // Pepohonan Rindang, Palem, Semak Bunga & Pot Tanaman
  showCharacters: true,        // Karakter Orang 3D Realistis (Arsitek & Pemilik Rumah)
  panelOpen: false
};

const ENGINE = {
  scene: null, camera: null, renderer: null, controls: null,
  raycaster: null, pointer: null, clock: null, sun: null, hemi: null, ambient: null,
  ground: null, grid: null,
  buildingGroup: null, helperGroup: null, roomLightGroup: null,
  catMeshes: {}, catMaterials: {}, pickables: [],
  exteriorWallMeshes: [],
  selectedCat: null, hoverCat: null, camTween: null,
  roofType: 'perisai',
  visualStyle: 'sketchup',
  textures: {},
  pointerDown: null, hoverPending: false, lastMoveEvent: null,
  ahspOpen: new Set()
};

let sCurveChart = null;

// ─────────────────────────────────────────────────────────────────────────────────────
// 2. UTILITAS
// ─────────────────────────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const NF_CACHE = {};

function toNum(v, fallback = 0) {
  if (typeof v === 'number') return isFinite(v) ? v : fallback;
  const n = parseFloat(String(v === undefined || v === null ? '' : v).replace(',', '.'));
  return isFinite(n) ? n : fallback;
}
function formatNum(n, d = 2) {
  const key = 'd' + d;
  if (!NF_CACHE[key]) NF_CACHE[key] = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 0, maximumFractionDigits: d });
  return NF_CACHE[key].format(n || 0);
}
function formatFixed(n, d = 2) {
  const key = 'f' + d;
  if (!NF_CACHE[key]) NF_CACHE[key] = new Intl.NumberFormat('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d });
  return NF_CACHE[key].format(n || 0);
}
function formatRp(n) { return 'Rp ' + formatNum(Math.round(n || 0), 0); }
function formatRpShort(n) {
  const v = Math.abs(n || 0);
  if (v >= 1e12) return 'Rp ' + formatFixed(n / 1e12, 2) + ' T';
  if (v >= 1e9) return 'Rp ' + formatFixed(n / 1e9, 2) + ' M';
  if (v >= 1e6) return 'Rp ' + formatFixed(n / 1e6, 1) + ' Jt';
  return formatRp(n);
}
function escapeHtml(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function normUnit(s) {
  return String(s || '').toLowerCase().replace(/\s+/g, '').replace('³', '3').replace('²', '2').replace(/[’`]/g, "'").replace(/^m1$/, "m'");
}
function itemEnd(it) { return Math.max(it.mingguMulai, it.mingguSelesai); }

function itemProgress(it, week) {
  const start = it.mingguMulai - 1;
  const end = itemEnd(it);
  const dur = end - it.mingguMulai + 1;
  if (week <= start) return 0;
  if (week >= end) return 1;
  return clamp((week - start) / dur, 0, 1);
}

function throttleTrailing(fn, ms) {
  let last = 0, timer = null;
  return function () {
    const now = performance.now();
    clearTimeout(timer);
    if (now - last >= ms) { last = now; fn(); }
    else timer = setTimeout(() => { last = performance.now(); fn(); }, ms - (now - last));
  };
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 3. KOMUNIKASI SERVER (google.script.run) + FALLBACK MODE DEMO
// ─────────────────────────────────────────────────────────────────────────────────────
async function callServer(fnName, ...args) {
  const headers = { 'Content-Type': 'application/json' };
  const token = localStorage.getItem('sirancang_token');
  if (token) headers['Authorization'] = 'Bearer ' + token;

  let url = '';
  let opts = { method: 'GET', headers, credentials: 'same-origin' };

  if (fnName === 'getRABDataFromSheet') {
    url = '/api/rab';
  } else if (fnName === 'updateRABDataToSheet') {
    url = '/api/rab/update';
    opts.method = 'POST';
    opts.body = JSON.stringify({ items: args[0] || [] });
  } else if (fnName === 'resetRABToDefault') {
    url = '/api/rab/reset';
    opts.method = 'POST';
    opts.body = '{}';
  } else if (fnName === 'analyzeRABWithGemini') {
    url = '/api/ai/parse';
    opts.method = 'POST';
    opts.body = JSON.stringify({ rawText: args[0] || '', userApiKey: args[1] || '' });
  } else if (fnName === 'generatePDFReport') {
    url = '/api/report';
    opts.method = 'POST';
    opts.body = JSON.stringify(args[0] || {});
  } else {
    throw new Error('Fungsi server tidak dikenal: ' + fnName);
  }

  const res = await fetch(url, opts);
  let data = {};
  try { data = await res.json(); } catch (e) { data = { success: false, message: 'Respons server tidak valid.' }; }

  if (res.status === 401 || res.status === 402) {
    if (window.SIRANCANG_AUTH && typeof window.refreshAccessStatus === 'function') {
      window.refreshAccessStatus();
    }
    throw new Error(data.message || 'Akses dibutuhkan.');
  }
  return data;
}

async function resetRABDefault() {
  if (APP.busy) return;
  if (!confirm('Reset seluruh tabel RAB Anda ke 7 item contoh default?')) return;
  setBusy(true);
  try {
    const res = await callServer('resetRABToDefault');
    applyServerData(res, { resetWeek: true, resetCamera: true });
    toast(res.message || 'Data RAB direset ke default.', 'success');
  } catch (err) {
    toast('Gagal reset RAB: ' + err.message, 'error');
  } finally {
    setBusy(false);
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 4. SINKRONISASI DATA & PERHITUNGAN 5D
// ─────────────────────────────────────────────────────────────────────────────────────
async function syncFromSpreadsheet(silent) {
  if (APP.busy) return;
  if (APP.dirty && !silent && performance.now() > APP.syncConfirmUntil) {
    APP.syncConfirmUntil = performance.now() + 5000;
    toast('Ada perubahan yang belum disimpan. Klik "Tarik Data Sheet" sekali lagi dalam 5 detik untuk membuang perubahan.', 'warning', 5000);
    return;
  }
  APP.syncConfirmUntil = 0;
  setBusy(true);
  setSyncStatus('syncing');
  $('btnSyncIcon').classList.add('spin');
  try {
    const data = await callServer('getRABDataFromSheet');
    applyServerData(data);
    if (!silent) toast(`Data RAB tersinkron: ${APP.items.length} item dari "${APP.meta.sheetName}".`, 'success');
  } catch (err) {
    setSyncStatus('error');
    toast('Gagal menarik data sheet: ' + err.message, 'error', 6000);
    if (!APP.items.length) renderRABTable();
  } finally {
    $('btnSyncIcon').classList.remove('spin');
    setBusy(false);
  }
}

function applyServerData(data, opts = {}) {
  if (!data || data.success === false) throw new Error((data && data.message) || 'Respons server tidak valid.');
  APP.meta = {
    spreadsheetName: data.spreadsheetName || '—',
    spreadsheetUrl: data.spreadsheetUrl || '',
    sheetName: data.sheetName || 'Data_RAB_4D',
    syncedAt: data.syncedAt || new Date().toLocaleString('id-ID')
  };
  APP.items = (data.items || []).map(normalizeItem);
  APP.original = APP.items.map(it => ({ volume: it.volume, hargaSatuan: it.hargaSatuan, mingguMulai: it.mingguMulai, mingguSelesai: it.mingguSelesai }));
  if (data.aiAudit !== undefined) APP.aiAudit = data.aiAudit;
  if (data.ai) APP.aiAudit = data.ai;

  recalcTotals();
  APP.dims = computeParametricDimensions(APP.items);
  APP.dirty = false;
  setSyncStatus(HAS_GAS ? 'synced' : 'demo');
  $('dirtyNote').classList.add('hidden');

  if (APP.firstLoad || opts.resetWeek) APP.currentWeek = APP.maxMinggu;
  APP.currentWeek = clamp(APP.currentWeek, 0, APP.maxMinggu);

  configureSlider();
  renderRABTable();
  rebuildProcedural3DBuilding();
  updateChart();
  runRuleAudit();
  renderAudit();
  updateKPIs();
  update4DState(APP.currentWeek);

  if (APP.firstLoad || opts.resetCamera) setCameraPreset(APP.cameraView, APP.firstLoad);
  APP.firstLoad = false;

  if (ENGINE.selectedCat) {
    if (APP.timeline[ENGINE.selectedCat]) showAHSPCard(ENGINE.selectedCat); else hideAHSPCard();
  }
}

function normalizeItem(raw, idx) {
  const kat = String(raw.kategori || '').toLowerCase().trim();
  const kategori = CATEGORY_ORDER.includes(kat) ? kat : 'lainnya';
  const mulai = Math.max(1, Math.round(toNum(raw.mingguMulai, 1)));
  const selesai = Math.max(mulai, Math.round(toNum(raw.mingguSelesai, mulai)));
  return {
    row: raw.row || idx + 2,
    id: String(raw.id || ('ITEM-' + (idx + 1))),
    kategori,
    uraian: String(raw.uraian || '(Tanpa uraian)'),
    satuan: String(raw.satuan || ''),
    volume: Math.max(0, toNum(raw.volume, 0)),
    hargaSatuan: Math.max(0, toNum(raw.hargaSatuan, 0)),
    mingguMulai: mulai,
    mingguSelesai: selesai,
    warna: /^#[0-9a-f]{6}$/i.test(raw.warna || '') ? raw.warna : DEFAULT_COLORS[kategori],
    subtotal: 0,
    bobot: 0,
    _progress: 0
  };
}

function recalcTotals() {
  APP.totalBiaya = APP.items.reduce((s, it) => s + (it.subtotal = it.volume * it.hargaSatuan), 0);
  APP.items.forEach(it => { it.bobot = APP.totalBiaya > 0 ? it.subtotal / APP.totalBiaya * 100 : 0; });
  APP.maxMinggu = Math.max(1, ...APP.items.map(itemEnd));
  computeGroupTimeline();
}

function computeGroupTimeline() {
  const tl = {};
  APP.items.forEach(it => {
    const g = tl[it.kategori] || (tl[it.kategori] = {
      kategori: it.kategori, mulai: Infinity, selesai: 0, color: it.warna,
      items: [], subtotal: 0, state: 'hidden', progress: 0
    });
    g.mulai = Math.min(g.mulai, it.mingguMulai);
    g.selesai = Math.max(g.selesai, itemEnd(it));
    g.items.push(it);
    g.subtotal += it.subtotal;
  });
  APP.timeline = tl;
}

function computeParametricDimensions(items) {
  const isArea = s => /m2|m²|meter\s*persegi/i.test(s || '') || !s;
  const sum = arr => arr.reduce((s, it) => s + it.volume, 0);
  const RATIO = 1.25;

  const floorItems = items.filter(i => i.kategori === 'lantai_finishing' && i.volume > 0 && isArea(i.satuan));
  const interior = floorItems.filter(i => /granit|keramik|lantai|marmer|vinyl|parket|tegel|homogen/i.test(i.uraian));
  let A = sum(interior) || sum(floorItems);

  const wallItems = items.filter(i => i.kategori === 'dinding' && i.volume > 0 && isArea(i.satuan));
  const coreWalls = wallItems.filter(i => /bata|batako|hebel|pasangan/i.test(i.uraian));
  const wallArea = coreWalls.length ? sum(coreWalls) : (wallItems.length ? Math.max(...wallItems.map(i => i.volume)) : 0);

  let source = 'lantai_finishing + dinding';
  if (A <= 0 && wallArea > 0) {
    const W0 = wallArea / (3.4 * (3 * RATIO + 2.5));
    A = W0 * W0 * RATIO;
    source = 'dinding (lantai tidak tersedia)';
  }
  if (A <= 0) { A = 80; source = 'default (data lantai & dinding kosong)'; }
  A = clamp(A, 12, 2000);

  const L = Math.sqrt(A * RATIO);
  const W = A / L;
  const wallLenEff = 2 * (L + W) + L + W / 2;
  const rawH = wallArea > 0 ? wallArea / wallLenEff : 3.4;
  const H = clamp(rawH, 2.6, 6);

  const roofItems = items.filter(i => i.kategori === 'atap' && i.volume > 0 && isArea(i.satuan));
  const roofArea = roofItems.length ? Math.max(...roofItems.map(i => i.volume)) : 0;
  const pondasiVol = sum(items.filter(i => i.kategori === 'pondasi' && i.volume > 0 &&
    /batu\s*kali|batu\s*belah|pondasi/i.test(i.uraian) && !/galian|urug/i.test(i.uraian)));

  return { L, W, H, A, wallArea, wallLenEff, roofArea, pondasiVol, rawH, clampedH: Math.abs(rawH - H) > 0.01, source };
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 5. INISIALISASI THREE.JS, STUDIO UI & TEKSTUR PROSEDURAL SKETCHUP
// ─────────────────────────────────────────────────────────────────────────────────────
function initThree() {
  const container = $('viewport3D');
  if (typeof THREE === 'undefined') {
    showViewportFallback('Library Three.js gagal dimuat dari CDN.');
    return false;
  }
  const E = ENGINE;
  try {
    E.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  } catch (err) {
    showViewportFallback('WebGL tidak tersedia di browser ini: ' + err.message);
    return false;
  }
  E.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  E.renderer.shadowMap.enabled = true;
  E.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  E.renderer.domElement.id = 'canvas3D';
  E.renderer.domElement.className = 'absolute inset-0 w-full h-full block';
  container.prepend(E.renderer.domElement);

  E.scene = new THREE.Scene();
  E.scene.background = new THREE.Color(0xdbeafe);
  E.scene.fog = new THREE.Fog(0xdbeafe, 65, 190);

  E.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 600);
  E.camera.position.set(22, 16, 24);

  E.controls = new THREE.OrbitControls(E.camera, E.renderer.domElement);
  E.controls.enableDamping = true;
  E.controls.dampingFactor = 0.08;
  E.controls.maxPolarAngle = Math.PI / 2 - 0.02;
  E.controls.minDistance = 2.5;
  E.controls.maxDistance = 140;
  E.controls.target.set(0, 2, 0);
  E.controls.addEventListener('start', () => { E.camTween = null; });

  E.hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.78);
  E.hemi.position.set(0, 40, 0);
  E.scene.add(E.hemi);

  E.ambient = new THREE.AmbientLight(0xffffff, 0.24);
  E.scene.add(E.ambient);

  E.sun = new THREE.DirectionalLight(0xfffbeb, 1.05);
  E.sun.castShadow = true;
  E.sun.shadow.mapSize.set(2048, 2048);
  E.sun.shadow.bias = -0.0004;
  E.sun.shadow.normalBias = 0.02;
  E.scene.add(E.sun, E.sun.target);

  const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.28);
  fillLight.position.set(-25, 15, -18);
  E.scene.add(fillLight);

  E.ground = new THREE.Mesh(
    new THREE.PlaneGeometry(500, 500),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.96, metalness: 0 })
  );
  E.ground.rotation.x = -Math.PI / 2;
  E.ground.position.y = -0.02;
  E.ground.receiveShadow = true;
  E.scene.add(E.ground);

  E.grid = new THREE.GridHelper(100, 100, 0x94a3b8, 0xcbd5e1);
  E.grid.position.y = -0.01;
  E.grid.material.transparent = true;
  E.grid.material.opacity = 0.55;
  E.scene.add(E.grid);

  E.buildingGroup = new THREE.Group();
  E.helperGroup = new THREE.Group();
  E.roomLightGroup = new THREE.Group();
  E.scene.add(E.buildingGroup, E.helperGroup, E.roomLightGroup);

  E.raycaster = new THREE.Raycaster();
  E.pointer = new THREE.Vector2();
  E.clock = new THREE.Clock();

  E.textures = {
    tile: createTileTexture(),
    stone: createStoneTexture(),
    concrete: createConcreteTexture(),
    plaster: createPlasterTexture(),
    naturalStone: createNaturalStoneTexture(),
    wood: createWoodTexture(),
    roofTile: createRoofTileTexture(),
    paving: createPavingTexture(),
    grass: createGrassTexture(),
    fabric: createFabricTexture(),
    rug: createRugTexture()
  };

  injectSketchUpAndStudioUI();

  if (window.ResizeObserver) new ResizeObserver(resize3D).observe(container);
  window.addEventListener('resize', resize3D);
  resize3D();

  const canvas = E.renderer.domElement;
  canvas.addEventListener('pointerdown', e => { E.pointerDown = { x: e.clientX, y: e.clientY }; });
  canvas.addEventListener('pointerup', e => {
    const d = E.pointerDown;
    E.pointerDown = null;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) onCanvasClick(e);
  });
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerleave', () => { E.hoverCat = null; });

  animate();
  return true;
}

/**
 * Menyuntikkan Toolbar Gaya SketchUp + Panel Studio Desain Interior & Eksterior
 * langsung di atas Viewport 3D (kompatibel penuh dengan Index.html).
 */
function injectSketchUpAndStudioUI() {
  const host = $('viewport3D');
  if (!host || $('sketchupStyleBar')) return;

  // 1. Toolbar Atas: Gaya Visual + Tombol Buka Atap Interior + Studio Furnitur & Cahaya
  const bar = document.createElement('div');
  bar.id = 'sketchupStyleBar';
  bar.className = 'absolute top-3 left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1 glass rounded-xl p-1.5 border border-slate-400/40 shadow-lg max-w-[92%]';
  bar.innerHTML = `
    <button type="button" data-vstyle="sketchup" onclick="setVisualStyle('sketchup')" class="cam-btn active !px-2.5 !py-1 !text-[11px]">🎨 SketchUp</button>
    <button type="button" data-vstyle="rab" onclick="setVisualStyle('rab')" class="cam-btn !px-2.5 !py-1 !text-[11px]">🧱 Warna RAB</button>
    <button type="button" data-vstyle="cad" onclick="setVisualStyle('cad')" class="cam-btn !px-2.5 !py-1 !text-[11px]">📐 CAD</button>
    <button type="button" data-vstyle="xray" onclick="setVisualStyle('xray')" class="cam-btn !px-2.5 !py-1 !text-[11px]">🔍 X-Ray</button>
    <span class="h-4 w-px bg-slate-400/40 mx-0.5"></span>
    <button type="button" id="btnCutaway" onclick="toggleInteriorCutaway()" class="cam-btn !px-2.5 !py-1 !text-[11px] font-bold" title="Buka atap & potong dinding untuk melihat tata ruang dalam">🏠 Buka Atap (Interior)</button>
    <button type="button" id="btnStudioToggle" onclick="toggleStudioPanel()" class="cam-btn !px-2.5 !py-1 !text-[11px] font-bold" title="Atur Furnitur, Kitchen Set, Pencahayaan & Taman">🛋️ Studio Interior &amp; Taman ▾</button>
  `;
  host.appendChild(bar);

  // 2. Panel Popover Studio Interior, Furnitur, Pencahayaan & Eksterior
  const panel = document.createElement('div');
  panel.id = 'studioDesignPanel';
  panel.className = 'hidden absolute top-14 left-1/2 -translate-x-1/2 z-30 w-[360px] max-w-[calc(100%-1.5rem)] glass rounded-2xl border border-sky-500/40 p-3.5 shadow-2xl text-xs space-y-3';
  panel.innerHTML = `
    <div class="flex items-center justify-between border-b border-slate-400/30 pb-2">
      <div>
        <div class="text-[10px] uppercase tracking-wider font-extrabold text-sky-500">Arsitektur &amp; Interior 3D</div>
        <div class="font-extrabold text-sm">🛋️ Studio Tata Ruang, Furnitur &amp; Lanskap</div>
      </div>
      <button type="button" onclick="toggleStudioPanel(false)" class="w-6 h-6 rounded-md border border-slate-400/40 font-bold">✕</button>
    </div>

    <!-- 1. Tata Ruang & Mode Tampilan -->
    <div class="space-y-1.5">
      <div class="font-bold text-[11px] uppercase tracking-wider opacity-75">1. Tata Ruang &amp; Perspektif Interior</div>
      <div class="grid grid-cols-2 gap-1.5">
        <button type="button" id="btnLayoutA" onclick="setRoomLayout('A')" class="cam-btn active !py-1.5 !text-[11px]">📐 Tata Ruang A (Keluarga)</button>
        <button type="button" id="btnLayoutB" onclick="setRoomLayout('B')" class="cam-btn !py-1.5 !text-[11px]">✨ Tata Ruang B (Modern)</button>
      </div>
      <div class="grid grid-cols-2 gap-1.5 pt-1">
        <button type="button" onclick="enableInteriorWalkthrough()" class="cam-btn !py-1.5 !text-[11px]">👁️ Fokus Kamera Interior</button>
        <button type="button" id="btnCutawayPanel" onclick="toggleInteriorCutaway()" class="cam-btn !py-1.5 !text-[11px]">🏠 Mode Dollhouse (Buka Atap)</button>
      </div>
    </div>

    <!-- 2. Simulasi Pencahayaan Ruangan -->
    <div class="space-y-1.5">
      <div class="font-bold text-[11px] uppercase tracking-wider opacity-75">2. Simulasi Pencahayaan Ruangan</div>
      <div class="grid grid-cols-2 gap-1.5">
        <button type="button" data-lmode="day" onclick="setLightingMode('day')" class="cam-btn active !py-1.5 !text-[11px]">☀️ Siang Cerah</button>
        <button type="button" data-lmode="sunset" onclick="setLightingMode('sunset')" class="cam-btn !py-1.5 !text-[11px]">🌅 Sore Hangat</button>
        <button type="button" data-lmode="warm_indoor" onclick="setLightingMode('warm_indoor')" class="cam-btn !py-1.5 !text-[11px]">💡 Lampu Ruang Menyala</button>
        <button type="button" data-lmode="night" onclick="setLightingMode('night')" class="cam-btn !py-1.5 !text-[11px]">🌙 Malam + Lampu Taman</button>
      </div>
    </div>

    <!-- 3. Katalog Furnitur & Eksterior -->
    <div class="space-y-1.5">
      <div class="font-bold text-[11px] uppercase tracking-wider opacity-75">3. Katalog Furnitur &amp; Eksterior</div>
      <div class="space-y-1 bg-slate-500/10 rounded-xl p-2.5 border border-slate-400/20">
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🛋️ Sofa, Meja Tamu, Karpet &amp; Kabinet TV</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showLivingRoom', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🍳 Kitchen Set Lengkap, Kulkas &amp; Meja Makan</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showKitchenDining', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🛏️ Tempat Tidur, Lemari Pakaian &amp; Meja Kerja</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showBedroom', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🚧 Pagar Besi Minimalis, Batu Alam &amp; Gerbang</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showExteriorFence', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🌳 Pepohonan Rindang, Palem, Semak &amp; Bunga</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showVegetation', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
        <label class="flex items-center justify-between cursor-pointer py-0.5">
          <span>🧑‍💼 Karakter Orang 3D Realistis (Arsitek &amp; Warga)</span>
          <input type="checkbox" checked onchange="toggleStudioOption('showCharacters', this.checked)" class="accent-sky-500 w-4 h-4">
        </label>
      </div>
    </div>
  `;
  host.appendChild(panel);
}

function toggleStudioPanel(force) {
  const panel = $('studioDesignPanel');
  if (!panel) return;
  STUDIO.panelOpen = typeof force === 'boolean' ? force : !STUDIO.panelOpen;
  panel.classList.toggle('hidden', !STUDIO.panelOpen);
  const btn = $('btnStudioToggle');
  if (btn) btn.classList.toggle('active', STUDIO.panelOpen);
}

/** Mode Belah Bangunan (Dollhouse / Cutaway): Sembunyikan atap & potong dinding luar agar interior terlihat jelas. */
function toggleInteriorCutaway(forceState) {
  STUDIO.cutawayInterior = typeof forceState === 'boolean' ? forceState : !STUDIO.cutawayInterior;
  const b1 = $('btnCutaway');
  const b2 = $('btnCutawayPanel');
  if (b1) {
    b1.classList.toggle('active', STUDIO.cutawayInterior);
    b1.innerHTML = STUDIO.cutawayInterior ? '🏠 Tutup Atap (Utuh)' : '🏠 Buka Atap (Interior)';
  }
  if (b2) b2.classList.toggle('active', STUDIO.cutawayInterior);

  // Jika timeline masih di minggu awal, otomatis majukan ke minggu selesai agar furnitur terlihat
  if (STUDIO.cutawayInterior && APP.currentWeek < APP.maxMinggu) {
    setWeek(APP.maxMinggu);
  } else {
    update4DState(APP.currentWeek);
  }
  toast(STUDIO.cutawayInterior
    ? 'Mode Interior (Dollhouse) aktif: Atap dibuka & dinding dipotong agar furnitur dalam ruangan terlihat jelas.'
    : 'Mode Eksterior Utuh aktif: Atap dan dinding ditampilkan penuh.', 'info', 3000);
}

function enableInteriorWalkthrough() {
  if (!STUDIO.cutawayInterior) toggleInteriorCutaway(true);
  setCameraPreset('interior');
  toggleStudioPanel(false);
}

function setRoomLayout(preset) {
  STUDIO.layoutPreset = preset;
  if ($('btnLayoutA')) $('btnLayoutA').classList.toggle('active', preset === 'A');
  if ($('btnLayoutB')) $('btnLayoutB').classList.toggle('active', preset === 'B');
  if (!STUDIO.cutawayInterior) toggleInteriorCutaway(true);
  rebuildProcedural3DBuilding();
  update4DState(APP.currentWeek);
  toast(`Tata Ruang diubah ke Preset ${preset === 'A' ? 'A (Standar Keluarga)' : 'B (Open-Space Modern)'}.`, 'success', 2500);
}

function toggleStudioOption(key, val) {
  STUDIO[key] = !!val;
  if (APP.currentWeek < APP.maxMinggu) setWeek(APP.maxMinggu);
  rebuildProcedural3DBuilding();
  update4DState(APP.currentWeek);
}

/** Simulasi Pencahayaan Ruangan & Lingkungan (Siang, Sore, Lampu Ruangan, Malam). */
function setLightingMode(mode) {
  STUDIO.lightingMode = mode;
  document.querySelectorAll('#studioDesignPanel [data-lmode]').forEach(b => {
    b.classList.toggle('active', b.dataset.lmode === mode);
  });

  const E = ENGINE;
  const { L, W, H } = APP.dims;

  if (mode === 'day') {
    E.scene.background.setHex(0xdbeafe);
    E.scene.fog.color.setHex(0xdbeafe);
    E.ground.material.color.setHex(0xe2e8f0);
    E.hemi.color.setHex(0xffffff);
    E.hemi.groundColor.setHex(0xcbd5e1);
    E.hemi.intensity = 0.78;
    E.sun.color.setHex(0xfffbeb);
    E.sun.intensity = 1.05;
    E.sun.position.set(L * 0.9 + 9, 18 + H * 2, W * 0.8 + 11);
  } else if (mode === 'sunset') {
    E.scene.background.setHex(0xfed7aa);
    E.scene.fog.color.setHex(0xfed7aa);
    E.ground.material.color.setHex(0xe7e5e4);
    E.hemi.color.setHex(0xffedd5);
    E.hemi.groundColor.setHex(0x78716c);
    E.hemi.intensity = 0.62;
    E.sun.color.setHex(0xf97316);
    E.sun.intensity = 1.15;
    E.sun.position.set(-L * 1.4 - 12, 8 + H, W * 0.9 + 10);
  } else if (mode === 'warm_indoor') {
    E.scene.background.setHex(0xc7d2fe);
    E.scene.fog.color.setHex(0xc7d2fe);
    E.ground.material.color.setHex(0xcbd5e1);
    E.hemi.color.setHex(0xe0e7ff);
    E.hemi.groundColor.setHex(0x475569);
    E.hemi.intensity = 0.45;
    E.sun.color.setHex(0xfde68a);
    E.sun.intensity = 0.45;
    E.sun.position.set(L * 0.6 + 6, 14 + H, W * 0.6 + 8);
  } else if (mode === 'night') {
    E.scene.background.setHex(0x0b132b);
    E.scene.fog.color.setHex(0x0b132b);
    E.ground.material.color.setHex(0x111827);
    E.hemi.color.setHex(0x38bdf8);
    E.hemi.groundColor.setHex(0x020617);
    E.hemi.intensity = 0.25;
    E.sun.color.setHex(0x93c5fd);
    E.sun.intensity = 0.22;
    E.sun.position.set(-10, 20, -12);
  }

  rebuildRoomLights();
}

/** Membangun titik lampu ruangan interior & lampu taman eksterior. */
function rebuildRoomLights() {
  const G = ENGINE.roomLightGroup;
  if (!G) return;
  while (G.children.length) G.remove(G.children[0]);

  const mode = STUDIO.lightingMode;
  const { L, W, H } = APP.dims;
  const lampOn = mode === 'warm_indoor' || mode === 'night' || mode === 'sunset';
  const intensity = mode === 'night' ? 1.35 : (mode === 'warm_indoor' ? 1.1 : (mode === 'sunset' ? 0.65 : 0.2));

  // Titik ruangan: [x, y, z, warna, jarak]
  const ceilingY = ELEV.FLOOR + H - 0.25;
  const spots = [
    [-L * 0.23, ceilingY, W * 0.25, 0xffedd5, L * 0.85],  // Lampu Utama Ruang Tamu
    [L * 0.24, ceilingY, W * 0.22, 0xfef3c7, L * 0.85],   // Lampu Gantung Ruang Makan & Kitchen Set
    [-L * 0.25, ceilingY, -W * 0.25, 0xfde68a, L * 0.75], // Lampu Kamar Tidur Utama
    [L * 0.25, ceilingY, -W * 0.25, 0xfde68a, L * 0.75],  // Lampu Kamar Tidur 2
    [-L / 2 + L * 0.36, ELEV.FLOOR + H - 0.65, W / 2 + 1.1, 0xfbbf24, 6.5] // Downlight Teras Depan
  ];

  spots.forEach(([x, y, z, hex, dist]) => {
    // Fitting bola lampu plafon
    const bulbGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const bulbMat = new THREE.MeshBasicMaterial({ color: lampOn ? 0xfef08a : 0xe2e8f0 });
    const bulb = new THREE.Mesh(bulbGeo, bulbMat);
    bulb.position.set(x, y, z);
    G.add(bulb);

    if (lampOn) {
      const pt = new THREE.PointLight(hex, intensity, dist, 1.6);
      pt.position.set(x, y - 0.15, z);
      G.add(pt);
    }
  });

  // Lampu Taman Eksterior saat mode Malam / Sore
  if (mode === 'night' || mode === 'sunset') {
    const gardenSpots = [
      [-L / 2 + L * 0.36 - 0.9, 0.85, W / 2 + 4.2],
      [L / 2 + 0.6, 0.85, W / 2 + 3.2]
    ];
    gardenSpots.forEach(([gx, gy, gz]) => {
      const gl = new THREE.PointLight(0xfbbf24, 0.9, 6.0, 1.5);
      gl.position.set(gx, gy, gz);
      G.add(gl);
    });
  }
}

function setVisualStyle(style) {
  ENGINE.visualStyle = style;
  document.querySelectorAll('#sketchupStyleBar [data-vstyle]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.vstyle === style);
  });

  const E = ENGINE;
  if (style === 'cad') {
    E.scene.background.setHex(0xffffff);
    E.scene.fog.color.setHex(0xffffff);
    E.ground.material.color.setHex(0xf8fafc);
    E.grid.visible = false;
  } else {
    setLightingMode(STUDIO.lightingMode);
    E.grid.visible = true;
  }

  rebuildProcedural3DBuilding();
  update4DState(APP.currentWeek);
}

function showViewportFallback(msg) {
  $('viewportFallback').classList.remove('hidden');
  if (msg) $('viewportFallbackMsg').textContent = msg;
}

function resize3D() {
  const E = ENGINE;
  if (!E.renderer) return;
  const c = $('viewport3D');
  const w = Math.max(c.clientWidth, 1);
  const h = Math.max(c.clientHeight, 1);
  E.renderer.setSize(w, h, false);
  E.camera.aspect = w / h;
  E.camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);
  const E = ENGINE;
  const dt = Math.min(E.clock.getDelta(), 0.1);
  const t = E.clock.elapsedTime;

  if (APP.playing) {
    let w = APP.currentWeek + dt * WEEKS_PER_SECOND * APP.speed;
    if (w >= APP.maxMinggu) { w = APP.maxMinggu; setPlaying(false); }
    setWeek(w);
  }
  if (E.camTween) stepCamTween();
  updateEmissive(t, false);
  E.controls.update();
  E.renderer.render(E.scene, E.camera);
}

function updateEmissive(t, forceOff) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 4);
  Object.keys(ENGINE.catMaterials).forEach(cat => {
    const g = APP.timeline[cat];
    let hex = 0x000000;
    let k = 0;
    if (!forceOff) {
      if (ENGINE.selectedCat === cat) { hex = 0x0284c7; k = 0.26 + 0.12 * pulse; }
      else if (ENGINE.hoverCat === cat) { hex = 0x0284c7; k = 0.16; }
      else if (g && g.state === 'progress') { hex = 0x0ea5e9; k = 0.05 + 0.12 * pulse; }
    }
    ENGINE.catMaterials[cat].forEach(m => {
      if (m.emissive) { m.emissive.setHex(hex); m.emissiveIntensity = k; }
    });
  });
}

// ── Generator Tekstur Prosedural (CanvasTexture)
function wrapRepeat(canvas, rx = 1, ry = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = 4;
  return tex;
}

function createTileTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const n = 4, s = 256 / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const v = 238 + Math.floor(Math.random() * 14);
      ctx.fillStyle = `rgb(${v},${v},${Math.min(255, v + 2)})`;
      ctx.fillRect(i * s, j * s, s, s);
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(i * s + 8, j * s + Math.random() * s);
      ctx.bezierCurveTo(i * s + s * 0.4, j * s + s * 0.2, i * s + s * 0.6, j * s + s * 0.8, i * s + s - 6, j * s + Math.random() * s);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = 'rgba(71,85,105,0.55)';
  ctx.lineWidth = 2;
  for (let k = 0; k <= n; k++) {
    ctx.beginPath(); ctx.moveTo(k * s, 0); ctx.lineTo(k * s, 256); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, k * s); ctx.lineTo(256, k * s); ctx.stroke();
  }
  return wrapRepeat(c, 1, 1);
}

function createStoneTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 5, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -28;
    while (x < 256) {
      const w = 44 + Math.floor(Math.random() * 26);
      const shade = 105 + Math.floor(Math.random() * 45);
      ctx.fillStyle = `rgb(${shade + 8},${shade + 4},${shade - 4})`;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(x + 3, r * rh + 3, w - 6, rh - 6, 8);
      ctx.fill();
      ctx.stroke();
      x += w;
    }
  }
  return wrapRepeat(c, 2, 1);
}

function createNaturalStoneTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8, rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    let x = (r % 2) * -32;
    while (x < 256) {
      const w = 64 + Math.floor(Math.random() * 32);
      const v = 68 + Math.floor(Math.random() * 38);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.fillRect(x + 2, r * rh + 2, w - 4, rh - 4);
      x += w;
    }
  }
  return wrapRepeat(c, 1.5, 1.5);
}

function createConcreteTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 175 + Math.floor(Math.random() * 50);
    ctx.fillStyle = `rgba(${v},${v + 3},${v + 8},0.35)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
  }
  return wrapRepeat(c, 1, 1);
}

function createPlasterTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8f6f0';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(226,232,240,0.35)' : 'rgba(203,213,225,0.25)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return wrapRepeat(c, 0.5, 0.5);
}

function createWoodTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#854d27';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 95; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(67,20,7,0.22)' : 'rgba(154,52,18,0.18)';
    ctx.fillRect(0, Math.random() * 256, 256, 2 + Math.random() * 4);
  }
  return wrapRepeat(c, 1, 1);
}

function createRoofTileTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#b43e24';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 6, cols = 6;
  const rh = 256 / rows, cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    ctx.fillStyle = 'rgba(15,23,42,0.32)';
    ctx.fillRect(0, r * rh, 256, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.fillRect(0, r * rh + 5, 256, 4);
    for (let col = 0; col < cols; col++) {
      ctx.strokeStyle = 'rgba(69,10,10,0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(col * cw, r * rh);
      ctx.lineTo(col * cw, (r + 1) * rh);
      ctx.stroke();
    }
  }
  return wrapRepeat(c, 1, 1);
}

function createPavingTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 256, 256);
  const rows = 8, cols = 4;
  const rh = 256 / rows, cw = 256 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (cw / 2);
    for (let col = -1; col <= cols; col++) {
      const v = 168 + Math.floor(Math.random() * 24);
      ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.fillRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      ctx.strokeRect(col * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
    }
  }
  return wrapRepeat(c, 4, 4);
}

function createGrassTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#86efac';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1200; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(34,197,94,0.32)' : 'rgba(22,163,74,0.22)';
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2.5, 2.5);
  }
  return wrapRepeat(c, 8, 8);
}

function createFabricTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(100,116,139,0.18)';
  for (let i = 0; i < 128; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
  }
  return wrapRepeat(c, 2, 2);
}

function createRugTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 228);
  ctx.strokeStyle = '#0d9488';
  ctx.lineWidth = 4;
  ctx.strokeRect(32, 32, 192, 192);
  return wrapRepeat(c, 1, 1);
}

function makeLabelSprite(text, color) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const r = 36, x = 6, y = 24, w = 500, h = 80;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = 'rgba(15,23,42,0.88)';
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.font = 'bold 34px Inter, Arial, sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 256, 66);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  sprite.scale.set(3.4, 0.85, 1);
  return sprite;
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 6. GENERATOR GEOMETRI 3D PROSEDURAL (STRUKTUR + INTERIOR FURNITUR + EKSTERIOR)
// ─────────────────────────────────────────────────────────────────────────────────────
function makeMat(cat, color, opts = {}) {
  const style = ENGINE.visualStyle;
  let finalColor = color;
  let mapTex = opts.map || null;
  let baseOp = opts.opacity !== undefined ? opts.opacity : 1;

  if (style === 'cad') {
    finalColor = '#ffffff';
    mapTex = null;
  } else if (style === 'xray' && baseOp >= 0.9) {
    baseOp = 0.42;
  }

  const params = Object.assign({
    color: new THREE.Color(finalColor),
    roughness: 0.72,
    metalness: 0.05,
    transparent: true,
    opacity: baseOp
  }, opts, { color: new THREE.Color(finalColor), map: mapTex, opacity: baseOp });

  const mat = new THREE.MeshStandardMaterial(params);
  mat.userData.baseOpacity = baseOp;
  (ENGINE.catMaterials[cat] = ENGINE.catMaterials[cat] || []).push(mat);
  return mat;
}

function makeLineMat(cat, color, opacity) {
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  mat.userData.baseOpacity = opacity;
  (ENGINE.catMaterials[cat] = ENGINE.catMaterials[cat] || []).push(mat);
  return mat;
}

function tint(color, amount) {
  const c = new THREE.Color(color);
  c.lerp(new THREE.Color(amount >= 0 ? 0xffffff : 0x000000), Math.abs(amount));
  return c;
}

function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(0, h / 2, 0);
  return g;
}

function cylGeo(rt, rb, h, seg = 12) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.translate(0, h / 2, 0);
  return g;
}

function addMesh(cat, geometry, material, parent, opts = {}) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = opts.castShadow !== undefined ? opts.castShadow : true;
  mesh.receiveShadow = true;
  mesh.userData.kategori = cat;

  if (!opts.noEdges) {
    const style = ENGINE.visualStyle;
    const edgeColor = style === 'cad' ? 0x0f172a : 0x1e293b;
    const edgeOp = style === 'cad' ? 0.95 : (opts.edgeOpacity || 0.65);
    const edgeMat = makeLineMat(cat, edgeColor, edgeOp);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geometry, opts.edgeThreshold || 18), edgeMat);
    mesh.add(edges);
  }

  (parent || ENGINE.buildingGroup).add(mesh);
  (ENGINE.catMeshes[cat] = ENGINE.catMeshes[cat] || []).push(mesh);
  ENGINE.pickables.push(mesh);
  return mesh;
}

function clearGroup(group) {
  const mats = new Set();
  const sharedTex = new Set(Object.values(ENGINE.textures || {}));
  group.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
  });
  mats.forEach(m => {
    if (m.map && !sharedTex.has(m.map)) m.map.dispose();
    m.dispose();
  });
  while (group.children.length) group.remove(group.children[0]);
}

function getStrips(L, W) {
  return [
    { axis: 'x', len: L, x: 0, z: W / 2 },
    { axis: 'x', len: L, x: 0, z: -W / 2 },
    { axis: 'x', len: L, x: 0, z: 0 },
    { axis: 'z', len: W, x: -L / 2, z: 0 },
    { axis: 'z', len: W, x: L / 2, z: 0 },
    { axis: 'z', len: W, x: 0, z: 0 }
  ];
}

function getWallLayout(L, W, H) {
  const top = Math.min(2.25, H - 0.35);
  return [
    {
      key: 'depan', axis: 'x', ox: -L / 2, oz: W / 2, len: L, t: 0.15,
      openings: [
        { type: 'window', c: L * 0.15, w: clamp(L * 0.13, 0.85, 1.45), b: 0.85, t: top },
        { type: 'door', c: L * 0.36, w: 1.05, b: 0, t: top },
        { type: 'window', c: L * 0.72, w: clamp(L * 0.15, 0.95, 1.65), b: 0.85, t: top }
      ]
    },
    {
      key: 'belakang', axis: 'x', ox: -L / 2, oz: -W / 2, len: L, t: 0.15,
      openings: [
        { type: 'window', c: L * 0.25, w: 0.85, b: 1.25, t: top },
        { type: 'window', c: L * 0.75, w: 0.85, b: 1.25, t: top }
      ]
    },
    {
      key: 'kiri', axis: 'z', ox: -L / 2, oz: -W / 2, len: W, t: 0.15,
      openings: [{ type: 'window', c: W * 0.25, w: 1.2, b: 0.85, t: top }]
    },
    {
      key: 'kanan', axis: 'z', ox: L / 2, oz: -W / 2, len: W, t: 0.15,
      openings: [
        { type: 'window', c: W * 0.25, w: 1.2, b: 0.85, t: top },
        { type: 'window', c: W * 0.75, w: 1.2, b: 0.85, t: top }
      ]
    },
    {
      key: 'sekat_memanjang', axis: 'x', ox: -L / 2, oz: 0, len: L, t: 0.12, interior: true,
      openings: [
        { type: 'door', c: L * 0.25, w: 0.9, b: 0, t: top },
        { type: 'door', c: L * 0.75, w: 0.9, b: 0, t: top }
      ]
    },
    { key: 'sekat_melintang', axis: 'z', ox: 0, oz: -W / 2, len: W / 2, t: 0.12, interior: true, openings: [] }
  ];
}

function applyWallTransform(def, obj) {
  obj.position.set(def.ox, ELEV.FLOOR, def.oz);
  if (def.axis === 'z') obj.rotation.y = -Math.PI / 2;
}

function makeWallGeometry(len, height, thick, openings) {
  const shape = new THREE.Shape();
  const doors = openings.filter(o => o.b <= 0.001).sort((a, b) => a.c - b.c);
  shape.moveTo(0, 0);
  doors.forEach(d => {
    const x0 = clamp(d.c - d.w / 2, 0.05, len - 0.05);
    const x1 = clamp(d.c + d.w / 2, 0.05, len - 0.05);
    shape.lineTo(x0, 0);
    shape.lineTo(x0, d.t);
    shape.lineTo(x1, d.t);
    shape.lineTo(x1, 0);
  });
  shape.lineTo(len, 0);
  shape.lineTo(len, height);
  shape.lineTo(0, height);
  shape.lineTo(0, 0);
  openings.filter(o => o.b > 0.001).forEach(o => {
    const p = new THREE.Path();
    p.moveTo(o.c - o.w / 2, o.b);
    p.lineTo(o.c - o.w / 2, o.t);
    p.lineTo(o.c + o.w / 2, o.t);
    p.lineTo(o.c + o.w / 2, o.b);
    p.lineTo(o.c - o.w / 2, o.b);
    shape.holes.push(p);
  });
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  geo.translate(0, 0, -thick / 2);
  return geo;
}

function buildPondasi(L, W, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const baseCol = isSU ? SKETCHUP_PALETTE.pondasi : rabColor;
  const matStone = makeMat('pondasi', baseCol, { roughness: 0.92, map: ENGINE.textures.stone });
  const matFoot = makeMat('pondasi', '#64748b', { roughness: 0.85, map: ENGINE.textures.concrete });

  const shape = new THREE.Shape();
  shape.moveTo(-0.36, 0);
  shape.lineTo(0.36, 0);
  shape.lineTo(0.16, ELEV.PONDASI_TOP);
  shape.lineTo(-0.16, ELEV.PONDASI_TOP);
  shape.lineTo(-0.36, 0);

  getStrips(L, W).forEach(s => {
    const len = s.len + 0.7;
    const geo = new THREE.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
    geo.translate(0, 0, -len / 2);
    const m = addMesh('pondasi', geo, matStone);
    m.position.set(s.x, 0, s.z);
    if (s.axis === 'x') m.rotation.y = Math.PI / 2;
  });

  [-L / 2, 0, L / 2].forEach(x => {
    [-W / 2, 0, W / 2].forEach(z => {
      addMesh('pondasi', boxGeo(0.95, 0.22, 0.95), matFoot).position.set(x, 0, z);
    });
  });
}

function buildSloof(L, W, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const baseCol = isSU ? SKETCHUP_PALETTE.sloof : rabColor;
  const mat = makeMat('sloof', baseCol, { roughness: 0.72, map: ENGINE.textures.concrete });
  const matLK = makeMat('sloof', tint(baseCol, 0.25), { roughness: 0.88, map: ENGINE.textures.concrete });

  getStrips(L, W).forEach(s => {
    const geo = s.axis === 'x' ? boxGeo(s.len + 0.24, 0.2, 0.2) : boxGeo(0.2, 0.2, s.len + 0.24);
    addMesh('sloof', geo, mat).position.set(s.x, ELEV.PONDASI_TOP, s.z);
  });
  addMesh('sloof', boxGeo(L - 0.16, 0.18, W - 0.16), matLK).position.set(0, ELEV.PONDASI_TOP, 0);
}

function buildKolom(L, W, H, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const baseCol = isSU ? SKETCHUP_PALETTE.kolom : rabColor;
  const matCol = makeMat('kolom', baseCol, { roughness: 0.62, map: ENGINE.textures.concrete });
  const matPillar = makeMat('kolom', '#f8fafc', { roughness: 0.55 });
  const matPedestal = makeMat('kolom', '#334155', { roughness: 0.85, map: ENGINE.textures.naturalStone });

  const h = (ELEV.FLOOR - ELEV.PONDASI_TOP) + H + 0.16;
  [-L / 2, 0, L / 2].forEach(x => {
    [-W / 2, 0, W / 2].forEach(z => {
      const m = addMesh('kolom', boxGeo(0.24, h, 0.24), matCol);
      m.position.set(x, ELEV.PONDASI_TOP, z);
      m.userData.isCutawayWall = true;
    });
  });

  getStrips(L, W).forEach(s => {
    const geo = s.axis === 'x' ? boxGeo(s.len + 0.24, 0.20, 0.20) : boxGeo(0.20, 0.20, s.len + 0.24);
    const rb = addMesh('kolom', geo, matCol);
    rb.position.set(s.x, ELEV.FLOOR + H - 0.04, s.z);
    rb.userData.hideOnCutaway = true;
  });

  const doorX = -L / 2 + L * 0.36;
  const porchW = L * 0.42;
  const porchZ = W / 2 + 1.92;
  [doorX - porchW / 2 + 0.18, doorX + porchW / 2 - 0.18].forEach(px => {
    addMesh('kolom', boxGeo(0.36, 0.75, 0.36), matPedestal).position.set(px, ELEV.FLOOR, porchZ);
    const tp = addMesh('kolom', boxGeo(0.20, H - 0.4, 0.20), matPillar);
    tp.position.set(px, ELEV.FLOOR, porchZ);
    tp.userData.isCutawayWall = true;
  });
  const canopy1 = addMesh('kolom', boxGeo(porchW + 0.3, 0.14, 2.15), matPillar);
  canopy1.position.set(doorX, ELEV.FLOOR + H - 0.52, W / 2 + 1.05);
  canopy1.userData.hideOnCutaway = true;

  const canopy2 = addMesh('kolom', boxGeo(clamp(L * 0.15, 0.95, 1.65) + 0.45, 0.10, 0.55), matPillar);
  canopy2.position.set(-L / 2 + L * 0.72, ELEV.FLOOR + Math.min(2.25, H - 0.35) + 0.04, W / 2 + 0.22);
  canopy2.userData.hideOnCutaway = true;
}

function buildDinding(L, W, H, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const extCol = isSU ? SKETCHUP_PALETTE.dindingExt : rabColor;
  const intCol = isSU ? SKETCHUP_PALETTE.dindingInt : tint(rabColor, 0.28);

  const matExt = makeMat('dinding', extCol, { roughness: 0.86, map: ENGINE.textures.plaster });
  const matInt = makeMat('dinding', intCol, { roughness: 0.9, map: ENGINE.textures.plaster });
  const matStoneFacade = makeMat('dinding', SKETCHUP_PALETTE.dindingAccent, { roughness: 0.88, map: ENGINE.textures.naturalStone });
  const matPlint = makeMat('dinding', SKETCHUP_PALETTE.plint, { roughness: 0.75 });

  getWallLayout(L, W, H).forEach(def => {
    const m = addMesh('dinding', makeWallGeometry(def.len, H, def.t, def.openings), def.interior ? matInt : matExt);
    applyWallTransform(def, m);
    m.userData.isCutawayWall = true;
    m.userData.isInteriorWall = !!def.interior;
  });

  const plintH = 0.22;
  addMesh('dinding', boxGeo(L + 0.06, plintH, 0.18), matPlint).position.set(0, ELEV.FLOOR, -W / 2);
  addMesh('dinding', boxGeo(0.18, plintH, W + 0.06), matPlint).position.set(-L / 2, ELEV.FLOOR, 0);
  addMesh('dinding', boxGeo(0.18, plintH, W + 0.06), matPlint).position.set(L / 2, ELEV.FLOOR, 0);

  const accentX = -L / 2 + L * 0.52;
  const acc = addMesh('dinding', boxGeo(L * 0.14, H - 0.08, 0.22), matStoneFacade);
  acc.position.set(accentX, ELEV.FLOOR, W / 2 + 0.02);
  acc.userData.isCutawayWall = true;
}

function buildKusen(L, W, H, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const frameCol = isSU ? SKETCHUP_PALETTE.kusen : rabColor;
  const leafCol = isSU ? SKETCHUP_PALETTE.daunPintu : tint(rabColor, -0.15);

  const matFrame = makeMat('kusen', frameCol, { roughness: 0.52, map: ENGINE.textures.wood });
  const matLeaf = makeMat('kusen', leafCol, { roughness: 0.56, map: ENGINE.textures.wood });
  const matSill = makeMat('kusen', '#e2e8f0', { roughness: 0.5 });
  const matHandle = makeMat('kusen', '#fbbf24', { roughness: 0.25, metalness: 0.8 });
  const matGlass = makeMat('kusen', 0x93c5fd, { roughness: 0.06, metalness: 0.38, opacity: 0.44 });
  const fw = 0.065;

  getWallLayout(L, W, H).forEach(def => {
    if (!def.openings.length) return;
    const holder = new THREE.Group();
    applyWallTransform(def, holder);
    ENGINE.buildingGroup.add(holder);
    const depth = def.t + 0.05;

    def.openings.forEach(o => {
      const h = o.t - o.b;
      const x0 = o.c - o.w / 2;
      const x1 = o.c + o.w / 2;
      [x0 + fw / 2, x1 - fw / 2].forEach(x => {
        const m = addMesh('kusen', boxGeo(fw, h, depth), matFrame, holder);
        m.position.set(x, o.b, 0);
        m.userData.isCutawayWall = true;
      });
      const topBar = addMesh('kusen', boxGeo(o.w + 0.04, fw, depth), matFrame, holder);
      topBar.position.set(o.c, o.t - fw, 0);
      topBar.userData.hideOnCutaway = true;

      if (o.type === 'window') {
        addMesh('kusen', boxGeo(o.w + 0.14, fw * 1.1, depth + 0.08), matSill, holder).position.set(o.c, o.b - 0.01, 0);
        const glass = addMesh('kusen', boxGeo(o.w - fw * 2, h - fw * 2, 0.025), matGlass, holder, { castShadow: false });
        glass.position.set(o.c, o.b + fw, 0);
        glass.userData.isCutawayWall = true;
      } else {
        const zOff = def.interior ? 0 : 0.025;
        const lf = addMesh('kusen', boxGeo(o.w - fw * 2, h - fw, 0.048), matLeaf, holder);
        lf.position.set(o.c, o.b, zOff);
        lf.userData.isCutawayWall = true;
        addMesh('kusen', boxGeo(0.035, 0.24, 0.13), matHandle, holder).position.set(o.c + (o.w * 0.32), o.b + 0.98, zOff + 0.02);
      }
    });
  });
}

function hipRoofGeometry(a, b, h) {
  const r = Math.max(a - b, 0.001);
  const A = [-a, 0, b], B = [a, 0, b], C = [a, 0, -b], D = [-a, 0, -b];
  const R1 = [-r, h, 0], R2 = [r, h, 0];
  const pos = [], uvs = [];
  const pushTri = (p1, p2, p3, isSide) => {
    [p1, p2, p3].forEach(p => {
      pos.push(p[0], p[1], p[2]);
      if (!isSide) {
        const slopeDist = Math.hypot(p[1], b - Math.abs(p[2]));
        uvs.push((p[0] + a) * 0.55, slopeDist * 0.65);
      } else {
        const slopeDist = Math.hypot(p[1], a - Math.abs(p[0]));
        uvs.push((p[2] + b) * 0.55, slopeDist * 0.65);
      }
    });
  };
  pushTri(A, B, R2, false); pushTri(A, R2, R1, false);
  pushTri(C, D, R1, false); pushTri(C, R1, R2, false);
  pushTri(B, C, R2, true);  pushTri(D, A, R1, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.computeVertexNormals();
  return g;
}

function gableRoofGeometry(a, b, h) {
  const A = [-a, 0, b], B = [a, 0, b], C = [a, 0, -b], D = [-a, 0, -b];
  const R1 = [-a, h, 0], R2 = [a, h, 0];
  const pos = [], uvs = [];
  const pushTri = (p1, p2, p3) => {
    [p1, p2, p3].forEach(p => {
      pos.push(p[0], p[1], p[2]);
      const slopeDist = Math.hypot(p[1], b - Math.abs(p[2]));
      uvs.push((p[0] + a) * 0.55, slopeDist * 0.65);
    });
  };
  pushTri(A, B, R2); pushTri(A, R2, R1);
  pushTri(C, D, R1); pushTri(C, R1, R2);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.computeVertexNormals();
  return g;
}

function buildAtap(L, W, H, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const roofCol = isSU ? SKETCHUP_PALETTE.atap : rabColor;

  const matRoof = makeMat('atap', roofCol, { roughness: 0.58, metalness: 0.12, side: THREE.DoubleSide, map: ENGINE.textures.roofTile });
  const matRidge = makeMat('atap', SKETCHUP_PALETTE.nokAtap, { roughness: 0.55 });
  const matFascia = makeMat('atap', SKETCHUP_PALETTE.lisplang, { roughness: 0.45 });
  const matTruss = makeMat('atap', '#94a3b8', { roughness: 0.4, metalness: 0.5 });

  const overhang = 0.72;
  const pitch = THREE.MathUtils.degToRad(30);
  const alongX = L >= W;
  const halfLen = (alongX ? L : W) / 2;
  const halfWid = (alongX ? W : L) / 2;
  const a = halfLen + overhang;
  const b = halfWid + overhang;
  const h = b * Math.tan(pitch);
  const r = ENGINE.roofType === 'pelana' ? a : Math.max(a - b, 0.001);

  const holder = new THREE.Group();
  holder.position.y = ELEV.FLOOR + H;
  if (!alongX) holder.rotation.y = Math.PI / 2;
  ENGINE.buildingGroup.add(holder);

  [-halfLen * 0.65, 0, halfLen * 0.65].forEach(tx => {
    addMesh('atap', boxGeo(0.06, 0.12, halfWid * 2), matTruss, holder).position.set(tx, 0.02, 0);
    addMesh('atap', boxGeo(0.06, h * 0.85, 0.08), matTruss, holder).position.set(tx, 0.02, 0);
  });

  const roofGeo = ENGINE.roofType === 'pelana' ? gableRoofGeometry(a, b, h) : hipRoofGeometry(a, b, h);
  addMesh('atap', roofGeo, matRoof, holder);
  addMesh('atap', boxGeo(r * 2 + 0.12, 0.16, 0.24), matRidge, holder).position.set(0, h - 0.06, 0);

  [b, -b].forEach(z => {
    addMesh('atap', boxGeo(2 * a + 0.08, 0.22, 0.05), matFascia, holder).position.set(0, -0.14, z);
    addMesh('atap', boxGeo(2 * a + 0.10, 0.08, 0.07), matRidge, holder).position.set(0, -0.02, z);
  });

  if (ENGINE.roofType === 'perisai') {
    [a, -a].forEach(x => {
      addMesh('atap', boxGeo(0.05, 0.22, 2 * b + 0.08), matFascia, holder).position.set(x, -0.14, 0);
      addMesh('atap', boxGeo(0.07, 0.08, 2 * b + 0.10), matRidge, holder).position.set(x, -0.02, 0);
    });
  } else {
    const gableCol = isSU ? SKETCHUP_PALETTE.dindingExt : (APP.timeline.dinding ? APP.timeline.dinding.color : roofCol);
    const matGable = makeMat('atap', gableCol, { roughness: 0.86, side: THREE.DoubleSide, map: ENGINE.textures.plaster });
    [halfLen, -halfLen].forEach(x => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([x, 0, halfWid, x, 0, -halfWid, x, h * 0.96, 0]), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0.5, 1]), 2));
      g.computeVertexNormals();
      addMesh('atap', g, matGable, holder);
    });
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 6B. DESAIN INTERIOR REALISTIS (SOFA, MEJA, LEMARI, KITCHEN SET, TEMPAT TIDUR)
// ─────────────────────────────────────────────────────────────────────────────────────
function buildInteriorFurniture(L, W, fy) {
  const cat = 'lantai_finishing';
  const presetB = STUDIO.layoutPreset === 'B';

  const matWood = makeMat(cat, '#854d27', { roughness: 0.45, map: ENGINE.textures.wood });
  const matLightWood = makeMat(cat, '#d97706', { roughness: 0.5, map: ENGINE.textures.wood });
  const matDarkWood = makeMat(cat, '#451a03', { roughness: 0.48 });
  const matSofa = makeMat(cat, presetB ? '#0f766e' : '#334155', { roughness: 0.85, map: ENGINE.textures.fabric });
  const matPillow = makeMat(cat, '#f59e0b', { roughness: 0.8 });
  const matRug = makeMat(cat, '#e0f2fe', { roughness: 0.95, map: ENGINE.textures.rug });
  const matGlassTbl = makeMat(cat, '#bae6fd', { roughness: 0.1, metalness: 0.3, opacity: 0.65 });
  const matScreen = makeMat(cat, '#090d16', { roughness: 0.15, metalness: 0.6 });
  const matCabinet = makeMat(cat, '#f8fafc', { roughness: 0.4 });
  const matGraniteTop = makeMat(cat, '#1e293b', { roughness: 0.2, metalness: 0.25 });
  const matSteel = makeMat(cat, '#cbd5e1', { roughness: 0.25, metalness: 0.75 });
  const matBedSheet = makeMat(cat, '#f8fafc', { roughness: 0.85, map: ENGINE.textures.fabric });
  const matDuvet = makeMat(cat, presetB ? '#0284c7' : '#059669', { roughness: 0.82, map: ENGINE.textures.fabric });
  const matWardrobe = makeMat(cat, '#f1f5f9', { roughness: 0.45 });

  // ── 1. RUANG TAMU (LIVING ROOM — Kuadran Depan Kiri: x ∈ [-L/2, 0], z ∈ [0, W/2])
  if (STUDIO.showLivingRoom) {
    const lrGroup = new THREE.Group();
    const lrX = -L * 0.25;
    const lrZ = W * 0.24;
    lrGroup.position.set(lrX, fy, lrZ);
    if (presetB) lrGroup.rotation.y = Math.PI / 2;
    ENGINE.buildingGroup.add(lrGroup);

    // Karpet Ruang Tamu
    addMesh(cat, boxGeo(2.3, 0.015, 1.7), matRug, lrGroup).position.set(0, 0, 0);

    // Sofa L-Shape Modern + Sandaran + Bantal
    addMesh(cat, boxGeo(2.0, 0.40, 0.80), matSofa, lrGroup).position.set(-0.1, 0, -0.55); // Dudukan utama
    addMesh(cat, boxGeo(0.75, 0.40, 1.35), matSofa, lrGroup).position.set(-0.72, 0, -0.28); // Chaise L
    addMesh(cat, boxGeo(2.0, 0.45, 0.18), matSofa, lrGroup).position.set(-0.1, 0.40, -0.86); // Sandaran belakang
    addMesh(cat, boxGeo(0.16, 0.32, 0.80), matSofa, lrGroup).position.set(0.85, 0.28, -0.55); // Sandaran tangan kanan
    addMesh(cat, boxGeo(0.16, 0.32, 1.35), matSofa, lrGroup).position.set(-1.02, 0.28, -0.28); // Sandaran tangan kiri
    // Bantal Sofa
    [-0.55, 0.0, 0.50].forEach(px => {
      addMesh(cat, boxGeo(0.32, 0.30, 0.12), matPillow, lrGroup).position.set(px, 0.42, -0.72);
    });

    // Meja Tamu (Coffee Table Kayu + Kaca)
    addMesh(cat, boxGeo(1.05, 0.36, 0.55), matWood, lrGroup).position.set(0.15, 0, 0.15);
    addMesh(cat, boxGeo(1.12, 0.04, 0.62), matGlassTbl, lrGroup).position.set(0.15, 0.36, 0.15);

    // Bufet / Credenza TV + Smart TV 55" + Standing Lamp
    addMesh(cat, boxGeo(1.75, 0.48, 0.42), matWood, lrGroup).position.set(0.1, 0, 0.85);
    addMesh(cat, boxGeo(1.35, 0.78, 0.06), matScreen, lrGroup).position.set(0.1, 0.55, 0.85);
    // Standing Lamp Sudut
    addMesh(cat, cylGeo(0.03, 0.16, 1.45, 10), matDarkWood, lrGroup).position.set(-1.05, 0, 0.75);
    addMesh(cat, cylGeo(0.18, 0.24, 0.32, 12), matPillow, lrGroup).position.set(-1.05, 1.35, 0.75);
  }

  // ── 2. KITCHEN SET LENGKAP & RUANG MAKAN (Kuadran Depan Kanan: x ∈ [0, L/2], z ∈ [0, W/2])
  if (STUDIO.showKitchenDining) {
    const kdGroup = new THREE.Group();
    ENGINE.buildingGroup.add(kdGroup);

    // A. Kitchen Set L-Shape menempel di dinding sekat tengah (z ≈ 0.38) & dinding kanan (x ≈ L/2 - 0.42)
    const ksZ = 0.42;
    const ksLen = clamp(L * 0.36, 2.2, 3.4);
    const ksX = L / 2 - ksLen / 2 - 0.15;

    // Kabinet Bawah (Base Cabinet) + Top Table Granit Hitam
    addMesh(cat, boxGeo(ksLen, 0.82, 0.60), matCabinet, kdGroup).position.set(ksX, fy, ksZ);
    addMesh(cat, boxGeo(ksLen + 0.04, 0.05, 0.64), matGraniteTop, kdGroup).position.set(ksX, fy + 0.82, ksZ);
    // Garis pintu kabinet bawah kayu
    addMesh(cat, boxGeo(ksLen - 0.06, 0.70, 0.03), matLightWood, kdGroup).position.set(ksX, fy + 0.06, ksZ + 0.30);

    // Kitchen Sink (Bak Cuci Piring Stainless) + Keran Leher Angsa
    addMesh(cat, boxGeo(0.65, 0.06, 0.44), matSteel, kdGroup).position.set(ksX - ksLen * 0.22, fy + 0.84, ksZ);
    addMesh(cat, cylGeo(0.02, 0.02, 0.28, 8), matSteel, kdGroup).position.set(ksX - ksLen * 0.22, fy + 0.88, ksZ - 0.18);

    // Kompor Tanam Kaca Hitam + Cooker Hood (Penghisap Asap Stainless)
    const stoveX = ksX + ksLen * 0.22;
    addMesh(cat, boxGeo(0.68, 0.06, 0.44), matScreen, kdGroup).position.set(stoveX, fy + 0.84, ksZ);
    addMesh(cat, boxGeo(0.72, 0.14, 0.48), matSteel, kdGroup).position.set(stoveX, fy + 1.52, ksZ);
    addMesh(cat, boxGeo(0.28, 0.55, 0.26), matSteel, kdGroup).position.set(stoveX, fy + 1.66, ksZ - 0.08);

    // Kabinet Gantung Atas (Upper Wall Cabinet)
    addMesh(cat, boxGeo(ksLen * 0.52, 0.68, 0.36), matCabinet, kdGroup).position.set(ksX - ksLen * 0.22, fy + 1.48, ksZ - 0.10);
    addMesh(cat, boxGeo(ksLen * 0.50, 0.60, 0.03), matLightWood, kdGroup).position.set(ksX - ksLen * 0.22, fy + 1.52, ksZ + 0.08);

    // Kulkas 2 Pintu (Refrigerator Silver Tinggi 1.78m) di samping Kitchen Set
    const fridgeX = ksX - ksLen / 2 - 0.42;
    addMesh(cat, boxGeo(0.72, 1.78, 0.68), matSteel, kdGroup).position.set(fridgeX, fy, ksZ + 0.04);
    addMesh(cat, boxGeo(0.03, 0.85, 0.04), matGraniteTop, kdGroup).position.set(fridgeX + 0.02, fy + 0.82, ksZ + 0.39);

    // B. Meja Makan Kayu Jati + 4 Kursi Makan (di tengah ruang makan)
    const dtX = L * 0.24;
    const dtZ = W * 0.28;
    const dtGroup = new THREE.Group();
    dtGroup.position.set(dtX, fy, dtZ);
    if (presetB) dtGroup.rotation.y = Math.PI / 2;
    kdGroup.add(dtGroup);

    // Daun Meja Makan + 4 Kaki Meja
    addMesh(cat, boxGeo(1.45, 0.06, 0.85), matWood, dtGroup).position.set(0, 0.72, 0);
    [[-0.62, -0.34], [0.62, -0.34], [-0.62, 0.34], [0.62, 0.34]].forEach(([lx, lz]) => {
      addMesh(cat, boxGeo(0.07, 0.72, 0.07), matDarkWood, dtGroup).position.set(lx, 0, lz);
    });
    // 4 Kursi Makan
    [[-0.36, -0.58, 0], [0.36, -0.58, 0], [-0.36, 0.58, Math.PI], [0.36, 0.58, Math.PI]].forEach(([cx, cz, rot]) => {
      const ch = new THREE.Group();
      ch.position.set(cx, 0, cz);
      ch.rotation.y = rot;
      addMesh(cat, boxGeo(0.44, 0.45, 0.42), matLightWood, ch).position.set(0, 0, 0); // Dudukan & kaki
      addMesh(cat, boxGeo(0.44, 0.46, 0.06), matWood, ch).position.set(0, 0.45, -0.18); // Sandaran kursi
      dtGroup.add(ch);
    });
  }

  // ── 3. KAMAR TIDUR UTAMA & KAMAR ANAK + LEMARI PAKAIAN (Belakang: z ∈ [-W/2, 0])
  if (STUDIO.showBedroom) {
    // A. Kamar Tidur Utama (Belakang Kiri: x ∈ [-L/2, 0], z ∈ [-W/2, 0])
    const mbGroup = new THREE.Group();
    mbGroup.position.set(-L * 0.25, fy, -W * 0.25);
    ENGINE.buildingGroup.add(mbGroup);

    // Tempat Tidur Queen/King Size (Dipan Kayu + Headboard + Kasur + Selimut + 2 Bantal)
    const bedZ = -W * 0.25 + 1.15;
    addMesh(cat, boxGeo(1.75, 0.28, 2.05), matWood, mbGroup).position.set(0, 0, bedZ); // Dipan
    addMesh(cat, boxGeo(1.78, 1.05, 0.12), matDarkWood, mbGroup).position.set(0, 0, bedZ - 0.98); // Headboard
    addMesh(cat, boxGeo(1.62, 0.22, 1.90), matBedSheet, mbGroup).position.set(0, 0.28, bedZ + 0.02); // Kasur putih
    addMesh(cat, boxGeo(1.64, 0.24, 1.25), matDuvet, mbGroup).position.set(0, 0.28, bedZ + 0.34); // Selimut Duvet
    [-0.42, 0.42].forEach(px => {
      addMesh(cat, boxGeo(0.55, 0.12, 0.36), matPillow, mbGroup).position.set(px, 0.50, bedZ - 0.68); // Bantal tidur
    });

    // Lemari Pakaian Besar 3 Pintu (Wardrobe Tinggi 2.05m)
    const wardX = -L * 0.25 + 0.32;
    addMesh(cat, boxGeo(0.58, 2.05, 1.65), matWardrobe, mbGroup).position.set(wardX, 0, 0.1);
    addMesh(cat, boxGeo(0.04, 1.92, 1.55), matLightWood, mbGroup).position.set(wardX + 0.29, 0.06, 0.1); // Pintu lemari
    addMesh(cat, boxGeo(0.06, 0.35, 0.04), matGraniteTop, mbGroup).position.set(wardX + 0.31, 0.95, 0.1); // Gagang lemari

    // Meja Rias / Meja Kerja + Kursi di Kamar Utama
    const deskX = L * 0.25 - 0.38;
    addMesh(cat, boxGeo(0.52, 0.75, 1.10), matWood, mbGroup).position.set(deskX, 0, 0.25);
    addMesh(cat, boxGeo(0.42, 0.45, 0.42), matPillow, mbGroup).position.set(deskX - 0.42, 0, 0.25);

    // B. Kamar Tidur Kedua (Belakang Kanan: x ∈ [0, L/2], z ∈ [-W/2, 0])
    const sbGroup = new THREE.Group();
    sbGroup.position.set(L * 0.25, fy, -W * 0.25);
    ENGINE.buildingGroup.add(sbGroup);

    // Tempat Tidur Single/Double + Lemari Pakaian 2 Pintu + Meja Belajar
    addMesh(cat, boxGeo(1.28, 0.28, 1.95), matWood, sbGroup).position.set(0.15, 0, bedZ);
    addMesh(cat, boxGeo(1.30, 0.95, 0.10), matDarkWood, sbGroup).position.set(0.15, 0, bedZ - 0.94);
    addMesh(cat, boxGeo(1.18, 0.20, 1.82), matBedSheet, sbGroup).position.set(0.15, 0.28, bedZ + 0.02);
    addMesh(cat, boxGeo(1.20, 0.22, 1.15), matDuvet, sbGroup).position.set(0.15, 0.28, bedZ + 0.34);
    addMesh(cat, boxGeo(0.58, 0.12, 0.35), matPillow, sbGroup).position.set(0.15, 0.48, bedZ - 0.65);

    // Lemari Pakaian Kamar Kedua
    addMesh(cat, boxGeo(0.55, 1.95, 1.25), matWardrobe, sbGroup).position.set(L * 0.25 - 0.36, 0, 0.15);
    addMesh(cat, boxGeo(0.04, 1.82, 1.15), matWood, sbGroup).position.set(L * 0.25 - 0.64, 0.06, 0.15);
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 6C. DESAIN EKSTERIOR REALISTIS (LANTAI, PAGAR BESI, TAMAN, POHON & KARAKTER ORANG)
// ─────────────────────────────────────────────────────────────────────────────────────
function buildLantaiFinishing(L, W, rabColor) {
  const isSU = ENGINE.visualStyle === 'sketchup';
  const floorCol = isSU ? SKETCHUP_PALETTE.lantai : rabColor;
  const cat = 'lantai_finishing';

  const texFloor = ENGINE.textures.tile.clone();
  texFloor.needsUpdate = true;
  texFloor.repeat.set(L / 2.4, W / 2.4);
  const matGranit = makeMat(cat, floorCol, { roughness: 0.22, metalness: 0.08, map: texFloor });

  const texTeras = ENGINE.textures.tile.clone();
  texTeras.needsUpdate = true;
  texTeras.repeat.set((L * 0.42) / 2.0, 1);
  const matTeras = makeMat(cat, floorCol, { roughness: 0.28, map: texTeras });

  const matRumput = makeMat(cat, '#86efac', { roughness: 0.95, map: ENGINE.textures.grass });
  const matPaving = makeMat(cat, '#cbd5e1', { roughness: 0.9, map: ENGINE.textures.paving });
  const matWallFence = makeMat(cat, '#f1f5f9', { roughness: 0.85 });
  const matStoneFence = makeMat(cat, '#475569', { roughness: 0.88, map: ENGINE.textures.naturalStone });
  const matIronFence = makeMat(cat, '#1e293b', { roughness: 0.35, metalness: 0.7 });

  const doorX = -L / 2 + L * 0.36;
  const fy = ELEV.FLOOR + 0.04;

  // 1. Lantai Granit Interior & Teras Depan
  addMesh(cat, boxGeo(L - 0.16, 0.04, W - 0.16), matGranit).position.set(0, ELEV.FLOOR, 0);
  addMesh(cat, boxGeo(L * 0.42, ELEV.FLOOR - ELEV.PONDASI_TOP + 0.04, 2.0), matTeras)
    .position.set(doorX, ELEV.PONDASI_TOP, W / 2 + 1.075);
  addMesh(cat, boxGeo(1.7, 0.42, 0.42), matPaving).position.set(doorX, 0, W / 2 + 2.28);
  addMesh(cat, boxGeo(1.9, 0.22, 0.42), matPaving).position.set(doorX, 0, W / 2 + 2.68);

  // 2. Rumput Halaman & Carport Paving Block
  addMesh(cat, boxGeo(L + 8, 0.05, W + 10), matRumput).position.set(0, 0, 1);
  const pathStart = W / 2 + 2.88;
  const pathEnd = W / 2 + 6;
  addMesh(cat, boxGeo(1.5, 0.07, pathEnd - pathStart), matPaving)
    .position.set(doorX, 0, (pathStart + pathEnd) / 2);
  addMesh(cat, boxGeo(3.4, 0.07, 5.4), matPaving).position.set(L / 2 + 2.1, 0, W / 2 + 3.3);

  // 3. Panggil Generator Furnitur Interior (Ruang Tamu, Kitchen Set, Kamar Tidur)
  buildInteriorFurniture(L, W, fy);

  // 4. Pagar Keliling, Kisi Besi Hollow Minimalis & Pintu Gerbang Geser Carport
  if (STUDIO.showExteriorFence) {
    const fenceZ = W / 2 + 5.95;
    const leftEdge = -L / 2 - 3.9;
    const rightEdge = L / 2 + 3.9;
    const backEdge = -W / 2 - 3.9;

    // Tembok Pagar Samping Kiri, Kanan & Belakang
    addMesh(cat, boxGeo(0.16, 1.55, W + 9.9), matWallFence).position.set(leftEdge, 0.05, 1.0);
    addMesh(cat, boxGeo(0.16, 1.55, W + 9.9), matWallFence).position.set(rightEdge, 0.05, 1.0);
    addMesh(cat, boxGeo(L + 7.9, 1.55, 0.16), matWallFence).position.set(0, 0.05, backEdge);

    // Pagar Depan: Tembok Bawah + Pilar Batu Alam + Kisi-Kisi Besi Hollow Hitam Minimalis
    const frontSpanW = (doorX - 0.85) - leftEdge;
    if (frontSpanW > 0.5) {
      const midFrontX = leftEdge + frontSpanW / 2;
      addMesh(cat, boxGeo(frontSpanW, 0.65, 0.18), matWallFence).position.set(midFrontX, 0.05, fenceZ);
      // 5 Baris Besi Hollow Horizontal di atas tembok pagar depan
      for (let b = 0; b < 5; b++) {
        addMesh(cat, boxGeo(frontSpanW, 0.04, 0.05), matIronFence).position.set(midFrontX, 0.78 + b * 0.13, fenceZ);
      }
    }

    // Pilar-Pilar Batu Alam Pagar Depan + Topi Pilar
    [leftEdge, doorX - 0.85, doorX + 0.85, L / 2 + 0.35, rightEdge].forEach(px => {
      addMesh(cat, boxGeo(0.44, 1.55, 0.44), matStoneFence).position.set(px, 0.05, fenceZ);
      addMesh(cat, boxGeo(0.52, 0.08, 0.52), matWallFence).position.set(px, 1.60, fenceZ);
    });

    // Pintu Gerbang Geser Besi Minimalis di Depan Carport
    const gateW = rightEdge - (L / 2 + 0.35) - 0.4;
    const gateX = (L / 2 + 0.35) + gateW / 2 + 0.2;
    addMesh(cat, boxGeo(gateW, 1.38, 0.06), matIronFence).position.set(gateX, 0.08, fenceZ - 0.12);
  }

  // 5. Vegetasi Lanskap: Pepohonan Rindang, Pohon Palem, Semak Perdu, Bunga & Pot Teras
  if (STUDIO.showVegetation) {
    buildExteriorVegetation(L, W, doorX);
  }

  // 6. Karakter Manusia 3D Realistis (Arsitek & Pemilik Rumah)
  if (STUDIO.showCharacters) {
    // Arsitek di jalur taman depan
    buildRealisticCharacter(cat, doorX - 1.15, 0.05, W / 2 + 4.1, 0.35, {
      role: 'architect', shirt: '#1e3a8a', pants: '#334155', helmet: true
    });
    // Pemilik rumah di teras depan / ruang tamu
    buildRealisticCharacter(cat, doorX + 0.55, ELEV.FLOOR + 0.04, W / 2 + 1.15, -0.4, {
      role: 'owner', shirt: '#0d9488', pants: '#1e293b', helmet: false
    });
  }
}

/** Membangun pepohonan berlapis, pohon palem, semak pangkas, bunga & pot tanaman teras. */
function buildExteriorVegetation(L, W, doorX) {
  const cat = 'lantai_finishing';
  const matTrunk = makeMat(cat, '#78350f', { roughness: 0.9, map: ENGINE.textures.wood });
  const matLeafDark = makeMat(cat, '#15803d', { roughness: 0.78, flatShading: true });
  const matLeafMid = makeMat(cat, '#22c55e', { roughness: 0.78, flatShading: true });
  const matLeafLight = makeMat(cat, '#4ade80', { roughness: 0.78, flatShading: true });
  const matPot = makeMat(cat, '#b45309', { roughness: 0.75 });
  const matStoneBox = makeMat(cat, '#475569', { roughness: 0.88, map: ENGINE.textures.naturalStone });
  const matFlowerRed = makeMat(cat, '#f43f5e', { roughness: 0.7 });
  const matFlowerYel = makeMat(cat, '#fbbf24', { roughness: 0.7 });

  // A. 4 Pohon Rindang Bercabang Multi-Tajuk
  const treeCoords = [
    [-L / 2 - 2.3, W / 2 + 3.6, 1.15],
    [-L / 2 - 2.5, -W / 2 - 1.8, 1.25],
    [L / 2 + 2.4, -W / 2 - 1.8, 1.05],
    [-L / 2 - 2.6, 0.4, 0.92]
  ];
  treeCoords.forEach(([x, z, sc]) => {
    addMesh(cat, cylGeo(0.11 * sc, 0.18 * sc, 1.65 * sc, 8), matTrunk).position.set(x, 0.05, z);
    const c1 = new THREE.DodecahedronGeometry(0.95 * sc, 1);
    c1.translate(0, 0.95 * sc, 0);
    addMesh(cat, c1, matLeafDark).position.set(x, 1.35 * sc, z);

    const c2 = new THREE.DodecahedronGeometry(0.72 * sc, 1);
    c2.translate(0, 0.72 * sc, 0);
    addMesh(cat, c2, matLeafMid).position.set(x + 0.35 * sc, 2.05 * sc, z + 0.2 * sc);

    const c3 = new THREE.DodecahedronGeometry(0.62 * sc, 1);
    c3.translate(0, 0.62 * sc, 0);
    addMesh(cat, c3, matLeafLight).position.set(x - 0.3 * sc, 2.25 * sc, z - 0.22 * sc);
  });

  // B. Pohon Palem Hias di dekat Carport Depan
  const palmX = L / 2 + 0.25, palmZ = W / 2 + 4.4;
  addMesh(cat, cylGeo(0.09, 0.14, 1.75, 8), matTrunk).position.set(palmX, 0.05, palmZ);
  for (let a = 0; a < 6; a++) {
    const frond = new THREE.Group();
    frond.position.set(palmX, 1.78, palmZ);
    frond.rotation.y = (a * Math.PI) / 3;
    const leaf = addMesh(cat, boxGeo(0.22, 0.05, 0.95), matLeafMid, frond);
    leaf.position.set(0, 0, 0.45);
    leaf.rotation.x = 0.35;
    ENGINE.buildingGroup.add(frond);
  }

  // C. Planter Box Batu Alam + Semak Bunga Warna-Warni di Bawah Jendela Depan
  const winX = -L / 2 + L * 0.72;
  addMesh(cat, boxGeo(1.75, 0.45, 0.48), matStoneBox).position.set(winX, ELEV.PONDASI_TOP, W / 2 + 0.32);
  addMesh(cat, boxGeo(1.58, 0.28, 0.34), matLeafMid).position.set(winX, ELEV.PONDASI_TOP + 0.45, W / 2 + 0.32);
  [-0.5, -0.15, 0.2, 0.52].forEach((fx, idx) => {
    addMesh(cat, boxGeo(0.14, 0.12, 0.14), idx % 2 === 0 ? matFlowerRed : matFlowerYel)
      .position.set(winX + fx, ELEV.PONDASI_TOP + 0.73, W / 2 + 0.32);
  });

  // D. Barisan Semak Perdu Hias (Hedge Bushes) di Tepi Jalan Masuk & Pagar Depan
  for (let i = 0; i < 4; i++) {
    const bz = W / 2 + 3.1 + i * 0.68;
    const bushGeo = new THREE.DodecahedronGeometry(0.28, 1);
    bushGeo.translate(0, 0.25, 0);
    addMesh(cat, bushGeo, i % 2 === 0 ? matLeafMid : matLeafLight).position.set(doorX - 0.95, 0.05, bz);
  }

  // E. 2 Pot Tanaman Terakota Mengapit Tangga Teras Depan
  [doorX - 1.05, doorX + 1.05].forEach(px => {
    addMesh(cat, cylGeo(0.22, 0.15, 0.38, 10), matPot).position.set(px, ELEV.FLOOR + 0.04, W / 2 + 1.85);
    const bush = new THREE.DodecahedronGeometry(0.26, 1);
    bush.translate(0, 0.26, 0);
    addMesh(cat, bush, matLeafDark).position.set(px, ELEV.FLOOR + 0.40, W / 2 + 1.85);
  });
}

/**
 * Membangun Karakter Manusia 3D Realistis Terartikulasi (Tinggi ±1.72m):
 * Sepatu, Kaki Kiri/Kanan, Badan/Jas, Leher, Kepala, Rambut/Helm Proyek, Bahu, Lengan & Tablet.
 */
function buildRealisticCharacter(cat, x, y, z, rotY, opts = {}) {
  const person = new THREE.Group();
  person.position.set(x, y, z);
  person.rotation.y = rotY || 0;
  ENGINE.buildingGroup.add(person);

  const matSkin = makeMat(cat, '#f3c6a5', { roughness: 0.65 });
  const matShirt = makeMat(cat, opts.shirt || '#1e3a8a', { roughness: 0.75 });
  const matPants = makeMat(cat, opts.pants || '#334155', { roughness: 0.8 });
  const matShoes = makeMat(cat, '#0f172a', { roughness: 0.5 });
  const matHair = makeMat(cat, '#1c1917', { roughness: 0.85 });
  const matHelmet = makeMat(cat, '#f8fafc', { roughness: 0.3 });
  const matTablet = makeMat(cat, '#0284c7', { roughness: 0.2, metalness: 0.5 });

  // Sepatu Kiri & Kanan
  [-0.09, 0.09].forEach(lx => {
    addMesh(cat, boxGeo(0.11, 0.08, 0.22), matShoes, person).position.set(lx, 0, 0.03);
    // Tungkai Kaki / Celana
    addMesh(cat, cylGeo(0.068, 0.055, 0.72, 8), matPants, person).position.set(lx, 0.08, 0);
  });

  // Pinggul & Torso Baju/Blazer
  addMesh(cat, boxGeo(0.32, 0.14, 0.19), matPants, person).position.set(0, 0.76, 0);
  addMesh(cat, boxGeo(0.36, 0.52, 0.20), matShirt, person).position.set(0, 0.90, 0);

  // Leher & Kepala Bulat Proporsional
  addMesh(cat, cylGeo(0.055, 0.06, 0.09, 8), matSkin, person).position.set(0, 1.42, 0);
  const headGeo = new THREE.SphereGeometry(0.115, 12, 12);
  headGeo.translate(0, 0.115, 0);
  addMesh(cat, headGeo, matSkin, person).position.set(0, 1.49, 0);

  // Helm Proyek Putih (Arsitek) atau Rambut (Pemilik Rumah)
  if (opts.helmet) {
    const helmGeo = new THREE.SphereGeometry(0.125, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
    helmGeo.translate(0, 0.11, 0);
    addMesh(cat, helmGeo, matHelmet, person).position.set(0, 1.52, 0);
    addMesh(cat, boxGeo(0.24, 0.025, 0.28), matHelmet, person).position.set(0, 1.62, 0.02);
  } else {
    const hairGeo = new THREE.SphereGeometry(0.12, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62);
    hairGeo.translate(0, 0.11, 0);
    addMesh(cat, hairGeo, matHair, person).position.set(0, 1.51, -0.01);
  }

  // Lengan Kiri & Lengan Kanan + Tangan
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.22, 1.38, 0);
  leftArm.rotation.x = opts.helmet ? -0.55 : -0.12;
  addMesh(cat, cylGeo(0.048, 0.042, 0.52, 8), matShirt, leftArm).position.set(0, -0.50, 0);
  addMesh(cat, boxGeo(0.07, 0.08, 0.07), matSkin, leftArm).position.set(0, -0.56, 0);
  if (opts.helmet) {
    // Tablet Gambar Kerja BIM di tangan arsitek
    addMesh(cat, boxGeo(0.22, 0.02, 0.16), matTablet, leftArm).position.set(0.08, -0.56, 0.08);
  }
  person.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.22, 1.38, 0);
  rightArm.rotation.x = 0.12;
  addMesh(cat, cylGeo(0.048, 0.042, 0.52, 8), matShirt, rightArm).position.set(0, -0.50, 0);
  addMesh(cat, boxGeo(0.07, 0.08, 0.07), matSkin, rightArm).position.set(0, -0.56, 0);
  person.add(rightArm);
}

function buildSiteHelpers(L, W, H) {
  const G = ENGINE.helperGroup;
  const ox = -L / 2 - 4.0, oz = W / 2 + 6.0;
  const addAxis = (p1, p2, hex) => {
    const g = new THREE.BufferGeometry().setFromPoints([p1, p2]);
    G.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: hex })));
  };
  addAxis(new THREE.Vector3(ox, 0.03, oz), new THREE.Vector3(ox + L + 10, 0.03, oz), 0xef4444);
  addAxis(new THREE.Vector3(ox, 0.03, oz), new THREE.Vector3(ox, 0.03, oz - W - 12), 0x22c55e);
  addAxis(new THREE.Vector3(ox, 0.0, oz), new THREE.Vector3(ox, H + 6, oz), 0x3b82f6);

  const lblDepan = makeLabelSprite('▲ TAMPAK DEPAN', '#22d3ee');
  lblDepan.position.set(-L / 2 + L * 0.36, 0.65, W / 2 + 7.2);
  G.add(lblDepan);

  const lblPanjang = makeLabelSprite(`← Panjang ${formatFixed(L, 2)} m →`, '#38bdf8');
  lblPanjang.scale.set(3.2, 0.8, 1);
  lblPanjang.position.set(0, 0.55, -W / 2 - 1.6);
  G.add(lblPanjang);

  const lblLebar = makeLabelSprite(`← Lebar ${formatFixed(W, 2)} m →`, '#34d399');
  lblLebar.scale.set(3.0, 0.78, 1);
  lblLebar.position.set(L / 2 + 2.2, 0.55, -0.5);
  G.add(lblLebar);
}

function fitSunToBuilding() {
  const { L, W, H } = APP.dims;
  const s = Math.max(L, W) / 2 + 10;
  const sun = ENGINE.sun;
  if (STUDIO.lightingMode === 'day') {
    sun.position.set(L * 0.9 + 9, 18 + H * 2, W * 0.8 + 11);
  }
  sun.target.position.set(0, 1, 0);
  const cam = sun.shadow.camera;
  cam.left = -s; cam.right = s; cam.top = s; cam.bottom = -s;
  cam.near = 0.5;
  cam.far = 140;
  cam.updateProjectionMatrix();
}

function rebuildProcedural3DBuilding() {
  const E = ENGINE;
  if (!E.renderer) return;
  clearGroup(E.buildingGroup);
  clearGroup(E.helperGroup);
  E.catMeshes = {};
  E.catMaterials = {};
  E.pickables = [];

  const { L, W, H } = APP.dims;
  const tl = APP.timeline;
  const color = cat => (tl[cat] && tl[cat].color) || DEFAULT_COLORS[cat];

  if (tl.pondasi) buildPondasi(L, W, color('pondasi'));
  if (tl.sloof) buildSloof(L, W, color('sloof'));
  if (tl.kolom) buildKolom(L, W, H, color('kolom'));
  if (tl.dinding) buildDinding(L, W, H, color('dinding'));
  if (tl.kusen) buildKusen(L, W, H, color('kusen'));
  if (tl.atap) buildAtap(L, W, H, color('atap'));
  if (tl.lantai_finishing) buildLantaiFinishing(L, W, color('lantai_finishing'));
  buildSiteHelpers(L, W, H);
  rebuildRoomLights();
  fitSunToBuilding();
  renderLegend();
}

function toggleRoofType() {
  ENGINE.roofType = ENGINE.roofType === 'perisai' ? 'pelana' : 'perisai';
  $('roofToggleBtn').textContent = '⛰️ Atap: ' + (ENGINE.roofType === 'perisai' ? 'Perisai' : 'Pelana');
  rebuildProcedural3DBuilding();
  update4DState(APP.currentWeek);
  toast('Tipe atap diubah ke ' + (ENGINE.roofType === 'perisai' ? 'Perisai (hip roof).' : 'Pelana (gable roof).'), 'info', 2500);
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 7. ANIMATOR TIMELINE 4D & PENYESUAIAN MODE CUTAWAY INTERIOR
// ─────────────────────────────────────────────────────────────────────────────────────
function update4DState(week) {
  week = clamp(toNum(week, 0), 0, APP.maxMinggu);
  APP.currentWeek = week;

  let serapan = 0;
  APP.items.forEach(it => {
    it._progress = itemProgress(it, week);
    serapan += it.subtotal * it._progress;
  });
  APP.serapan = serapan;

  Object.keys(APP.timeline).forEach(cat => {
    const g = APP.timeline[cat];
    const dur = g.selesai - g.mulai + 1;
    let state, scaleY, factor;
    if (week < g.mulai - 0.99) {
      state = 'hidden'; scaleY = 0.001; factor = 0;
    } else if (week >= g.selesai) {
      state = 'done'; scaleY = 1; factor = 1;
    } else {
      state = 'progress';
      scaleY = clamp((week - (g.mulai - 1)) / dur, 0.03, 1);
      factor = 0.78;
    }
    g.state = state;
    g.progress = state === 'done' ? 1 : (state === 'hidden' ? 0 : clamp((week - (g.mulai - 1)) / dur, 0, 1));

    (ENGINE.catMeshes[cat] || []).forEach(m => {
      // Penanganan khusus saat Mode Dollhouse / Cutaway Interior aktif
      if (STUDIO.cutawayInterior) {
        if (cat === 'atap' || m.userData.hideOnCutaway) {
          m.visible = false;
          return;
        }
        if (m.userData.isCutawayWall) {
          m.visible = state !== 'hidden';
          const cutScale = m.userData.isInteriorWall ? 0.52 : 0.34;
          m.scale.y = Math.min(scaleY, cutScale);
          return;
        }
      }
      m.visible = state !== 'hidden';
      m.scale.y = scaleY;
    });

    (ENGINE.catMaterials[cat] || []).forEach(mat => {
      mat.opacity = mat.userData.baseOpacity * factor;
      mat.depthWrite = factor >= 1 && mat.userData.baseOpacity >= 1;
    });
  });

  updateWeekUI();
}

function setWeek(w) {
  update4DState(w);
}

function onSliderInput(value) {
  if (APP.playing) setPlaying(false);
  setWeek(toNum(value, 0));
}

function togglePlay() {
  if (!APP.items.length) return;
  if (!APP.playing && APP.currentWeek >= APP.maxMinggu - 0.001) setWeek(0);
  setPlaying(!APP.playing);
}

function setPlaying(on) {
  APP.playing = !!on;
  $('playBtn').classList.toggle('is-playing', APP.playing);
  $('playIcon').textContent = APP.playing ? '❚❚' : '▶';
}

function resetTimeline() {
  setPlaying(false);
  setWeek(0);
}

function configureSlider() {
  const slider = $('timeSlider');
  slider.max = APP.maxMinggu;
  const max = APP.maxMinggu;
  const step = max <= 16 ? 1 : (max <= 32 ? 2 : Math.ceil(max / 12));
  const ticks = [];
  for (let w = 0; w <= max; w += step) ticks.push(`<span>M${w}</span>`);
  if ((max % step) !== 0) ticks.push(`<span>M${max}</span>`);
  $('sliderTicks').innerHTML = ticks.join('');
}

const throttledWeekExtras = throttleTrailing(() => {
  updateChartMarker();
  if (ENGINE.selectedCat) refreshAHSPCard();
}, 140);

function updateWeekUI() {
  const w = APP.currentWeek;
  const max = APP.maxMinggu;
  const timePct = max > 0 ? w / max * 100 : 0;
  const planPct = APP.totalBiaya > 0 ? APP.serapan / APP.totalBiaya * 100 : 0;

  const slider = $('timeSlider');
  if (Math.abs(toNum(slider.value) - w) > 1e-6) slider.value = w;
  slider.style.setProperty('--fill', timePct + '%');
  $('sliderWeekLabel').textContent = `Minggu ${w.toFixed(1)} / ${max}`;

  $('badgeWeek').textContent = w.toFixed(1);
  $('badgeMaxWeek').textContent = max;
  $('badgeProgressBar').style.width = planPct.toFixed(2) + '%';
  $('badgePlanPct').textContent = formatFixed(planPct, 1) + '%';
  $('badgePhase').innerHTML = phaseHtml(planPct);

  $('kpiSerapan').textContent = formatRp(APP.serapan);
  $('kpiSerapanSub').textContent = `${formatFixed(planPct, 1)}% • Minggu ${w.toFixed(1)}`;
  $('kpiSerapanBar').style.width = planPct.toFixed(2) + '%';

  $('curveWeekLabel').textContent = 'M ' + w.toFixed(1);
  $('statPlan').textContent = formatFixed(planPct, 1) + '%';

  updateLegendStates();
  updateCardStatuses();
  throttledWeekExtras();
}

function phaseHtml(planPct) {
  const running = CATEGORY_ORDER.filter(c => APP.timeline[c] && APP.timeline[c].state === 'progress');
  if (running.length) {
    return running.map(c => {
      const g = APP.timeline[c];
      return `<span style="color:${g.color}">●</span> ${escapeHtml(CATEGORY_META[c].label)} <b class="text-cyan-300">${Math.round(g.progress * 100)}%</b>`;
    }).join('<span class="text-slate-600"> · </span>');
  }
  if (!APP.items.length) return 'Tidak ada item RAB.';
  if (planPct >= 99.99) return '✅ Seluruh pekerjaan selesai (100%)';
  if (APP.currentWeek < 0.01) return '📋 Persiapan — belum ada pekerjaan fisik';
  return '⏸️ Jeda antar-pekerjaan';
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 8. KAMERA (PRESET + INTERIOR WALKTHROUGH + TWEEN)
// ─────────────────────────────────────────────────────────────────────────────────────
function setCameraPreset(name, instant) {
  if (!ENGINE.camera) return;
  const { L, W, H } = APP.dims;
  const d = Math.max(L, W, 6);
  let target = new THREE.Vector3(0, ELEV.FLOOR + H * 0.45, 0);
  let pos;
  if (name === 'atas') {
    pos = new THREE.Vector3(0.001, d * 2.1 + H + 6, 0.05);
  } else if (name === 'depan') {
    pos = new THREE.Vector3(0, ELEV.FLOOR + H * 0.8, W / 2 + d * 1.5 + 4);
  } else if (name === 'interior') {
    target = new THREE.Vector3(0, ELEV.FLOOR + 0.9, 0);
    pos = new THREE.Vector3(0, ELEV.FLOOR + H * 2.6 + 4.5, W * 0.95 + 4.5);
  } else {
    name = 'iso';
    pos = new THREE.Vector3(d * 1.15 + 4, d * 0.85 + H + 2, d * 1.3 + 5);
  }
  APP.cameraView = name;
  document.querySelectorAll('.cam-btn[data-cam]').forEach(b => b.classList.toggle('active', b.dataset.cam === name));
  tweenCamera(pos, target, instant ? 0 : 750);
}

function tweenCamera(pos, target, ms) {
  const E = ENGINE;
  if (!ms) {
    E.camera.position.copy(pos);
    E.controls.target.copy(target);
    E.controls.update();
    E.camTween = null;
    return;
  }
  E.camTween = { fromPos: E.camera.position.clone(), toPos: pos, fromTgt: E.controls.target.clone(), toTgt: target, t0: performance.now(), ms };
}

function stepCamTween() {
  const tw = ENGINE.camTween;
  const k = clamp((performance.now() - tw.t0) / tw.ms, 0, 1);
  const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  ENGINE.camera.position.lerpVectors(tw.fromPos, tw.toPos, e);
  ENGINE.controls.target.lerpVectors(tw.fromTgt, tw.toTgt, e);
  if (k >= 1) ENGINE.camTween = null;
}

function focusSelectedCategory() {
  const meshes = ENGINE.catMeshes[ENGINE.selectedCat];
  if (!meshes || !meshes.length) return;
  const box = new THREE.Box3();
  meshes.forEach(m => {
    const s = m.scale.y;
    m.scale.y = 1;
    m.updateMatrixWorld(true);
    box.expandByObject(m);
    m.scale.y = s;
    m.updateMatrixWorld(true);
  });
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  const dir = ENGINE.camera.position.clone().sub(ENGINE.controls.target).normalize();
  tweenCamera(center.clone().add(dir.multiplyScalar(Math.max(size * 1.05, 6))), center, 700);
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 9. RAYCASTING KLIK 3D + KALKULATOR AHSP SNI
// ─────────────────────────────────────────────────────────────────────────────────────
const AHSP_LIBRARY = {
  batu_kali: {
    nama: 'Pasangan Pondasi Batu Belah 1PC : 4PS', ref: 'SNI 2836:2008 • AHSP PUPR', unit: 'm3',
    bahan: [['Batu Belah', 1.2, 'm³', 'batu'], ['Semen Portland (PC)', 163, 'kg', 'semen'], ['Pasir Pasang', 0.52, 'm³', 'pasir']],
    upah: [['Pekerja', 1.5, 'OH', 'pekerja'], ['Tukang Batu', 0.75, 'OH', 'tukang'], ['Kepala Tukang', 0.075, 'OH', 'tukang'], ['Mandor', 0.075, 'OH', 'mandor']]
  },
  galian: {
    nama: 'Galian Tanah Pondasi (kedalaman ≤ 1 m)', ref: 'SNI 2835:2008', unit: 'm3',
    bahan: [],
    upah: [['Pekerja', 0.75, 'OH', 'pekerja'], ['Mandor', 0.025, 'OH', 'mandor']]
  },
  urugan: {
    nama: 'Urugan Pasir Bawah Pondasi / Lantai', ref: 'SNI 2835:2008', unit: 'm3',
    bahan: [['Pasir Urug', 1.2, 'm³', 'pasir']],
    upah: [['Pekerja', 0.3, 'OH', 'pekerja'], ['Mandor', 0.01, 'OH', 'mandor']]
  },
  beton_k225: {
    nama: 'Beton Mutu K-225 (fc′ 19,3 MPa)', ref: 'SNI 7394:2008', unit: 'm3',
    bahan: [['Semen Portland (PC)', 371, 'kg', 'semen'], ['Pasir Beton', 0.499, 'm³', 'pasir'], ['Kerikil / Split', 0.776, 'm³', 'kerikil'], ['Air', 215, 'liter', 'lain']],
    upah: [['Pekerja', 1.65, 'OH', 'pekerja'], ['Tukang Batu', 0.275, 'OH', 'tukang'], ['Kepala Tukang', 0.028, 'OH', 'tukang'], ['Mandor', 0.083, 'OH', 'mandor']]
  },
  beton_sloof: {
    nama: 'Beton Bertulang Sloof K-225 (beton + besi ±150 kg/m³ + bekisting ±13,3 m²/m³)', ref: 'SNI 7394:2008 (beton, pembesian, bekisting)', unit: 'm3',
    bahan: [['Semen Portland (PC)', 371, 'kg', 'semen'], ['Pasir Beton', 0.499, 'm³', 'pasir'], ['Kerikil / Split', 0.776, 'm³', 'kerikil'],
      ['Besi Beton', 157.5, 'kg', 'besi'], ['Kawat Beton', 2.25, 'kg', 'lain'], ['Kayu Bekisting Kelas III', 0.6, 'm³', 'lain'],
      ['Paku 5–12 cm', 4.0, 'kg', 'lain'], ['Minyak Bekisting', 1.33, 'liter', 'lain']],
    upah: [['Pekerja', 9.63, 'OH', 'pekerja'], ['Tukang Batu', 0.275, 'OH', 'tukang'], ['Tukang Besi', 1.05, 'OH', 'tukang'],
      ['Tukang Kayu', 3.47, 'OH', 'tukang'], ['Kepala Tukang', 0.48, 'OH', 'tukang'], ['Mandor', 0.49, 'OH', 'mandor']]
  },
  beton_kolom: {
    nama: 'Beton Bertulang Kolom K-225 (beton + besi ±200 kg/m³ + bekisting ±20 m²/m³)', ref: 'SNI 7394:2008 (beton, pembesian, bekisting)', unit: 'm3',
    bahan: [['Semen Portland (PC)', 371, 'kg', 'semen'], ['Pasir Beton', 0.499, 'm³', 'pasir'], ['Kerikil / Split', 0.776, 'm³', 'kerikil'],
      ['Besi Beton', 210, 'kg', 'besi'], ['Kawat Beton', 3.0, 'kg', 'lain'], ['Kayu Bekisting & Balok', 1.1, 'm³', 'lain'],
      ['Plywood 9 mm', 7, 'lembar', 'lain'], ['Paku 5–12 cm', 8.0, 'kg', 'lain'], ['Dolken Kayu', 40, 'batang', 'lain']],
    upah: [['Pekerja', 16.25, 'OH', 'pekerja'], ['Tukang Batu', 0.275, 'OH', 'tukang'], ['Tukang Besi', 1.4, 'OH', 'tukang'],
      ['Tukang Kayu', 6.6, 'OH', 'tukang'], ['Kepala Tukang', 0.83, 'OH', 'tukang'], ['Mandor', 0.82, 'OH', 'mandor']]
  },
  bata: {
    nama: 'Pasangan Dinding Bata Merah 1PC : 4PS', ref: 'SNI 6897:2008', unit: 'm2',
    bahan: [['Bata Merah', 70, 'buah', 'bata'], ['Semen Portland (PC)', 11.5, 'kg', 'semen'], ['Pasir Pasang', 0.043, 'm³', 'pasir']],
    upah: [['Pekerja', 0.3, 'OH', 'pekerja'], ['Tukang Batu', 0.1, 'OH', 'tukang'], ['Kepala Tukang', 0.01, 'OH', 'tukang'], ['Mandor', 0.015, 'OH', 'mandor']]
  },
  dinding_lengkap: {
    nama: 'Pasangan Bata Merah 1PC:4PS + Plester 15 mm & Acian (2 sisi)', ref: 'SNI 6897:2008 • SNI 2837:2008', unit: 'm2',
    bahan: [['Bata Merah', 70, 'buah', 'bata'], ['Semen Portland (PC)', 30.48, 'kg', 'semen'], ['Pasir Pasang', 0.091, 'm³', 'pasir']],
    upah: [['Pekerja', 1.3, 'OH', 'pekerja'], ['Tukang Batu', 0.6, 'OH', 'tukang'], ['Kepala Tukang', 0.06, 'OH', 'tukang'], ['Mandor', 0.065, 'OH', 'mandor']]
  },
  plesteran: {
    nama: 'Plesteran 1PC : 4PS tebal 15 mm', ref: 'SNI 2837:2008', unit: 'm2',
    bahan: [['Semen Portland (PC)', 6.24, 'kg', 'semen'], ['Pasir Pasang', 0.024, 'm³', 'pasir']],
    upah: [['Pekerja', 0.3, 'OH', 'pekerja'], ['Tukang Batu', 0.15, 'OH', 'tukang'], ['Kepala Tukang', 0.015, 'OH', 'tukang'], ['Mandor', 0.015, 'OH', 'mandor']]
  },
  acian: {
    nama: 'Acian Semen', ref: 'SNI 2837:2008', unit: 'm2',
    bahan: [['Semen Portland (PC)', 3.25, 'kg', 'semen']],
    upah: [['Pekerja', 0.2, 'OH', 'pekerja'], ['Tukang Batu', 0.1, 'OH', 'tukang'], ['Kepala Tukang', 0.01, 'OH', 'tukang'], ['Mandor', 0.01, 'OH', 'mandor']]
  },
  cat: {
    nama: 'Pengecatan Tembok Baru (plamir, cat dasar, 2× cat penutup)', ref: 'SNI 2839:2008', unit: 'm2',
    bahan: [['Plamir Tembok', 0.1, 'kg', 'lain'], ['Cat Dasar', 0.1, 'kg', 'lain'], ['Cat Penutup', 0.26, 'kg', 'lain']],
    upah: [['Pekerja', 0.02, 'OH', 'pekerja'], ['Tukang Cat', 0.063, 'OH', 'tukang'], ['Kepala Tukang', 0.0063, 'OH', 'tukang'], ['Mandor', 0.0025, 'OH', 'mandor']]
  },
  kusen_kayu: {
    nama: 'Pembuatan & Pemasangan Kusen Kayu Kelas II (Kamper)', ref: 'SNI 3434:2008', unit: 'm3',
    bahan: [['Kayu Kamper Balok', 1.2, 'm³', 'lain'], ['Paku 10–12 cm', 1.25, 'kg', 'lain'], ['Lem Kayu', 1.0, 'kg', 'lain']],
    upah: [['Pekerja', 6, 'OH', 'pekerja'], ['Tukang Kayu', 18, 'OH', 'tukang'], ['Kepala Tukang', 1.8, 'OH', 'tukang'], ['Mandor', 0.3, 'OH', 'mandor']]
  },
  kusen_alu: {
    nama: 'Pemasangan Kusen Aluminium 4″', ref: 'AHSP Permen PUPR (pendekatan)', unit: "m'",
    bahan: [['Profil Aluminium 4″', 1.1, "m'", 'lain'], ['Sekrup Fixing', 4, 'buah', 'lain'], ['Sealant', 0.05, 'tube', 'lain']],
    upah: [['Pekerja', 0.075, 'OH', 'pekerja'], ['Tukang Aluminium', 0.15, 'OH', 'tukang'], ['Kepala Tukang', 0.015, 'OH', 'tukang'], ['Mandor', 0.004, 'OH', 'mandor']]
  },
  atap_rangka: {
    nama: 'Rangka Atap Baja Ringan C75 + Reng', ref: 'AHSP Permen PUPR (pendekatan)', unit: 'm2',
    bahan: [['Profil C75.75', 3.5, "m'", 'lain'], ['Reng R30.45', 3.8, "m'", 'lain'], ['Sekrup Baja Ringan', 15, 'buah', 'lain']],
    upah: [['Pekerja', 0.1, 'OH', 'pekerja'], ['Tukang Baja Ringan', 0.2, 'OH', 'tukang'], ['Kepala Tukang', 0.02, 'OH', 'tukang'], ['Mandor', 0.005, 'OH', 'mandor']]
  },
  genteng_metal: {
    nama: 'Penutup Atap Genteng Metal', ref: 'AHSP Permen PUPR (pendekatan)', unit: 'm2',
    bahan: [['Genteng Metal', 2.0, 'lembar', 'lain'], ['Sekrup Roofing', 8, 'buah', 'lain']],
    upah: [['Pekerja', 0.05, 'OH', 'pekerja'], ['Tukang', 0.1, 'OH', 'tukang'], ['Kepala Tukang', 0.01, 'OH', 'tukang'], ['Mandor', 0.0025, 'OH', 'mandor']]
  },
  atap_lengkap: {
    nama: 'Rangka Baja Ringan + Penutup Genteng Metal', ref: 'AHSP Permen PUPR (pendekatan)', unit: 'm2',
    bahan: [['Profil C75.75', 3.5, "m'", 'lain'], ['Reng R30.45', 3.8, "m'", 'lain'], ['Genteng Metal', 2.0, 'lembar', 'lain'], ['Sekrup', 23, 'buah', 'lain']],
    upah: [['Pekerja', 0.15, 'OH', 'pekerja'], ['Tukang', 0.3, 'OH', 'tukang'], ['Kepala Tukang', 0.03, 'OH', 'tukang'], ['Mandor', 0.0075, 'OH', 'mandor']]
  },
  lantai_granit: {
    nama: 'Pemasangan Lantai Granit 60 × 60 cm', ref: 'AHSP Permen PUPR A.4.4.3', unit: 'm2',
    bahan: [['Granit 60×60', 2.92, 'buah', 'lain'], ['Semen Portland (PC)', 10, 'kg', 'semen'], ['Pasir Pasang', 0.045, 'm³', 'pasir'], ['Semen Warna (nat)', 1.3, 'kg', 'lain']],
    upah: [['Pekerja', 0.7, 'OH', 'pekerja'], ['Tukang Batu', 0.35, 'OH', 'tukang'], ['Kepala Tukang', 0.035, 'OH', 'tukang'], ['Mandor', 0.035, 'OH', 'mandor']]
  },
  paving: {
    nama: 'Pemasangan Paving Block K-300 t = 6 cm', ref: 'AHSP Permen PUPR (pendekatan)', unit: 'm2',
    bahan: [['Paving Block K-300', 1.0, 'm²', 'lain'], ['Pasir Alas', 0.05, 'm³', 'pasir']],
    upah: [['Pekerja', 0.25, 'OH', 'pekerja'], ['Tukang Batu', 0.125, 'OH', 'tukang'], ['Mandor', 0.0125, 'OH', 'mandor']]
  }
};

const AHSP_RULES = [
  [/\bcat\b|pengecatan/i, 'cat'],
  [/(bata|batako|hebel).*(plester|\baci)|(plester|\baci).*(bata|batako|hebel)/i, 'dinding_lengkap'],
  [/\bacian\b|\baci\b/i, 'acian'],
  [/plester/i, 'plesteran'],
  [/bata|batako|hebel/i, 'bata'],
  [/galian/i, 'galian'],
  [/urug/i, 'urugan'],
  [/batu\s*kali|batu\s*belah|pondasi/i, 'batu_kali'],
  [/kolom/i, 'beton_kolom'],
  [/sloof|balok/i, 'beton_sloof'],
  [/beton|\bcor\b|lantai\s*kerja/i, 'beton_k225'],
  [/alumin/i, 'kusen_alu'],
  [/kusen|pintu|jendela/i, 'kusen_kayu'],
  [/(baja\s*ringan|rangka).*(genteng|penutup)|(genteng|penutup).*(baja\s*ringan|rangka)/i, 'atap_lengkap'],
  [/baja\s*ringan|rangka\s*atap|kuda/i, 'atap_rangka'],
  [/genteng|penutup\s*atap|spandek|seng/i, 'genteng_metal'],
  [/paving/i, 'paving'],
  [/granit|keramik|lantai|tegel|homogen/i, 'lantai_granit']
];
const AHSP_CATEGORY_FALLBACK = {
  pondasi: 'batu_kali', sloof: 'beton_sloof', kolom: 'beton_kolom', dinding: 'dinding_lengkap',
  kusen: 'kusen_kayu', atap: 'atap_lengkap', lantai_finishing: 'lantai_granit'
};
const AHSP_SUMMARY = [
  { tag: 'semen', label: 'Semen PC', unit: 'sak', d: 1, conv: v => v / SAK_SEMEN_KG },
  { tag: 'pasir', label: 'Pasir', unit: 'm³', d: 2 },
  { tag: 'batu', label: 'Batu Belah', unit: 'm³', d: 2 },
  { tag: 'kerikil', label: 'Kerikil/Split', unit: 'm³', d: 2 },
  { tag: 'besi', label: 'Besi Beton', unit: 'kg', d: 1 },
  { tag: 'bata', label: 'Bata Merah', unit: 'buah', d: 0 },
  { tag: 'tukang', label: 'Tenaga Tukang', unit: 'HOK', d: 1 },
  { tag: 'pekerja', label: 'Pekerja', unit: 'HOK', d: 1 }
];

function computeAHSP(item) {
  let key = null;
  for (const [re, k] of AHSP_RULES) {
    if (re.test(item.uraian)) { key = k; break; }
  }
  if (!key) key = AHSP_CATEGORY_FALLBACK[item.kategori];
  const def = key && AHSP_LIBRARY[key];
  if (!def) return null;

  const p = item._progress || 0;
  const mapLine = grup => ([nama, koef, satuan, tag]) => ({
    grup, nama, koef, satuan, tag, total: koef * item.volume, terpasang: koef * item.volume * p
  });
  const lines = def.bahan.map(mapLine('Bahan')).concat(def.upah.map(mapLine('Upah')));
  const summary = AHSP_SUMMARY.map(s => {
    const raw = lines.filter(l => l.tag === s.tag).reduce((acc, l) => acc + l.total, 0);
    const done = lines.filter(l => l.tag === s.tag).reduce((acc, l) => acc + l.terpasang, 0);
    return Object.assign({}, s, { value: s.conv ? s.conv(raw) : raw, done: s.conv ? s.conv(done) : done });
  }).filter(s => s.value > 0);
  const itemUnit = normUnit(item.satuan);
  const unitMismatch = !!itemUnit && itemUnit !== normUnit(def.unit);
  return { key, def, lines, summary, unitMismatch };
}

function onPointerMove(e) {
  ENGINE.lastMoveEvent = e;
  if (ENGINE.hoverPending || ENGINE.pointerDown) return;
  ENGINE.hoverPending = true;
  requestAnimationFrame(() => {
    ENGINE.hoverPending = false;
    const hit = pickObject(ENGINE.lastMoveEvent);
    ENGINE.hoverCat = hit ? hit.object.userData.kategori : null;
    ENGINE.renderer.domElement.style.cursor = hit ? 'pointer' : '';
  });
}

function pickObject(evt) {
  const E = ENGINE;
  if (!E.renderer || !evt) return null;
  const rect = E.renderer.domElement.getBoundingClientRect();
  E.pointer.set(((evt.clientX - rect.left) / rect.width) * 2 - 1, -((evt.clientY - rect.top) / rect.height) * 2 + 1);
  E.raycaster.setFromCamera(E.pointer, E.camera);
  const hits = E.raycaster.intersectObjects(E.pickables.filter(m => m.visible), false);
  return hits.length ? hits[0] : null;
}

function onCanvasClick(evt) {
  const hit = pickObject(evt);
  if (hit && hit.object.userData.kategori) showAHSPCard(hit.object.userData.kategori);
  else hideAHSPCard();
}

function focusCategory(cat) {
  if (!APP.timeline[cat]) return;
  showAHSPCard(cat);
  if (ENGINE.catMeshes[cat]) focusSelectedCategory();
}

function showAHSPCard(cat) {
  const g = APP.timeline[cat];
  if (!g) return;
  if (ENGINE.selectedCat !== cat) ENGINE.ahspOpen.clear();
  ENGINE.selectedCat = cat;
  $('ahspCard').classList.remove('hidden');
  refreshAHSPCard();
  APP.items.forEach((it, i) => {
    const card = $('card-' + i);
    if (card && it.kategori === cat) {
      card.classList.remove('is-flash');
      void card.offsetWidth;
      card.classList.add('is-flash');
    }
  });
}

function hideAHSPCard() {
  ENGINE.selectedCat = null;
  $('ahspCard').classList.add('hidden');
}

function rememberAhspDetails(el) {
  const id = el.dataset.id;
  if (el.open) ENGINE.ahspOpen.add(id); else ENGINE.ahspOpen.delete(id);
}

function refreshAHSPCard() {
  const cat = ENGINE.selectedCat;
  const g = cat && APP.timeline[cat];
  if (!g) { hideAHSPCard(); return; }
  const meta = CATEGORY_META[cat];
  $('ahspDot').style.background = g.color;
  $('ahspDot').style.boxShadow = `0 0 12px ${g.color}`;
  $('ahspTitle').textContent = `${meta.icon} ${meta.label}`;
  const stateTxt = g.state === 'done'
    ? '<span class="status-badge st-done">✔ Selesai 100%</span>'
    : g.state === 'progress'
      ? `<span class="status-badge st-run">⚙ Berjalan ${Math.round(g.progress * 100)}%</span>`
      : '<span class="status-badge st-idle">○ Belum Dimulai</span>';
  $('ahspStatus').innerHTML = `${stateTxt} <span class="text-slate-400 ml-1">Jadwal M${g.mulai}–M${g.selesai} • ${g.items.length} item • ${formatRp(g.subtotal)}</span>`;

  $('ahspBody').innerHTML = g.items.map(it => {
    const a = computeAHSP(it);
    const pct = it._progress * 100;
    const head = `
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="text-[10px] font-mono text-cyan-300">${escapeHtml(it.id)}</div>
          <div class="text-[12.5px] font-semibold text-slate-100 leading-snug">${escapeHtml(it.uraian)}</div>
        </div>
        <span class="status-badge ${pct >= 99.99 ? 'st-done' : pct > 0 ? 'st-run' : 'st-idle'}">${formatFixed(pct, 0)}%</span>
      </div>
      <div class="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[11px] mt-2 text-slate-400">
        <div>Volume</div><div class="text-right text-slate-200 font-semibold tabular-nums">${formatNum(it.volume, 2)} ${escapeHtml(it.satuan)}</div>
        <div>Harga Satuan</div><div class="text-right text-slate-200 tabular-nums">${formatRp(it.hargaSatuan)}</div>
        <div>Jumlah Harga</div><div class="text-right text-emerald-300 font-bold tabular-nums">${formatRp(it.subtotal)}</div>
        <div>Bobot • Jadwal</div><div class="text-right text-slate-200 tabular-nums">${formatFixed(it.bobot, 2)}% • M${it.mingguMulai}–M${itemEnd(it)}</div>
        <div>Serapan s/d M ${APP.currentWeek.toFixed(1)}</div><div class="text-right text-cyan-300 font-semibold tabular-nums">${formatRp(it.subtotal * it._progress)}</div>
      </div>`;
    if (!a) {
      return `<div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3">${head}
        <div class="mt-2 text-[11px] text-slate-500">AHSP spesifik belum tersedia untuk item ini.</div></div>`;
    }
    const chips = a.summary.map(s => `
      <div class="ahsp-chip">
        <div class="l">${s.label}</div>
        <div class="v">${formatNum(s.value, s.d)} <span class="text-[10px] text-slate-400 font-semibold">${s.unit}</span></div>
        <div class="text-[9.5px] text-cyan-300/80 tabular-nums">terpasang ${formatNum(s.done, s.d)}</div>
      </div>`).join('');
    let lastGroup = '';
    const rows = a.lines.map(l => {
      const grp = l.grup !== lastGroup ? `<tr class="grp"><td colspan="4">${l.grup === 'Bahan' ? '🧱 Bahan' : '👷 Upah / Tenaga'}</td></tr>` : '';
      lastGroup = l.grup;
      return `${grp}<tr><td>${escapeHtml(l.nama)}</td><td class="num">${formatNum(l.koef, 4)}</td>
        <td class="num">${formatNum(l.total, 2)} ${escapeHtml(l.satuan)}</td><td class="num text-cyan-300">${formatNum(l.terpasang, 2)}</td></tr>`;
    }).join('');
    const warn = a.unitMismatch
      ? `<div class="mt-1.5 text-[10.5px] text-amber-300">⚠️ Satuan item (${escapeHtml(it.satuan)}) berbeda dengan satuan AHSP (${escapeHtml(a.def.unit)}) — periksa konversi volume.</div>`
      : '';
    const openAttr = ENGINE.ahspOpen.has(it.id) ? ' open' : '';
    return `<div class="rounded-xl border border-slate-800 bg-slate-950/60 p-3">${head}
      <div class="mt-2.5 text-[10.5px] text-slate-400 leading-snug">📘 <b class="text-slate-200">${escapeHtml(a.def.nama)}</b><br>
        <span class="text-slate-500">${escapeHtml(a.def.ref)} • koefisien per 1 ${escapeHtml(a.def.unit)}</span></div>
      ${warn}
      <div class="grid grid-cols-2 gap-1.5 mt-2">${chips}</div>
      <details class="mt-2"${openAttr} data-id="${escapeHtml(it.id)}" ontoggle="rememberAhspDetails(this)">
        <summary class="text-[11px] text-cyan-300 cursor-pointer select-none font-semibold">Rincian koefisien AHSP</summary>
        <table class="ahsp-table mt-1.5">
          <thead><tr><th>Komponen</th><th class="text-right">Koef</th><th class="text-right">Kebutuhan</th><th class="text-right">s/d Mg ini</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </details>
    </div>`;
  }).join('') + `<p class="text-[10px] text-slate-500 leading-snug">Koefisien mengacu SNI 2008 / AHSP Permen PUPR (pendekatan indikatif). 1 sak semen = ${SAK_SEMEN_KG} kg. HOK = Hari Orang Kerja.</p>`;
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 10. PANEL KANAN — TAB 1: TABEL RAB (EDITABLE)
// ─────────────────────────────────────────────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  $('tab-rab').classList.toggle('hidden', name !== 'rab');
  $('tab-kurva').classList.toggle('hidden', name !== 'kurva');
  if (name === 'kurva' && sCurveChart) requestAnimationFrame(() => sCurveChart.resize());
}

function renderRABTable() {
  const list = $('rabList');
  $('rabMeta').textContent = `Sumber: ${APP.meta.spreadsheetName || '—'} › ${APP.meta.sheetName || 'Data_RAB_4D'}`;
  $('rabSyncInfo').textContent = `${APP.items.length} item • sinkron ${APP.meta.syncedAt || '—'}`;
  const link = $('sheetLink');
  if (APP.meta.spreadsheetUrl) { link.href = APP.meta.spreadsheetUrl; link.classList.remove('hidden'); }
  else link.classList.add('hidden');

  if (!APP.items.length) {
    list.innerHTML = `<div class="text-center py-12 px-6">
      <div class="text-4xl mb-2">🗂️</div>
      <p class="text-sm text-slate-300 font-semibold">Sheet Data_RAB_4D masih kosong</p>
      <p class="text-xs text-slate-500 mt-1">Jalankan menu <b>🏗️ SIRANCANG-AI → 1. Inisialisasi</b> di Google Sheets atau gunakan <b>✨ AI Parse RAB</b>.</p>
    </div>`;
    updateLiveTotals();
    return;
  }

  const field = (i, label, key, value, step, min) => `
    <label class="block min-w-0">
      <span class="rab-field-label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
      <input type="number" class="rab-input" id="in-${key}-${i}" value="${value}" step="${step}" min="${min}"
             oninput="onRABInput(${i}, '${key}', this.value)">
    </label>`;

  list.innerHTML = APP.items.map((it, i) => `
    <div id="card-${i}" class="rab-card">
      <div class="flex items-start gap-3">
        <div class="mt-0.5 w-1.5 self-stretch rounded-full shrink-0" style="background:${it.warna};box-shadow:0 0 12px ${it.warna}88"></div>
        <div class="flex-1 min-w-0">
          <div class="flex flex-wrap items-center gap-1.5 mb-1">
            <span class="font-mono text-[10px] font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 rounded px-1.5 py-0.5">${escapeHtml(it.id)}</span>
            <span class="text-[9.5px] uppercase tracking-wider text-slate-400 bg-slate-800/80 rounded px-1.5 py-0.5">${escapeHtml(CATEGORY_META[it.kategori].label)}</span>
            <span id="status-${i}" class="status-badge st-idle">—</span>
          </div>
          <p class="text-[12.5px] font-medium text-slate-100 leading-snug">${escapeHtml(it.uraian)}</p>
        </div>
        <div class="text-right shrink-0">
          <div id="sub-${i}" class="text-[13px] font-extrabold text-emerald-300 tabular-nums">${formatRp(it.subtotal)}</div>
          <div id="bobot-${i}" class="text-[10px] text-slate-400 tabular-nums">Bobot ${formatFixed(it.bobot, 2)}%</div>
          ${it.kategori !== 'lainnya' ? `<button type="button" onclick="focusCategory('${it.kategori}')" class="mt-0.5 text-[10px] text-cyan-300 hover:text-cyan-100 font-semibold">🔍 AHSP 3D</button>` : '<span class="text-[9.5px] text-slate-600">non-3D</span>'}
        </div>
      </div>
      <div class="grid grid-cols-[1fr_1.35fr_0.8fr_0.8fr] gap-2 mt-2.5">
        ${field(i, 'Volume (' + (it.satuan || '-') + ')', 'volume', it.volume, 'any', 0)}
        ${field(i, 'Harga Satuan (Rp)', 'hargaSatuan', it.hargaSatuan, 'any', 0)}
        ${field(i, 'Mg Mulai', 'mingguMulai', it.mingguMulai, 1, 1)}
        ${field(i, 'Mg Selesai', 'mingguSelesai', it.mingguSelesai, 1, 1)}
      </div>
      <div class="mt-2.5 h-1 rounded-full bg-slate-800 overflow-hidden">
        <div id="pbar-${i}" class="h-full rounded-full transition-[width] duration-200" style="width:0%;background:${it.warna}"></div>
      </div>
    </div>`).join('');
  updateLiveTotals();
}

function onRABInput(idx, key, value) {
  const it = APP.items[idx];
  if (!it) return;
  const v = toNum(value, NaN);
  if (!isFinite(v)) return;
  if (key === 'volume' || key === 'hargaSatuan') it[key] = Math.max(0, v);
  else it[key] = Math.max(1, Math.round(v));

  const invalid = it.mingguSelesai < it.mingguMulai;
  ['mingguMulai', 'mingguSelesai'].forEach(k => $(`in-${k}-${idx}`).classList.toggle('is-invalid', invalid));
  const orig = APP.original[idx] || {};
  $(`in-${key}-${idx}`).classList.toggle('is-changed', orig[key] !== it[key]);

  recalcTotals();
  markDirty();
  APP.items.forEach((x, i) => {
    const sub = $('sub-' + i);
    if (sub) sub.textContent = formatRp(x.subtotal);
    const bb = $('bobot-' + i);
    if (bb) bb.textContent = `Bobot ${formatFixed(x.bobot, 2)}%`;
  });
  updateLiveTotals();
  updateKPIs();
  scheduleLocalRebuild();
}

let rebuildTimer = null;
function scheduleLocalRebuild() {
  clearTimeout(rebuildTimer);
  rebuildTimer = setTimeout(() => {
    APP.dims = computeParametricDimensions(APP.items);
    APP.currentWeek = clamp(APP.currentWeek, 0, APP.maxMinggu);
    configureSlider();
    rebuildProcedural3DBuilding();
    updateChart();
    runRuleAudit();
    renderAudit();
    updateKPIs();
    update4DState(APP.currentWeek);
  }, 450);
}

function markDirty() {
  APP.dirty = APP.items.some((it, i) => {
    const o = APP.original[i] || {};
    return o.volume !== it.volume || o.hargaSatuan !== it.hargaSatuan || o.mingguMulai !== it.mingguMulai || o.mingguSelesai !== it.mingguSelesai;
  });
  $('dirtyNote').classList.toggle('hidden', !APP.dirty);
  setSyncStatus(APP.dirty ? 'dirty' : (HAS_GAS ? 'synced' : 'demo'));
}

function updateLiveTotals() {
  $('rabTotalLive').textContent = formatRp(APP.totalBiaya);
}

function updateCardStatuses() {
  APP.items.forEach((it, i) => {
    const st = $('status-' + i);
    if (!st) return;
    const p = it._progress;
    if (p >= 0.9999) { st.className = 'status-badge st-done'; st.textContent = '✔ Selesai'; }
    else if (p > 0) { st.className = 'status-badge st-run'; st.textContent = `⚙ Berjalan ${Math.round(p * 100)}%`; }
    else { st.className = 'status-badge st-idle'; st.textContent = '○ Belum Mulai'; }
    $('pbar-' + i).style.width = (p * 100).toFixed(1) + '%';
    $('card-' + i).classList.toggle('is-running', p > 0 && p < 0.9999);
  });
}

async function saveRABToSheet() {
  if (APP.busy || !APP.items.length) return;
  let fixed = 0;
  APP.items.forEach(it => { if (it.mingguSelesai < it.mingguMulai) { it.mingguSelesai = it.mingguMulai; fixed++; } });
  if (fixed) toast(`${fixed} jadwal terbalik dikoreksi otomatis (Minggu Selesai = Minggu Mulai).`, 'warning');

  const payload = APP.items.map(it => ({
    id: it.id, row: it.row, volume: it.volume, hargaSatuan: it.hargaSatuan,
    mingguMulai: it.mingguMulai, mingguSelesai: it.mingguSelesai
  }));
  setBusy(true);
  setSyncStatus('syncing');
  $('saveBtnText').innerHTML = '<span class="spin">◌</span> Menyimpan ke Google Sheets…';
  try {
    const res = await callServer('updateRABDataToSheet', payload);
    applyServerData(res);
    toast(res.message || 'Data RAB tersimpan & model 3D diperbarui.', 'success');
  } catch (err) {
    setSyncStatus('error');
    toast('Gagal menyimpan: ' + err.message, 'error', 6000);
  } finally {
    $('saveBtnText').textContent = '💾 Simpan ke Sheet & Update 3D';
    setBusy(false);
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 11. KPI HEADER & LEGENDA 3D
// ─────────────────────────────────────────────────────────────────────────────────────
function updateKPIs() {
  const d = APP.dims;
  $('kpiDims').textContent = `${formatFixed(d.L, 2)} × ${formatFixed(d.W, 2)} × ${formatFixed(d.H, 2)} m`;
  $('kpiDimsSub').textContent = `Luas lantai ±${formatNum(d.A, 1)} m² • basis ${d.source.split(' ')[0]}`;
  $('kpiTotal').textContent = formatRp(APP.totalBiaya);
  $('kpiTotalSub').textContent = `${APP.items.length} item • ${APP.meta.sheetName || 'Data_RAB_4D'}${APP.dirty ? ' • belum disimpan' : ''}`;
}

function renderLegend() {
  const cats = CATEGORY_ORDER.filter(c => APP.timeline[c]);
  $('legendList').innerHTML = cats.map(c => {
    const g = APP.timeline[c];
    return `<div class="legend-item" onclick="focusCategory('${c}')" title="Inspeksi AHSP ${escapeHtml(CATEGORY_META[c].label)}">
      <span class="legend-swatch" style="background:${g.color}"></span>
      <span class="flex-1 truncate text-slate-300">${escapeHtml(CATEGORY_META[c].label)}</span>
      <span class="font-mono text-[9.5px] text-slate-500">M${g.mulai}–${g.selesai}</span>
      <span id="lg-${c}" class="w-3 text-center text-slate-400">○</span>
    </div>`;
  }).join('') || '<div class="text-[11px] text-slate-500 px-1.5">Tidak ada elemen.</div>';
}

function updateLegendStates() {
  Object.keys(APP.timeline).forEach(c => {
    const el = $('lg-' + c);
    if (!el) return;
    const st = APP.timeline[c].state;
    el.textContent = st === 'done' ? '●' : st === 'progress' ? '◐' : '○';
    el.style.color = st === 'done' ? '#34d399' : st === 'progress' ? '#22d3ee' : '#64748b';
  });
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 12. TAB 2: KURVA S (Chart.js)
// ─────────────────────────────────────────────────────────────────────────────────────
function cumulativePlanAt(week) {
  if (!APP.totalBiaya) return 0;
  return APP.items.reduce((s, it) => s + it.subtotal * itemProgress(it, week), 0) / APP.totalBiaya * 100;
}

function buildSCurveSeries() {
  const max = APP.maxMinggu;
  const cum = [];
  const weekly = [];
  let prev = 0, peak = 0, peakWeek = 0;
  for (let w = 0; w <= max; w++) {
    const c = cumulativePlanAt(w);
    cum.push({ x: w, y: +c.toFixed(3) });
    if (w > 0) {
      const inc = c - prev;
      weekly.push({ x: w - 0.5, y: +inc.toFixed(3) });
      if (inc > peak) { peak = inc; peakWeek = w; }
    }
    prev = c;
  }
  return { cum, weekly, peak, peakWeek, marker: { x: APP.currentWeek, y: +cumulativePlanAt(APP.currentWeek).toFixed(3) } };
}

function activeWeekLinePlugin(theme) {
  return {
    id: 'activeWeekLine',
    afterDatasetsDraw(chart) {
      const { ctx, chartArea, scales } = chart;
      if (!chartArea || !scales.x) return;
      const x = scales.x.getPixelForValue(APP.currentWeek);
      if (x < chartArea.left - 1 || x > chartArea.right + 1) return;
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = theme === 'print' ? 2 : 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(x, chartArea.top);
      ctx.lineTo(x, chartArea.bottom);
      ctx.stroke();
      ctx.setLineDash([]);
      const label = 'Minggu ' + APP.currentWeek.toFixed(1);
      ctx.font = `bold ${theme === 'print' ? 13 : 10}px Inter, Arial, sans-serif`;
      const tw = ctx.measureText(label).width + 10;
      const lx = clamp(x - tw / 2, chartArea.left, chartArea.right - tw);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(lx, chartArea.top + 2, tw, theme === 'print' ? 20 : 16);
      ctx.fillStyle = '#0f172a';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, lx + 5, chartArea.top + (theme === 'print' ? 12 : 10));
      ctx.restore();
    }
  };
}

const whiteBackgroundPlugin = {
  id: 'whiteBackground',
  beforeDraw(chart) {
    const ctx = chart.ctx;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, chart.width, chart.height);
    ctx.restore();
  }
};

function buildChartConfig(series, theme) {
  const print = theme === 'print';
  const txt = print ? '#1e293b' : '#94a3b8';
  const grid = print ? 'rgba(15,23,42,0.10)' : 'rgba(148,163,184,0.12)';
  const fontSize = print ? 13 : 10.5;
  return {
    type: 'bar',
    data: {
      datasets: [
        {
          type: 'line', label: 'Kurva S Rencana (% kumulatif)', data: series.cum, yAxisID: 'y', order: 1,
          borderColor: print ? '#0891b2' : '#22d3ee', backgroundColor: print ? 'rgba(8,145,178,0.10)' : 'rgba(34,211,238,0.10)',
          fill: true, tension: 0.35, borderWidth: print ? 3 : 2.5, pointRadius: print ? 3.5 : 2.5, pointBackgroundColor: print ? '#0891b2' : '#22d3ee'
        },
        {
          type: 'line', label: 'Posisi Minggu Aktif', data: [series.marker], yAxisID: 'y', order: 0,
          borderColor: '#f59e0b', backgroundColor: '#f59e0b', showLine: false, pointRadius: print ? 8 : 6, pointHoverRadius: 8,
          pointBorderColor: print ? '#ffffff' : '#0f172a', pointBorderWidth: 2
        },
        {
          type: 'bar', label: 'Bobot Mingguan (%)', data: series.weekly, yAxisID: 'y1', order: 2,
          backgroundColor: print ? 'rgba(5,150,105,0.55)' : 'rgba(16,185,129,0.42)', borderColor: '#10b981', borderWidth: 1, borderRadius: 3,
          barPercentage: 0.9, categoryPercentage: 0.9
        }
      ]
    },
    options: {
      responsive: !print,
      maintainAspectRatio: false,
      animation: print ? false : { duration: 350 },
      devicePixelRatio: print ? 2 : undefined,
      interaction: { mode: 'nearest', intersect: false },
      layout: { padding: print ? 12 : 2 },
      scales: {
        x: {
          type: 'linear', min: 0, max: APP.maxMinggu, offset: false,
          ticks: { stepSize: 1, color: txt, font: { size: fontSize }, callback: v => Number.isInteger(v) ? 'M' + v : '' },
          grid: { color: grid },
          title: { display: true, text: 'Minggu Pelaksanaan', color: txt, font: { size: fontSize, weight: '600' } }
        },
        y: {
          min: 0, max: 100,
          ticks: { color: txt, font: { size: fontSize }, callback: v => v + '%' },
          grid: { color: grid },
          title: { display: true, text: 'Progres Kumulatif', color: txt, font: { size: fontSize, weight: '600' } }
        },
        y1: {
          position: 'right', min: 0, suggestedMax: Math.max(5, series.peak * 1.4),
          ticks: { color: txt, font: { size: fontSize }, callback: v => formatNum(v, 1) + '%' },
          grid: { drawOnChartArea: false },
          title: { display: true, text: 'Bobot Mingguan', color: txt, font: { size: fontSize, weight: '600' } }
        }
      },
      plugins: {
        legend: { labels: { color: txt, boxWidth: 12, boxHeight: 8, font: { size: fontSize } } },
        title: print
          ? { display: true, text: 'Kurva S Rencana — SIRANCANG-AI (Total ' + formatRp(APP.totalBiaya) + ')', color: '#0f172a', font: { size: 16, weight: 'bold' } }
          : { display: false },
        tooltip: {
          callbacks: {
            title: items => items.length ? 'Minggu ' + formatNum(items[0].parsed.x + (items[0].dataset.type === 'bar' ? 0.5 : 0), 1) : '',
            label: ctx => `${ctx.dataset.label}: ${formatFixed(ctx.parsed.y, 2)}%`
          }
        }
      }
    },
    plugins: print ? [whiteBackgroundPlugin, activeWeekLinePlugin('print')] : [activeWeekLinePlugin('dark')]
  };
}

function updateChart() {
  if (typeof Chart === 'undefined') return;
  const series = buildSCurveSeries();
  if (!sCurveChart) {
    sCurveChart = new Chart($('sCurveCanvas').getContext('2d'), buildChartConfig(series, 'dark'));
  } else {
    const ds = sCurveChart.data.datasets;
    ds[0].data = series.cum;
    ds[1].data = [series.marker];
    ds[2].data = series.weekly;
    sCurveChart.options.scales.x.max = APP.maxMinggu;
    sCurveChart.options.scales.y1.suggestedMax = Math.max(5, series.peak * 1.4);
    sCurveChart.update();
  }
  $('statPeak').textContent = series.peak > 0 ? `${formatFixed(series.peak, 1)}% (M${series.peakWeek})` : '—';
  $('statDuration').textContent = APP.items.length ? `${APP.maxMinggu} minggu` : '—';
}

function updateChartMarker() {
  if (!sCurveChart) return;
  sCurveChart.data.datasets[1].data = [{ x: APP.currentWeek, y: +cumulativePlanAt(APP.currentWeek).toFixed(3) }];
  sCurveChart.update('none');
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 13. AUDIT ANOMALI (Rule Engine realtime + hasil Gemini)
// ─────────────────────────────────────────────────────────────────────────────────────
function runRuleAudit() {
  const out = [];
  const items = APP.items;
  const d = APP.dims;
  const push = (level, judul, deskripsi) => out.push({ level, judul, deskripsi, sumber: 'Rule Engine' });
  const f = (n, k = 2) => formatNum(n, k);

  if (!items.length) {
    push('info', 'Tabel RAB kosong', 'Isi sheet Data_RAB_4D atau gunakan ✨ AI Parse RAB.');
    APP.ruleAudit = out;
    return out;
  }

  items.forEach(it => {
    if (it.volume <= 0) push('critical', `Volume nol — ${it.id}`, `"${it.uraian}" bervolume 0 sehingga tidak berkontribusi pada biaya maupun model 3D.`);
    if (it.hargaSatuan <= 0) push('critical', `Harga satuan nol — ${it.id}`, `"${it.uraian}" belum memiliki harga satuan.`);
    if (it.mingguSelesai < it.mingguMulai) push('critical', `Jadwal terbalik — ${it.id}`, `Minggu selesai (${it.mingguSelesai}) lebih kecil dari minggu mulai (${it.mingguMulai}).`);
  });

  if (d.A > 0 && d.wallArea > 0) {
    const r = d.wallArea / d.A;
    if (r < 1.2 || r > 3.5) push('warning', 'Rasio luas dinding : lantai tidak wajar',
      `Luas pasangan dinding ${f(d.wallArea)} m² vs lantai ${f(d.A)} m² (rasio ${f(r)}). Rentang wajar rumah 1 lantai ±1,5–3,0.`);
  }
  if (d.A > 0 && d.roofArea > 0) {
    const r = d.roofArea / d.A;
    if (r < 1.0 || r > 1.9) push('warning', 'Rasio luas atap : lantai tidak wajar',
      `Luas atap ${f(d.roofArea)} m² vs lantai ${f(d.A)} m² (rasio ${f(r)}). Wajar ±1,1–1,6 untuk kemiringan 25°–35° + overstek.`);
  }
  if (d.A > 0 && d.pondasiVol > 0) {
    const r = d.pondasiVol / d.A;
    if (r < 0.1 || r > 0.45) push('warning', 'Volume pondasi tidak proporsional',
      `Pondasi batu kali ${f(d.pondasiVol)} m³ untuk lantai ${f(d.A)} m² (${f(r, 3)} m³/m²). Wajar ±0,12–0,40 m³/m².`);
  }

  const dindingItems = items.filter(i => i.kategori === 'dinding');
  const sumBy = re => dindingItems.filter(i => re.test(i.uraian) && !/bata|batako|hebel/i.test(i.uraian)).reduce((s, i) => s + i.volume, 0);
  const catArea = sumBy(/\bcat\b|pengecatan/i);
  const plesterArea = sumBy(/plester/i);
  if (catArea > 0 && d.wallArea > 0) {
    const r = catArea / d.wallArea;
    if (r < 1.6 || r > 2.3) push('warning', 'Luas pengecatan vs luas dinding tidak wajar',
      `Luas cat ${f(catArea)} m² = ${f(r)}× luas pasangan dinding ${f(d.wallArea)} m². Normalnya ±2× (dua sisi) dikurangi bukaan.`);
  }
  if (plesterArea > 0 && d.wallArea > 0) {
    const r = plesterArea / d.wallArea;
    if (r < 1.6 || r > 2.2) push('warning', 'Luas plesteran vs pasangan bata tidak wajar',
      `Plesteran ${f(plesterArea)} m² = ${f(r)}× luas pasangan ${f(d.wallArea)} m². Normalnya ±2× (dua sisi).`);
  }

  const tl = APP.timeline;
  const seq = STRUCTURAL_CATEGORIES.filter(c => tl[c]);
  for (let i = 1; i < seq.length; i++) {
    const prev = tl[seq[i - 1]];
    const cur = tl[seq[i]];
    if (cur.mulai < prev.mulai) push('warning', 'Urutan jadwal tidak logis',
      `${CATEGORY_META[seq[i]].label} (mulai M${cur.mulai}) dijadwalkan sebelum ${CATEGORY_META[seq[i - 1]].label} (mulai M${prev.mulai}).`);
  }
  if (tl.atap && tl.kolom && tl.atap.mulai <= tl.kolom.selesai) {
    push('warning', 'Atap dimulai sebelum kolom selesai',
      `Pekerjaan atap mulai M${tl.atap.mulai}, sedangkan kolom struktur baru selesai M${tl.kolom.selesai}. Pastikan ring balok sudah mengeras.`);
  }

  items.forEach(it => {
    if (it.bobot > 40) push('info', `Bobot dominan — ${it.id}`, `"${it.uraian}" menyerap ${formatFixed(it.bobot, 1)}% total RAB. Prioritaskan verifikasi volume & harga item ini.`);
  });
  if (d.clampedH) push('info', 'Tinggi dinding hasil estimasi dibatasi',
    `Perhitungan parametrik menghasilkan tinggi ${f(d.rawH)} m, dibatasi menjadi ${f(d.H)} m (rentang 2,6–6,0 m).`);
  const missing = STRUCTURAL_CATEGORIES.filter(c => !tl[c]).map(c => CATEGORY_META[c].label);
  if (missing.length) push('info', 'Kategori 3D tidak ada di RAB', `Elemen berikut tidak dibangun di model 3D: ${missing.join(', ')}.`);

  if (!out.some(a => a.level === 'critical' || a.level === 'warning')) {
    out.unshift({ level: 'ok', judul: 'Tidak ditemukan anomali teknis', deskripsi: 'Rasio volume, harga satuan & urutan jadwal berada dalam rentang wajar.', sumber: 'Rule Engine' });
  }
  APP.ruleAudit = out;
  return out;
}

function auditItemHtml(a, src) {
  const icon = { critical: '⛔', warning: '⚠️', info: 'ℹ️', ok: '✅' }[a.level] || 'ℹ️';
  const tag = src === 'AI' ? '<span class="src-tag src-ai">Gemini AI</span>' : '<span class="src-tag src-rule">Rule Engine</span>';
  return `<div class="audit-item audit-${a.level}">
    <div class="flex items-start justify-between gap-2">
      <div class="ttl font-bold text-[12px] leading-snug">${icon} ${escapeHtml(a.judul)}</div>${tag}
    </div>
    ${a.itemTerkait ? `<div class="text-[10px] font-mono text-slate-500 mt-0.5">Item: ${escapeHtml(a.itemTerkait)}</div>` : ''}
    <p class="text-[11.5px] text-slate-300 mt-1 leading-relaxed">${escapeHtml(a.deskripsi)}</p>
    ${a.rekomendasi ? `<p class="text-[11px] text-emerald-300/90 mt-1">💡 ${escapeHtml(a.rekomendasi)}</p>` : ''}
  </div>`;
}

function renderAudit() {
  const ai = APP.aiAudit;
  let html = '';
  if (ai) {
    const dim = ai.dimensi || {};
    const dimTxt = dim.panjang ? `<div class="text-[10.5px] text-slate-400 mt-1.5">📐 Estimasi Gemini: ${formatNum(dim.panjang)} × ${formatNum(dim.lebar)} × ${formatNum(dim.tinggi)} m</div>` : '';
    html += `<div class="rounded-lg border border-cyan-500/25 bg-cyan-500/5 p-3 mb-2.5">
      <div class="flex items-center justify-between gap-2 text-[10.5px]">
        <span class="text-cyan-300 font-bold">✨ Ringkasan Audit Gemini (${escapeHtml(ai.model || 'gemini')})</span>
        <span class="text-slate-500">${escapeHtml(ai.generatedAt || '')}</span>
      </div>
      ${ai.namaProyek ? `<div class="text-[11.5px] text-white font-semibold mt-1">${escapeHtml(ai.namaProyek)}</div>` : ''}
      <p class="text-[11.5px] text-slate-300 mt-1 leading-relaxed">${escapeHtml(ai.ringkasan || '-')}</p>${dimTxt}
    </div>`;
    html += (ai.anomali || []).map(a => auditItemHtml(a, 'AI')).join('');
  } else {
    html += `<div class="rounded-lg border border-dashed border-slate-700 p-3 mb-2.5 text-[11.5px] text-slate-400">
      Belum ada audit Gemini. Gunakan <b class="text-cyan-300">✨ AI Parse RAB</b> untuk mengurai RAB mentah sekaligus mendeteksi anomali
      rasio volume (mis. luas cat vs dinding), harga satuan & urutan jadwal.</div>`;
  }
  html += '<div class="mt-3 mb-1.5 text-[10px] uppercase tracking-[0.16em] text-slate-500 font-bold">Rule Engine Teknis (Realtime)</div>';
  html += APP.ruleAudit.map(a => auditItemHtml(a, 'RULE')).join('');
  $('auditBox').innerHTML = html;

  const count = APP.ruleAudit.filter(a => a.level === 'critical' || a.level === 'warning').length +
    ((ai && ai.anomali) || []).filter(a => a.level === 'critical' || a.level === 'warning').length;
  const badge = $('auditCount');
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 14. MODAL AI PARSE (GEMINI)
// ─────────────────────────────────────────────────────────────────────────────────────
function toggleAIModal(show) {
  if (!show && APP.aiBusy) return;
  $('aiModal').classList.toggle('hidden', !show);
  if (show) {
    $('aiError').classList.add('hidden');
    setTimeout(() => $('aiRawText').focus(), 50);
  }
}

function fillSampleRAB() {
  const ta = $('aiRawText');
  ta.value = SAMPLE_RAB;
  ta.dispatchEvent(new Event('input'));
}

const AI_STEPS = [
  'SIRANCANG-AI membaca struktur tabel RAB…',
  'Memetakan item pekerjaan ke kategori 3D BIM…',
  'Menyusun jadwal 4D & bobot Kurva S…',
  'Mengaudit rasio volume, satuan & harga satuan…',
  'Menyimpan hasil ke database Cloudflare D1…'
];

async function runAIParse() {
  if (APP.aiBusy) return;
  const raw = $('aiRawText').value.trim();
  const key = $('aiApiKey').value.trim();
  const errBox = $('aiError');
  errBox.classList.add('hidden');
  if (raw.length < 10) {
    errBox.textContent = 'Tempelkan teks RAB terlebih dahulu (minimal beberapa baris item pekerjaan).';
    errBox.classList.remove('hidden');
    return;
  }

  APP.aiBusy = true;
  $('aiSubmitBtn').disabled = true;
  $('aiSubmitText').innerHTML = '<span class="spin">◌</span> Memproses…';
  $('aiProgress').classList.remove('hidden');
  let step = 0;
  $('aiProgressText').textContent = AI_STEPS[0];
  const stepTimer = setInterval(() => {
    step = Math.min(step + 1, AI_STEPS.length - 1);
    $('aiProgressText').textContent = AI_STEPS[step];
  }, 3200);

  try {
    const res = await callServer('analyzeRABWithGemini', raw, key);
    if (!res || res.success === false) throw new Error((res && res.message) || 'Gagal memproses RAB.');
    APP.aiBusy = false;
    toggleAIModal(false);
    applyServerData(res, { resetWeek: true, resetCamera: true });
    switchTab('kurva');
    toast(res.message || 'RAB berhasil diurai SIRANCANG-AI.', 'success', 6000);
  } catch (err) {
    errBox.textContent = '⛔ ' + err.message;
    errBox.classList.remove('hidden');
  } finally {
    clearInterval(stepTimer);
    APP.aiBusy = false;
    $('aiSubmitBtn').disabled = false;
    $('aiSubmitText').textContent = '✨ Proses dengan SIRANCANG-AI';
    $('aiProgress').classList.add('hidden');
  }
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 15. EKSPOR LAPORAN PDF → GOOGLE DRIVE
// ─────────────────────────────────────────────────────────────────────────────────────
async function exportToPDFDrive() {
  if (APP.busy) return;
  if (!APP.items.length) { toast('Tidak ada data RAB untuk dicetak.', 'warning'); return; }
  if (!ENGINE.renderer) { toast('Mesin 3D tidak aktif — tangkapan layar 3D tidak tersedia.', 'error'); return; }
  if (typeof Chart === 'undefined') { toast('Chart.js gagal dimuat — grafik Kurva S tidak tersedia.', 'error'); return; }

  setBusy(true);
  setLoading(true, 'Merender tangkapan 3D SketchUp & Kurva S…');
  $('btnPdfIcon').classList.add('spin');
  try {
    const E = ENGINE;
    updateEmissive(0, true);
    E.controls.update();
    E.renderer.render(E.scene, E.camera);
    let img3D = E.renderer.domElement.toDataURL('image/png');
    if (img3D.length > 6e6) img3D = downscaleCanvas(E.renderer.domElement, 1400);

    const imgChart = renderPrintChart();

    setLoading(true, 'Menyusun laporan resmi A4 siap cetak PDF…');
    const aiAnoms = ((APP.aiAudit && APP.aiAudit.anomali) || []).map(a => ({ level: a.level, judul: a.judul, deskripsi: a.deskripsi, sumber: 'Gemini AI' }));
    const ruleAnoms = APP.ruleAudit.filter(a => a.level !== 'ok').map(a => ({ level: a.level, judul: a.judul, deskripsi: a.deskripsi, sumber: 'Rule Engine' }));
    const payload = {
      img3D,
      imgChart,
      week: +APP.currentWeek.toFixed(2),
      maxWeek: APP.maxMinggu,
      serapan: APP.serapan,
      serapanPct: APP.totalBiaya ? APP.serapan / APP.totalBiaya * 100 : 0,
      totalRAB: APP.totalBiaya,
      dims: { L: +APP.dims.L.toFixed(2), W: +APP.dims.W.toFixed(2), H: +APP.dims.H.toFixed(2), A: +APP.dims.A.toFixed(2) },
      cameraView: CAMERA_LABEL[APP.cameraView] || 'Isometrik',
      dirty: APP.dirty,
      items: APP.items.map(it => ({
        row: it.row, id: it.id, kategori: it.kategori, uraian: it.uraian, satuan: it.satuan,
        volume: it.volume, hargaSatuan: it.hargaSatuan, mingguMulai: it.mingguMulai, mingguSelesai: itemEnd(it), warna: it.warna
      })),
      anomalies: aiAnoms.concat(ruleAnoms).slice(0, 12)
    };
    const res = await callServer('generatePDFReport', payload);
    if (!res || res.success === false) throw new Error((res && res.message) || 'Server gagal membuat PDF.');
    showPdfModal(res);
  } catch (err) {
    toast(err.message, 'error', 7000);
  } finally {
    $('btnPdfIcon').classList.remove('spin');
    setLoading(false);
    setBusy(false);
  }
}

function renderPrintChart() {
  const holder = $('printChartHolder');
  holder.innerHTML = '';
  const chartCanvas = document.createElement('canvas');
  chartCanvas.width = 1000;
  chartCanvas.height = 560;
  holder.appendChild(chartCanvas);
  const chart = new Chart(chartCanvas.getContext('2d'), buildChartConfig(buildSCurveSeries(), 'print'));
  chart.draw();
  const url = chartCanvas.toDataURL('image/png');
  chart.destroy();
  holder.innerHTML = '';
  return url;
}

function downscaleCanvas(src, maxW) {
  const ratio = Math.min(1, maxW / src.width);
  const c = document.createElement('canvas');
  c.width = Math.round(src.width * ratio);
  c.height = Math.round(src.height * ratio);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

let LAST_REPORT_HTML = '';
function openGeneratedReportWindow() {
  if (!LAST_REPORT_HTML) return;
  const w = window.open('', '_blank');
  if (!w) { toast('Popup diblokir browser. Izinkan popup untuk mencetak laporan PDF.', 'warning', 5000); return; }
  w.document.open();
  w.document.write(LAST_REPORT_HTML);
  w.document.close();
}
function showPdfModal(res) {
  LAST_REPORT_HTML = res.html || '';
  $('pdfFileName').textContent = res.fileName || 'Laporan_SIRANCANG_AI.pdf';
  $('pdfMeta').textContent = [res.sizeKB ? res.sizeKB + ' KB' : '', res.createdAt || '', 'Format A4 Siap Cetak / Simpan PDF']
    .filter(Boolean).join(' • ');
  const link = $('pdfLink');
  link.href = '#';
  link.onclick = function(ev) { ev.preventDefault(); openGeneratedReportWindow(); };
  $('pdfModal').classList.remove('hidden');
  openGeneratedReportWindow();
}

function closePdfModal() {
  $('pdfModal').classList.add('hidden');
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 16. NOTIFIKASI, LOADING & STATUS
// ─────────────────────────────────────────────────────────────────────────────────────
function toast(message, type = 'info', ms = 4200) {
  const icon = { success: '✅', error: '⛔', warning: '⚠️', info: 'ℹ️' }[type] || 'ℹ️';
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `<span class="text-base leading-none">${icon}</span><div class="flex-1">${escapeHtml(message)}</div>`;
  $('toastHost').appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 300);
  }, ms);
}

function setLoading(show, text) {
  $('loadingOverlay').classList.toggle('hidden', !show);
  if (text) $('loadingText').textContent = text;
}

function setBusy(on) {
  APP.busy = !!on;
  ['btnSync', 'btnPdf', 'saveBtn'].forEach(id => { $(id).disabled = APP.busy; });
}

const SYNC_STATES = {
  synced: ['', 'Cloudflare D1 Live Sync'],
  dirty: ['is-dirty', 'Perubahan Belum Disimpan'],
  syncing: ['is-syncing', 'Sinkronisasi…'],
  error: ['is-error', 'Gagal Sinkron'],
  demo: ['is-demo', 'Mode Demo Offline']
};

function setSyncStatus(state) {
  const [cls, text] = SYNC_STATES[state] || SYNC_STATES.synced;
  $('syncBadge').className = 'sync-badge ' + cls;
  $('syncBadgeText').textContent = text;
}

// ─────────────────────────────────────────────────────────────────────────────────────
// 17. BOOTSTRAP
// ─────────────────────────────────────────────────────────────────────────────────────
function init() {
  initThree();
  updateChart();
  runRuleAudit();
  renderAudit();

  document.addEventListener('keydown', e => {
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape') {
      toggleAIModal(false);
      closePdfModal();
      hideAHSPCard();
      toggleStudioPanel(false);
    } else if (e.code === 'Space' && !['input', 'textarea', 'select', 'button'].includes(tag)) {
      e.preventDefault();
      togglePlay();
    }
  });

  if (!HAS_GAS) toast('Mode demo offline: google.script.run tidak terdeteksi. Data contoh dimuat dari memori.', 'info', 5000);
  setSyncStatus(HAS_GAS ? 'syncing' : 'demo');
  syncFromSpreadsheet(true);
}

window.initSimulatorApp = init;
window.toast = toast;