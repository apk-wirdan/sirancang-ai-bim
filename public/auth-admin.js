'use strict';
/* =====================================================================================
 * SIRANCANG-AI — Auth Gate, Paywall (QRIS & GoPay) & Panel Admin (Cloudflare D1)
 * ===================================================================================== */
(function () {
  const AUTH = {
    user: null,
    config: null,
    hasAccess: false,
    accessReason: '',
    latestPayment: null,
    selectedPayMethod: 'qris',
    proofDataUrl: '',
    adminData: null,
    simInitialized: false
  };

  window.SIRANCANG_AUTH = AUTH;

  const $ = id => document.getElementById(id);

  function fmtRp(n) {
    return 'Rp ' + new Intl.NumberFormat('id-ID').format(Math.round(Number(n) || 0));
  }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtDate(iso) {
    if (!iso) return 'Selamanya (Lifetime)';
    try {
      return new Date(iso).toLocaleString('id-ID', {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'
      });
    } catch (e) { return iso; }
  }
  function notify(msg, type = 'info') {
    if (typeof window.toast === 'function') window.toast(msg, type, 4500);
    else alert(msg);
  }

  async function api(path, opts = {}) {
    const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
    const token = localStorage.getItem('sirancang_token');
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const res = await fetch(path, Object.assign({}, opts, { headers, credentials: 'same-origin' }));
    let data = {};
    try { data = await res.json(); } catch (e) { data = { success: false, message: 'Respons server tidak valid.' }; }
    data._status = res.status;
    return data;
  }

  // ── Boot sequence saat halaman dimuat
  async function bootAuth() {
    const res = await api('/api/auth/me');
    if (res.code === 'DB_NOT_BOUND') {
      showDbSetupBanner(res.message);
      return;
    }
    applyAuthState(res);
  }

  function showDbSetupBanner(msg) {
    $('authGate').classList.remove('hidden');
    $('authCardWrap').classList.add('hidden');
    $('paywallCardWrap').classList.add('hidden');
    $('dbSetupWrap').classList.remove('hidden');
    $('dbSetupMsg').textContent = msg || 'Database D1 (binding "DB") belum terhubung.';
  }

  function applyAuthState(res) {
    AUTH.config = res.config || AUTH.config;
    AUTH.user = res.authenticated ? res.user : null;
    AUTH.hasAccess = !!res.hasAccess;
    AUTH.accessReason = res.accessReason || '';
    AUTH.latestPayment = res.latestPayment || null;

    $('dbSetupWrap').classList.add('hidden');
    updateHeaderUserUI();

    if (!AUTH.user) {
      $('authGate').classList.remove('hidden');
      $('authCardWrap').classList.remove('hidden');
      $('paywallCardWrap').classList.add('hidden');
      renderAuthBannerPrice();
      return;
    }

    if (!AUTH.hasAccess) {
      $('authGate').classList.remove('hidden');
      $('authCardWrap').classList.add('hidden');
      $('paywallCardWrap').classList.remove('hidden');
      renderPaywallUI();
      return;
    }

    // Punya akses -> buka simulator 4D/5D BIM!
    $('authGate').classList.add('hidden');
    if (!AUTH.simInitialized && typeof window.initSimulatorApp === 'function') {
      AUTH.simInitialized = true;
      window.initSimulatorApp();
    } else if (typeof window.syncFromSpreadsheet === 'function') {
      window.syncFromSpreadsheet(true);
    }
  }

  function renderAuthBannerPrice() {
    const cfg = AUTH.config;
    const badge = $('authModeBadge');
    if (!badge || !cfg) return;
    if (cfg.paywallEnabled) {
      const dur = cfg.accessDurationDays > 0 ? `${cfg.accessDurationDays} hari` : 'Selamanya';
      badge.innerHTML = `💎 Mode Akses Berbayar Aktif • <b>${fmtRp(cfg.accessPrice)}</b> / ${dur} (QRIS &amp; GoPay)`;
      badge.className = 'mt-3 text-[11px] font-semibold px-3 py-2 rounded-xl border bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300';
    } else {
      badge.innerHTML = '🎉 Mode Akses Gratis Aktif • Login / Daftar untuk mulai simulasi 4D/5D BIM';
      badge.className = 'mt-3 text-[11px] font-semibold px-3 py-2 rounded-xl border bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300';
    }
  }

  function updateHeaderUserUI() {
    const userWrap = $('headerUserChip');
    const adminBtn = $('btnAdminPanel');
    if (!userWrap) return;
    if (!AUTH.user) {
      userWrap.classList.add('hidden');
      if (adminBtn) adminBtn.classList.add('hidden');
      return;
    }
    userWrap.classList.remove('hidden');
    $('headerUserName').textContent = AUTH.user.name;
    $('headerUserRole').textContent = AUTH.user.role === 'admin' ? 'ADMIN' : (AUTH.accessReason === 'free_mode' ? 'GRATIS' : 'PRO');
    if (adminBtn) {
      adminBtn.classList.toggle('hidden', AUTH.user.role !== 'admin');
    }
  }

  // ── Switch Login / Register Tab
  window.switchAuthTab = function (tab) {
    const isLogin = tab === 'login';
    $('tabBtnLogin').classList.toggle('active', isLogin);
    $('tabBtnRegister').classList.toggle('active', !isLogin);
    $('authNameWrap').classList.toggle('hidden', isLogin);
    $('authSubmitBtn').textContent = isLogin ? '🔓 Masuk ke SIRANCANG-AI' : '📝 Daftar Akun Baru';
    $('authForm').dataset.mode = tab;
    $('authError').classList.add('hidden');
  };

  window.submitAuthForm = async function (e) {
    e.preventDefault();
    const mode = $('authForm').dataset.mode || 'login';
    const name = $('authName').value.trim();
    const email = $('authEmail').value.trim();
    const password = $('authPassword').value;
    const errEl = $('authError');
    errEl.classList.add('hidden');

    const btn = $('authSubmitBtn');
    const oldTxt = btn.textContent;
    btn.disabled = true;
    btn.textContent = '⏳ Memproses…';

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const res = await api(endpoint, {
        method: 'POST',
        body: JSON.stringify(mode === 'register' ? { name, email, password } : { email, password })
      });
      if (!res.success) {
        errEl.textContent = res.message || 'Gagal autentikasi.';
        errEl.classList.remove('hidden');
        return;
      }
      if (res.token) localStorage.setItem('sirancang_token', res.token);
      $('authPassword').value = '';
      applyAuthState(res);
      notify(mode === 'register' ? 'Pendaftaran berhasil!' : `Selamat datang, ${res.user.name}!`, 'success');
    } finally {
      btn.disabled = false;
      btn.textContent = oldTxt;
    }
  };

  window.logoutApp = async function () {
    await api('/api/auth/logout', { method: 'POST' });
    localStorage.removeItem('sirancang_token');
    AUTH.user = null;
    AUTH.hasAccess = false;
    window.closeAdminModal();
    const res = await api('/api/auth/me');
    applyAuthState(res);
    notify('Anda telah keluar dari akun.', 'info');
  };

  // ===================================================================================
  // PAYWALL UI (QRIS & TRANSFER GOPAY)
  // ===================================================================================
  function renderPaywallUI() {
    const cfg = AUTH.config || {};
    const u = AUTH.user || {};
    $('payUserInfo').textContent = `${u.name} (${u.email})`;
    $('payPlanName').textContent = cfg.planName || 'Akses Pro SIRANCANG-AI';
    $('payPlanDesc').textContent = cfg.planDescription || '';
    $('payAmount').textContent = fmtRp(cfg.accessPrice || 50000);
    $('payDuration').textContent = cfg.accessDurationDays > 0 ? `Masa aktif ${cfg.accessDurationDays} hari` : 'Akses Selamanya (Lifetime)';

    // QRIS info
    $('payQrisImg').src = cfg.qrisImageUrl || '/assets/qris-wirdan.jpeg';
    $('payQrisMerchant').textContent = cfg.qrisMerchantName || 'APLIKASI WIRDAN';
    $('payQrisNmid').textContent = cfg.qrisNmid ? `NMID: ${cfg.qrisNmid}` : '';
    $('payTabQris').classList.toggle('hidden', cfg.qrisEnabled === false);

    // GoPay info
    $('payGopayNumber').textContent = cfg.gopayNumber || '082281661514';
    $('payGopayName').textContent = cfg.gopayName || 'Wira';
    $('payGopayAmountCopy').textContent = fmtRp(cfg.accessPrice || 50000);
    $('payTabGopay').classList.toggle('hidden', cfg.gopayEnabled === false);

    if (cfg.qrisEnabled === false && cfg.gopayEnabled !== false) {
      window.selectPayMethod('gopay');
    } else {
      window.selectPayMethod(AUTH.selectedPayMethod || 'qris');
    }

    if (!$('paySenderName').value) $('paySenderName').value = u.name || '';

    // Status pembayaran terakhir
    const statusBox = $('payStatusBanner');
    const lp = AUTH.latestPayment;
    if (lp && lp.status === 'pending') {
      statusBox.className = 'rounded-xl border p-3 text-xs bg-amber-500/10 border-amber-500/40 text-amber-800 dark:text-amber-200';
      statusBox.innerHTML = `
        <div class="font-extrabold flex items-center gap-1.5">⏳ Pembayaran Sedang Diverifikasi Admin</div>
        <div class="mt-1">Metode: <b>${lp.method.toUpperCase()}</b> • Nominal: <b>${fmtRp(lp.amount)}</b> • Dikirim: ${fmtDate(lp.created_at)}</div>
        <div class="mt-2 flex flex-wrap gap-2">
          <button type="button" onclick="refreshAccessStatus()" class="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold text-xs">🔄 Cek Status Akses</button>
          <a href="${buildWaLink(lp)}" target="_blank" rel="noopener" class="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold text-xs">💬 Konfirmasi via WhatsApp</a>
        </div>`;
      statusBox.classList.remove('hidden');
    } else if (lp && lp.status === 'rejected') {
      statusBox.className = 'rounded-xl border p-3 text-xs bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300';
      statusBox.innerHTML = `<div class="font-extrabold">❌ Pembayaran Sebelumnya Ditolak</div>
        <div class="mt-1">Catatan Admin: <b>${esc(lp.admin_note || 'Bukti transfer tidak valid')}</b>. Silakan kirim ulang bukti pembayaran yang benar.</div>`;
      statusBox.classList.remove('hidden');
    } else if (AUTH.accessReason === 'expired') {
      statusBox.className = 'rounded-xl border p-3 text-xs bg-rose-500/10 border-rose-500/40 text-rose-700 dark:text-rose-300';
      statusBox.innerHTML = `<div class="font-extrabold">⏰ Masa Aktif Akses Anda Telah Berakhir</div><div class="mt-0.5">Silakan lakukan perpanjangan akses melalui QRIS atau Transfer GoPay di bawah ini.</div>`;
      statusBox.classList.remove('hidden');
    } else {
      statusBox.classList.add('hidden');
    }
  }

  function buildWaLink(lp) {
    const rawWa = String((AUTH.config && AUTH.config.adminWhatsapp) || '082281661514').replace(/\D/g, '');
    const wa = rawWa.startsWith('0') ? '62' + rawWa.slice(1) : rawWa;
    const text = `Halo Admin Wira, saya sudah melakukan pembayaran SIRANCANG-AI:\n• Nama: ${AUTH.user.name}\n• Email: ${AUTH.user.email}\n• Metode: ${(lp ? lp.method : AUTH.selectedPayMethod).toUpperCase()}\n• Nominal: ${fmtRp(lp ? lp.amount : AUTH.config.accessPrice)}\nMohon verifikasi akses akun saya. Terima kasih.`;
    return `https://wa.me/${wa}?text=${encodeURIComponent(text)}`;
  }

  window.selectPayMethod = function (m) {
    AUTH.selectedPayMethod = m;
    $('payTabQris').classList.toggle('active', m === 'qris');
    $('payTabGopay').classList.toggle('active', m === 'gopay');
    $('payPanelQris').classList.toggle('hidden', m !== 'qris');
    $('payPanelGopay').classList.toggle('hidden', m !== 'gopay');
  };

  window.copyGopayNumber = async function () {
    const num = (AUTH.config && AUTH.config.gopayNumber) || '082281661514';
    try {
      await navigator.clipboard.writeText(num);
      notify(`Nomor GoPay ${num} disalin!`, 'success');
    } catch (e) {
      notify(`Nomor GoPay: ${num}`, 'info');
    }
  };

  window.handleProofFileChange = function (input) {
    const file = input.files && input.files[0];
    if (!file) {
      AUTH.proofDataUrl = '';
      $('proofPreviewWrap').classList.add('hidden');
      return;
    }
    const reader = new FileReader();
    reader.onload = function (ev) {
      const img = new Image();
      img.onload = function () {
        const maxW = 900;
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        AUTH.proofDataUrl = c.toDataURL('image/jpeg', 0.72);
        $('proofPreviewImg').src = AUTH.proofDataUrl;
        $('proofPreviewWrap').classList.remove('hidden');
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.submitPaymentProof = async function (e) {
    e.preventDefault();
    const senderName = $('paySenderName').value.trim();
    const referenceNote = $('payRefNote').value.trim();
    const errEl = $('payError');
    errEl.classList.add('hidden');

    if (!senderName) {
      errEl.textContent = 'Masukkan nama pengirim / pemilik akun e-wallet.';
      errEl.classList.remove('hidden');
      return;
    }
    if (!AUTH.proofDataUrl) {
      errEl.textContent = 'Unggah screenshot / foto bukti pembayaran terlebih dahulu.';
      errEl.classList.remove('hidden');
      return;
    }

    const btn = $('paySubmitBtn');
    btn.disabled = true;
    btn.textContent = '⏳ Mengirim Bukti…';
    try {
      const res = await api('/api/payments/submit', {
        method: 'POST',
        body: JSON.stringify({
          method: AUTH.selectedPayMethod,
          senderName,
          referenceNote,
          proofData: AUTH.proofDataUrl
        })
      });
      if (!res.success) {
        errEl.textContent = res.message || 'Gagal mengirim bukti pembayaran.';
        errEl.classList.remove('hidden');
        return;
      }
      AUTH.proofDataUrl = '';
      $('payProofInput').value = '';
      $('proofPreviewWrap').classList.add('hidden');
      $('payRefNote').value = '';
      applyAuthState(res);
      notify(res.message, 'success');
    } finally {
      btn.disabled = false;
      btn.textContent = '📤 Kirim Bukti Pembayaran';
    }
  };

  window.refreshAccessStatus = async function () {
    const res = await api('/api/auth/me');
    applyAuthState(res);
    if (res.hasAccess) notify('Akses Anda sudah aktif! Selamat menggunakan SIRANCANG-AI.', 'success');
    else notify('Status akses masih menunggu verifikasi Admin.', 'info');
  };

  // ===================================================================================
  // PANEL ADMIN (ROLE ADMIN)
  // ===================================================================================
  window.openAdminModal = async function () {
    if (!AUTH.user || AUTH.user.role !== 'admin') return;
    $('adminModal').classList.remove('hidden');
    window.switchAdminTab('settings');
    await loadAdminOverview();
  };

  window.closeAdminModal = function () {
    const el = $('adminModal');
    if (el) el.classList.add('hidden');
  };

  window.switchAdminTab = function (tab) {
    ['settings', 'payments', 'users', 'security'].forEach(t => {
      const btn = $('admTabBtn_' + t);
      const panel = $('admTab_' + t);
      if (btn) btn.classList.toggle('active', t === tab);
      if (panel) panel.classList.toggle('hidden', t !== tab);
    });
  };

  async function loadAdminOverview() {
    const res = await api('/api/admin/overview');
    if (!res.success) {
      notify(res.message || 'Gagal memuat data admin.', 'error');
      return;
    }
    AUTH.adminData = res;
    renderAdminStats(res.stats);
    renderAdminSettingsForm(res.settings);
    renderAdminPayments(res.payments);
    renderAdminUsers(res.users);
  }
  window.loadAdminOverview = loadAdminOverview;

  function renderAdminStats(st) {
    $('admStatUsers').textContent = st.totalUsers;
    $('admStatActive').textContent = st.activeUsers;
    $('admStatPending').textContent = st.pendingPayments;
    $('admStatRevenue').textContent = fmtRp(st.totalRevenue);
    const badge = $('admPendingBadge');
    if (badge) {
      badge.textContent = st.pendingPayments;
      badge.classList.toggle('hidden', st.pendingPayments <= 0);
    }
  }

  function renderAdminSettingsForm(s) {
    $('admPaywallEnabled').checked = !!s.paywallEnabled;
    $('admAccessPrice').value = s.accessPrice;
    $('admDurationDays').value = s.accessDurationDays;
    $('admPlanName').value = s.planName || '';
    $('admPlanDesc').value = s.planDescription || '';
    $('admQrisEnabled').checked = s.qrisEnabled !== false;
    $('admQrisMerchant').value = s.qrisMerchantName || 'APLIKASI WIRDAN';
    $('admQrisNmid').value = s.qrisNmid || 'ID1026645650015';
    $('admQrisPreview').src = s.qrisImageUrl || '/assets/qris-wirdan.jpeg';
    $('admGopayEnabled').checked = s.gopayEnabled !== false;
    $('admGopayNumber').value = s.gopayNumber || '082281661514';
    $('admGopayName').value = s.gopayName || 'Wira';
    $('admAdminWa').value = s.adminWhatsapp || '082281661514';
    $('admGeminiModel').value = s.geminiModel || 'gemini-2.5-flash';
    $('admGeminiKey').value = '';
    $('admGeminiKeyStatus').textContent = s.hasGeminiApiKey
      ? `Tersimpan: ${s.geminiApiKeyMasked} (kosongkan jika tidak ingin mengubah)`
      : 'Belum diatur — masukkan API Key Gemini agar user bisa memakai AI Parse RAB';
    $('admNewQrisData').value = '';
  }

  window.handleAdminQrisUpload = function (input) {
    const file = input.files && input.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const img = new Image();
      img.onload = () => {
        const maxW = 800;
        const scale = Math.min(1, maxW / img.width);
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL('image/jpeg', 0.82);
        $('admNewQrisData').value = dataUrl;
        $('admQrisPreview').src = dataUrl;
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  };

  window.saveAdminSettings = async function (e) {
    e.preventDefault();
    const keyVal = $('admGeminiKey').value.trim();
    const payload = {
      paywallEnabled: $('admPaywallEnabled').checked,
      accessPrice: Number($('admAccessPrice').value) || 0,
      accessDurationDays: Number($('admDurationDays').value) || 0,
      planName: $('admPlanName').value.trim(),
      planDescription: $('admPlanDesc').value.trim(),
      qrisEnabled: $('admQrisEnabled').checked,
      qrisMerchantName: $('admQrisMerchant').value.trim(),
      qrisNmid: $('admQrisNmid').value.trim(),
      gopayEnabled: $('admGopayEnabled').checked,
      gopayNumber: $('admGopayNumber').value.trim(),
      gopayName: $('admGopayName').value.trim(),
      adminWhatsapp: $('admAdminWa').value.trim(),
      geminiModel: $('admGeminiModel').value.trim(),
      geminiApiKey: keyVal ? keyVal : '__KEEP__'
    };
    const newQris = $('admNewQrisData').value.trim();
    if (newQris) payload.qrisImageUrl = newQris;

    const res = await api('/api/admin/settings', { method: 'POST', body: JSON.stringify(payload) });
    if (!res.success) return notify(res.message || 'Gagal menyimpan pengaturan.', 'error');
    AUTH.config = res.config;
    notify(res.message, 'success');
    await loadAdminOverview();
  };

  function renderAdminPayments(payments) {
    const host = $('admPaymentsList');
    if (!payments || !payments.length) {
      host.innerHTML = '<div class="text-center py-8 text-xs opacity-70">Belum ada transaksi pembayaran masuk.</div>';
      return;
    }
    const badgeMap = {
      pending: '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-500/20 text-amber-700 dark:text-amber-300">MENUNGGU</span>',
      approved: '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-700 dark:text-emerald-300">DISETUJUI</span>',
      rejected: '<span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/20 text-rose-700 dark:text-rose-300">DITOLAK</span>'
    };
    host.innerHTML = payments.map(p => `
      <div class="rounded-xl border p-3 flex flex-col sm:flex-row gap-3 items-start justify-between" style="border-color: var(--border-color); background: var(--bg-surface);">
        <div class="flex gap-3 items-start min-w-0">
          ${p.proof_data ? `<img src="${p.proof_data}" onclick="viewProofImage(this.src)" class="w-16 h-16 object-cover rounded-lg border cursor-pointer shrink-0" title="Klik untuk perbesar bukti">` : ''}
          <div class="min-w-0 text-xs">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-extrabold">${esc(p.user_name)}</span>
              <span class="opacity-70">(${esc(p.user_email)})</span>
              ${badgeMap[p.status] || ''}
            </div>
            <div class="mt-1 font-bold" style="color: var(--emerald-text);">${fmtRp(p.amount)} • ${esc(p.method).toUpperCase()}</div>
            <div class="text-[11px] opacity-80">Pengirim: <b>${esc(p.sender_name || '-')}</b> ${p.reference_note ? '• Catatan: ' + esc(p.reference_note) : ''}</div>
            <div class="text-[10px] opacity-60 mt-0.5">${fmtDate(p.created_at)}</div>
            ${p.admin_note ? `<div class="text-[11px] mt-1 opacity-80">Catatan Admin: <i>${esc(p.admin_note)}</i></div>` : ''}
          </div>
        </div>
        <div class="flex items-center gap-1.5 shrink-0">
          ${p.status === 'pending' ? `
            <button type="button" onclick="reviewPayment(${p.id}, 'approve')" class="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs">✅ Setujui</button>
            <button type="button" onclick="reviewPayment(${p.id}, 'reject')" class="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs">❌ Tolak</button>
          ` : ''}
        </div>
      </div>
    `).join('');
  }

  window.viewProofImage = function (src) {
    const w = window.open('', '_blank');
    if (w) w.document.write(`<title>Bukti Pembayaran</title><body style="margin:0;background:#0f172a;display:grid;place-items:center;min-height:100vh;"><img src="${src}" style="max-width:95vw;max-height:95vh;border-radius:12px;"></body>`);
  };

  window.reviewPayment = async function (paymentId, action) {
    let adminNote = '';
    if (action === 'reject') {
      adminNote = prompt('Masukkan alasan penolakan (opsional):', 'Bukti transfer belum sesuai / tidak terbaca');
      if (adminNote === null) return;
    }
    const res = await api('/api/admin/payments/review', {
      method: 'POST',
      body: JSON.stringify({ paymentId, action, adminNote })
    });
    if (!res.success) return notify(res.message, 'error');
    notify(res.message, 'success');
    await loadAdminOverview();
  };

  function renderAdminUsers(users) {
    const host = $('admUsersList');
    if (!users || !users.length) {
      host.innerHTML = '<div class="text-center py-8 text-xs opacity-70">Belum ada pengguna terdaftar.</div>';
      return;
    }
    host.innerHTML = users.map(u => {
      const isSelf = AUTH.user && u.id === AUTH.user.id;
      const isActive = u.role === 'admin' || u.access_status === 'active';
      return `
        <div class="rounded-xl border p-3 flex flex-col sm:flex-row gap-2 items-start sm:items-center justify-between text-xs" style="border-color: var(--border-color); background: var(--bg-surface);">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-extrabold">${esc(u.name)}</span>
              <span class="opacity-70">${esc(u.email)}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${u.role === 'admin' ? 'bg-sky-500/20 text-sky-600 dark:text-sky-300' : 'bg-slate-500/15'}">${u.role.toUpperCase()}</span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-extrabold ${isActive ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300' : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'}">${u.role === 'admin' ? 'AKSES PENUH' : esc(u.access_status).toUpperCase()}</span>
            </div>
            <div class="text-[11px] opacity-70 mt-0.5">
              Masa berlaku: <b>${u.role === 'admin' ? 'Selamanya' : (u.access_status === 'active' ? fmtDate(u.access_expires_at) : '-')}</b> • Item RAB: <b>${u.rab_count}</b>
            </div>
          </div>
          ${!isSelf ? `
            <div class="flex flex-wrap gap-1.5 shrink-0">
              ${u.access_status !== 'active' ? `<button type="button" onclick="adminUserAction(${u.id}, 'activate')" class="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px]">✅ Aktifkan</button>` : `<button type="button" onclick="adminUserAction(${u.id}, 'revoke')" class="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px]">🔒 Cabut</button>`}
              <button type="button" onclick="adminUserAction(${u.id}, 'toggle_role')" class="px-2.5 py-1 rounded-lg border font-bold text-[11px]" style="border-color: var(--border-color);">${u.role === 'admin' ? 'Jadikan User' : 'Jadikan Admin'}</button>
              <button type="button" onclick="adminUserAction(${u.id}, 'delete')" class="px-2.5 py-1 rounded-lg bg-rose-600/15 text-rose-600 dark:text-rose-300 font-bold text-[11px]">🗑️</button>
            </div>
          ` : '<span class="text-[11px] font-bold opacity-60">Akun Anda</span>'}
        </div>
      `;
    }).join('');
  }

  window.adminUserAction = async function (userId, action) {
    if (action === 'delete' && !confirm('Hapus pengguna ini beserta seluruh data RAB dan riwayat pembayarannya?')) return;
    const res = await api('/api/admin/users/update', { method: 'POST', body: JSON.stringify({ userId, action }) });
    if (!res.success) return notify(res.message, 'error');
    notify(res.message, 'success');
    await loadAdminOverview();
  };

  window.submitAdminPassword = async function (e) {
    e.preventDefault();
    const currentPassword = $('admCurrPass').value;
    const newPassword = $('admNewPass').value;
    const res = await api('/api/admin/password', { method: 'POST', body: JSON.stringify({ currentPassword, newPassword }) });
    if (!res.success) return notify(res.message, 'error');
    $('admCurrPass').value = '';
    $('admNewPass').value = '';
    notify(res.message, 'success');
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootAuth);
  else bootAuth();
})();
