const STORAGE_TOKEN_KEY = 'smarttrace_auth_token';

const state = {
  token: localStorage.getItem(STORAGE_TOKEN_KEY) || null,
  user: null,
  tickets: [],
  stats: null,
  activeTicket: null,
  notifications: [],
  unreadCount: 0,
  lastKnownUnread: null,
  currentView: 'dashboard',
  pollTimer: null
};

const STATUS_LABELS = {
  diagnosed: '🔎 Terdiagnosis',
  in_progress: '⏳ Dicoba Mandiri',
  escalated: '🚨 Dieskalasi ke IT',
  it_handling: '🛠️ Sedang Ditangani IT',
  resolved: '✅ Selesai (Teratasi)'
};

const CATEGORY_META = {
  network: { icon: '🌐', short: 'Network (Jaringan)', badgeClass: 'badge-network', barColor: '#0284c7' },
  hardware: { icon: '🔧', short: 'Hardware (Perangkat Keras)', badgeClass: 'badge-hardware', barColor: '#d97706' },
  software: { icon: '💻', short: 'Software (Perangkat Lunak)', badgeClass: 'badge-software', barColor: '#7c3aed' }
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDate(iso) {
  if (!iso) return '-';
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3600);
}

const API_ORIGIN = window.location.protocol === 'file:' ? 'http://localhost:3000' : '';

async function requestWithFallback(url, options = {}) {
  const isLoginOrReg = url === '/api/auth/login' || url === '/api/auth/register';
  if (!isLoginOrReg && state.token && state.token.startsWith('local_') && window.LocalFallbackAPI) {
    return window.LocalFallbackAPI.handle(url, options, state.token);
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    const res = await fetch(`${API_ORIGIN}${url}`, { ...options, signal: controller.signal });
    clearTimeout(timer);
    return res;
  } catch (err) {
    if (window.LocalFallbackAPI) {
      return window.LocalFallbackAPI.handle(url, options, state.token);
    }
    throw err;
  }
}

async function apiFetch(url, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (state.token) {
    headers.Authorization = `Bearer ${state.token}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await requestWithFallback(url, { ...options, headers });
  if (res.status === 401 && state.token) {
    handleLogout(false);
    showToast('Sesi login telah berakhir, silakan masuk kembali.');
    throw new Error('Unauthorized');
  }
  return res;
}

// ==================== AUTH FLOW ====================

function showAuthScreen() {
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('appShell').classList.add('hidden');
  if (state.pollTimer) {
    clearInterval(state.pollTimer);
    state.pollTimer = null;
  }
}

function showAppShell() {
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('appShell').classList.remove('hidden');
  renderUserIdentity();
  prefillReporterFields();
  fetchTickets();
  fetchNotifications(true);

  if (state.pollTimer) clearInterval(state.pollTimer);
  state.pollTimer = setInterval(() => {
    if (state.user) {
      fetchNotifications(false);
      if (state.currentView === 'dashboard') {
        fetchTickets(true);
      } else if (state.currentView === 'detail' && state.activeTicket) {
        refreshActiveTicketSilently();
      }
    }
  }, 7000);
}

function renderUserIdentity() {
  const u = state.user;
  if (!u) return;
  const isIT = u.role === 'it_admin';
  const initials = u.name
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  document.getElementById('userAvatar').textContent = initials || 'U';
  document.getElementById('userDisplayName').textContent = u.name;
  document.getElementById('userDeptDisplay').textContent = u.department || 'Pengguna';

  const roleBadge = document.getElementById('userRoleBadge');
  roleBadge.textContent = isIT ? 'IT / ADMIN' : 'USER';
  roleBadge.classList.toggle('it', isIT);

  document.getElementById('topbarRoleSubtitle').textContent = isIT
    ? 'Panel Helpdesk & Penanganan Eskalasi IT'
    : 'Portal Pelaporan & Panduan Mandiri Pengguna';

  document.getElementById('navDashboardLabel').textContent = isIT ? 'Semua Tiket & Eskalasi' : 'Tiket Saya';
  document.getElementById('ticketListHeading').textContent = isIT
    ? 'Daftar Seluruh Tiket Pengguna'
    : 'Daftar Tiket Pelaporan Saya';
  document.getElementById('ticketListSubdesc').textContent = isIT
    ? 'Sebagai IT/Admin, Anda dapat memantau semua tiket, menerima eskalasi, dan mengirim balasan tindak lanjut ke pelapor.'
    : 'Menampilkan tiket yang Anda buat. Klik tiket untuk melihat panduan solusi atau berdiskusi dengan Teknisi IT.';
}

function prefillReporterFields() {
  if (!state.user) return;
  const repEl = document.getElementById('reporterName');
  const deptEl = document.getElementById('department');
  if (repEl && !repEl.value) repEl.value = state.user.name;
  if (deptEl && !deptEl.value) deptEl.value = state.user.department || '';
}

async function restoreSession() {
  if (!state.token) {
    showAuthScreen();
    return;
  }
  try {
    const res = await apiFetch('/api/auth/me');
    if (!res.ok) throw new Error('Invalid token');
    const data = await res.json();
    state.user = data.user;
    showAppShell();
  } catch (_) {
    state.token = null;
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    showAuthScreen();
  }
}

async function performLogin(username, password) {
  const errEl = document.getElementById('loginError');
  errEl.classList.add('hidden');

  try {
    const res = await requestWithFallback('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      errEl.textContent = data.error || 'Gagal masuk.';
      errEl.classList.remove('hidden');
      return;
    }

    state.token = data.token;
    state.user = data.user;
    state.lastKnownUnread = null;
    localStorage.setItem(STORAGE_TOKEN_KEY, data.token);

    document.getElementById('filterStatus').value = 'all';
    document.getElementById('filterCategory').value = 'all';
    document.getElementById('searchInput').value = '';
    switchView('dashboard');
    showAppShell();
    showToast(`Selamat datang, ${data.user.name}!`);
  } catch (_) {
    errEl.textContent = 'Gagal menghubungi server.';
    errEl.classList.remove('hidden');
  }
}

function handleLogout(notify = true) {
  state.token = null;
  state.user = null;
  state.tickets = [];
  state.activeTicket = null;
  state.lastKnownUnread = null;
  localStorage.removeItem(STORAGE_TOKEN_KEY);
  document.getElementById('notifDropdown').classList.add('hidden');
  document.getElementById('ticketForm').reset();
  showAuthScreen();
  if (notify) showToast('Anda telah keluar dari akun.');
}

// ==================== NOTIFICATIONS ====================

async function fetchNotifications(isInitial = false) {
  try {
    const res = await apiFetch('/api/notifications');
    if (!res.ok) return;
    const data = await res.json();

    if (!isInitial && state.lastKnownUnread !== null && data.unreadCount > state.lastKnownUnread) {
      const newest = data.notifications.find((n) => !n.isRead);
      if (newest) {
        showToast(newest.title);
      }
    }

    state.lastKnownUnread = data.unreadCount;
    state.unreadCount = data.unreadCount;
    state.notifications = data.notifications || [];
    renderNotificationsUI();
  } catch (_) {
    // ignore background error
  }
}

function renderNotificationsUI() {
  const badge = document.getElementById('notifBadge');
  if (state.unreadCount > 0) {
    badge.textContent = state.unreadCount > 9 ? '9+' : String(state.unreadCount);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }

  const listEl = document.getElementById('notifList');
  if (state.notifications.length === 0) {
    listEl.innerHTML = '<div class="empty-state" style="padding:20px;"><p style="font-size:0.83rem;">Belum ada notifikasi.</p></div>';
    return;
  }

  listEl.innerHTML = state.notifications
    .map(
      (n) => `
      <div class="notif-item ${n.isRead ? '' : 'unread'} ${n.type === 'escalation' ? 'escalation' : ''}" data-notif-id="${escapeHtml(n.id)}" data-ticket-id="${escapeHtml(n.ticketId)}">
        <div class="notif-item-title">${escapeHtml(n.title)}</div>
        <div class="notif-item-body">${escapeHtml(n.body)}</div>
        <div class="notif-item-time">${formatDate(n.createdAt)} • Klik untuk buka tiket</div>
      </div>
    `
    )
    .join('');

  listEl.querySelectorAll('.notif-item').forEach((item) => {
    item.addEventListener('click', async () => {
      const notifId = item.dataset.notifId;
      const ticketId = item.dataset.ticketId;
      document.getElementById('notifDropdown').classList.add('hidden');
      await apiFetch(`/api/notifications/${encodeURIComponent(notifId)}/read`, { method: 'POST' });
      fetchNotifications(true);
      if (ticketId) {
        await openTicketDetail(ticketId, true);
      }
    });
  });
}

// ==================== VIEWS & DASHBOARD ====================

function switchView(viewName) {
  state.currentView = viewName;
  document.querySelectorAll('.view-section').forEach((sec) => sec.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });

  if (viewName === 'create') {
    prefillReporterFields();
  }
  renderRoleBanner();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderRoleBanner() {
  const bannerEl = document.getElementById('roleHeroBanner');
  if (!state.user || state.currentView !== 'dashboard') {
    bannerEl.innerHTML = '';
    return;
  }

  const isIT = state.user.role === 'it_admin';
  const stats = state.stats || { escalated: 0, total: 0 };

  if (isIT) {
    bannerEl.innerHTML = `
      <div class="welcome-banner it-mode">
        <div>
          <h2>🛡️ Pusat Monitoring &amp; Eskalasi Tim IT</h2>
          <p>Halo <strong>${escapeHtml(state.user.name)}</strong> — Anda melihat seluruh tiket pengguna lintas divisi. Balas tiket eskalasi untuk memberi arahan ke pelapor.</p>
        </div>
        <button class="btn btn-white" id="btnBannerFilterEscalated">
          🚨 Cek Antrean Eskalasi (${stats.escalated})
        </button>
      </div>
      ${
        stats.escalated > 0
          ? `<div class="it-escalation-strip">
              <div>
                <strong>🚨 Perhatian: Terdapat ${stats.escalated} tiket yang dieskalasi oleh pengguna dan menunggu respons Teknisi IT!</strong>
                <span>Klik tombol di samping untuk menampilkan tiket eskalasi dan mengirim balasan tindak lanjut.</span>
              </div>
              <button class="btn btn-danger" id="btnStripShowEscalated">Tampilkan Tiket Eskalasi</button>
            </div>`
          : ''
      }
    `;

    const filterEsc = () => {
      document.getElementById('filterStatus').value = 'escalated';
      renderQuickPills();
      renderFilteredTicketList();
    };
    document.getElementById('btnBannerFilterEscalated')?.addEventListener('click', filterEsc);
    document.getElementById('btnStripShowEscalated')?.addEventListener('click', filterEsc);
  } else {
    bannerEl.innerHTML = `
      <div class="welcome-banner">
        <div>
          <h2>👋 Halo, ${escapeHtml(state.user.name)}!</h2>
          <p>Ada kendala komputer atau jaringan? Buat tiket keluhan, dapatkan panduan perbaikan otomatis, atau eskalasi ke Teknisi IT bila butuh bantuan lebih lanjut.</p>
        </div>
        <button class="btn btn-white" id="btnBannerNewTicket">
          ➕ Buat Tiket Masalah Baru
        </button>
      </div>
    `;
    document.getElementById('btnBannerNewTicket')?.addEventListener('click', () => switchView('create'));
  }
}

async function fetchTickets(silent = false) {
  try {
    const res = await apiFetch('/api/tickets');
    if (!res.ok) return;
    const data = await res.json();
    state.tickets = data.tickets || [];
    state.stats = data.stats || null;
    renderDashboard();
  } catch (_) {
    if (!silent) showToast('Gagal memuat daftar tiket.');
  }
}

function renderQuickPills() {
  const currentStatus = document.getElementById('filterStatus').value;
  const counts = {
    all: state.tickets.length,
    escalated: state.tickets.filter((t) => t.status === 'escalated').length,
    it_handling: state.tickets.filter((t) => t.status === 'it_handling').length,
    active_self: state.tickets.filter((t) => t.status === 'diagnosed' || t.status === 'in_progress').length,
    resolved: state.tickets.filter((t) => t.status === 'resolved').length
  };

  const pills = [
    { val: 'all', label: 'Semua Tiket', count: counts.all },
    { val: 'escalated', label: '🚨 Dieskalasi ke IT', count: counts.escalated },
    { val: 'it_handling', label: '🛠️ Ditangani IT', count: counts.it_handling },
    { val: 'in_progress', label: '⏳ Dicoba Mandiri', count: state.tickets.filter((t) => t.status === 'in_progress').length },
    { val: 'resolved', label: '✅ Selesai', count: counts.resolved }
  ];

  const container = document.getElementById('quickStatusPills');
  container.innerHTML = pills
    .map(
      (p) => `
      <button type="button" class="q-pill ${currentStatus === p.val ? 'active' : ''}" data-qstatus="${p.val}">
        <span>${p.label}</span>
        <span class="q-pill-count">${p.count}</span>
      </button>
    `
    )
    .join('');

  container.querySelectorAll('.q-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('filterStatus').value = btn.dataset.qstatus;
      renderQuickPills();
      renderFilteredTicketList();
    });
  });
}

function renderDashboard() {
  const stats = state.stats || {
    total: 0,
    openOrActive: 0,
    escalated: 0,
    itHandling: 0,
    resolved: 0,
    byCategory: { network: 0, hardware: 0, software: 0 }
  };
  const isIT = state.user && state.user.role === 'it_admin';

  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card">
      <div class="stat-label"><span>${isIT ? 'Total Semua Tiket' : 'Tiket Saya'}</span><span>📋</span></div>
      <div class="stat-value">${stats.total}</div>
      <div class="stat-sub">${stats.openOrActive} aktif • ${stats.resolved} selesai</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Eskalasi ke IT</span><span>🚨</span></div>
      <div class="stat-value" style="color: var(--danger)">${stats.escalated}</div>
      <div class="stat-sub">${stats.itHandling} sedang ditangani IT</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Network</span><span>🌐</span></div>
      <div class="stat-value" style="color: var(--net-color)">${stats.byCategory.network}</div>
      <div class="stat-sub">Jaringan &amp; Internet</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Hardware</span><span>🔧</span></div>
      <div class="stat-value" style="color: var(--hw-color)">${stats.byCategory.hardware}</div>
      <div class="stat-sub">Fisik &amp; Perangkat Keras</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Software</span><span>💻</span></div>
      <div class="stat-value" style="color: var(--sw-color)">${stats.byCategory.software}</div>
      <div class="stat-sub">Windows, Driver &amp; Aplikasi</div>
    </div>
  `;

  renderRoleBanner();
  renderQuickPills();
  renderFilteredTicketList();
}

function renderFilteredTicketList() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const catFilter = document.getElementById('filterCategory').value;
  const statusFilter = document.getElementById('filterStatus').value;
  const isIT = state.user && state.user.role === 'it_admin';

  const filtered = state.tickets.filter((t) => {
    const cat = t.diagnosis ? t.diagnosis.category : '';
    if (catFilter !== 'all' && cat !== catFilter) return false;
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    if (q) {
      const hay = `${t.id} ${t.title} ${t.reporterName} ${t.department} ${t.deviceName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const listEl = document.getElementById('ticketList');
  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div class="empty-state">
        <p style="margin-bottom: 10px;">Tidak ada tiket yang sesuai filter saat ini.</p>
        ${
          !isIT && state.tickets.length === 0
            ? '<button type="button" class="btn btn-primary" id="btnEmptyCreate">+ Buat Tiket Pertama Anda</button>'
            : ''
        }
      </div>
    `;
    document.getElementById('btnEmptyCreate')?.addEventListener('click', () => switchView('create'));
    return;
  }

  listEl.innerHTML = filtered
    .map((t) => {
      const diag = t.diagnosis || {};
      const catMeta = CATEGORY_META[diag.category] || CATEGORY_META.software;
      const steps = diag.guidanceSteps || [];
      const doneCount = steps.filter((s) => s.completed).length;
      const msgCount = Array.isArray(t.messages) ? t.messages.length : 0;

      return `
        <div class="ticket-item ${t.status === 'escalated' ? 'is-escalated' : ''}" data-ticket-id="${escapeHtml(t.id)}">
          <div class="ticket-main">
            <div class="ticket-meta-top">
              <span class="ticket-id">${escapeHtml(t.id)}</span>
              <span class="badge ${catMeta.badgeClass}">${catMeta.icon} ${escapeHtml(catMeta.short)}</span>
              <span class="urgency-tag urgency-${escapeHtml(t.urgency)}">Urgensi: ${escapeHtml(t.urgency)}</span>
              ${msgCount > 0 ? `<span class="msg-indicator">💬 ${msgCount} pesan diskusi</span>` : ''}
            </div>
            <div class="ticket-title">${escapeHtml(t.title)}</div>
            <div class="ticket-subinfo">
              👤 ${escapeHtml(t.reporterName)} (${escapeHtml(t.department)}) • 🖥️ ${escapeHtml(t.deviceName)} • 🕒 Diperbarui ${formatDate(t.updatedAt || t.createdAt)}
            </div>
          </div>
          <div class="ticket-right">
            <span class="badge status-${escapeHtml(t.status)}">${escapeHtml(STATUS_LABELS[t.status] || t.status)}</span>
            <span class="ticket-subinfo">Panduan mandiri: ${doneCount}/${steps.length} langkah</span>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.ticket-item').forEach((item) => {
    item.addEventListener('click', () => openTicketDetail(item.dataset.ticketId, false));
  });
}

// ==================== DETAIL TIKET, TRACE & DISKUSI ESKALASI IT ====================

async function openTicketDetail(ticketId, scrollToChat = false) {
  try {
    const res = await apiFetch(`/api/tickets/${encodeURIComponent(ticketId)}`);
    if (!res.ok) {
      const err = await res.json();
      showToast(err.error || 'Tiket tidak dapat diakses.');
      return;
    }
    const ticket = await res.json();
    state.activeTicket = ticket;
    renderTicketDetail(ticket);
    switchView('detail');
    if (scrollToChat) {
      setTimeout(() => {
        document.getElementById('escalationChatSection')?.scrollIntoView({ behavior: 'smooth' });
      }, 150);
    }
  } catch (_) {
    showToast('Gagal memuat detail tiket.');
  }
}

async function refreshActiveTicketSilently() {
  if (!state.activeTicket) return;
  try {
    const res = await apiFetch(`/api/tickets/${encodeURIComponent(state.activeTicket.id)}`);
    if (!res.ok) return;
    const fresh = await res.json();
    const oldLen = (state.activeTicket.messages || []).length;
    const newLen = (fresh.messages || []).length;
    if (newLen !== oldLen || fresh.status !== state.activeTicket.status) {
      const draftReply = document.getElementById('replyMessageInput')?.value || '';
      state.activeTicket = fresh;
      renderTicketDetail(fresh);
      const inputAfter = document.getElementById('replyMessageInput');
      if (inputAfter && draftReply) inputAfter.value = draftReply;
    }
  } catch (_) {
    // ignore silent refresh error
  }
}

function buildLifecycleHtml(status) {
  const isEscalated = status === 'escalated';
  const isItHandling = status === 'it_handling';
  const isResolved = status === 'resolved';

  return `
    <div class="ticket-lifecycle no-print">
      <div class="lc-step done">✓ 1. Tiket &amp; Auto-Trace</div>
      <div class="lc-step ${status === 'diagnosed' || status === 'in_progress' ? 'current' : 'done'}">
        ${status === 'diagnosed' || status === 'in_progress' ? '●' : '✓'} 2. Panduan Mandiri
      </div>
      <div class="lc-step ${isEscalated ? 'alert' : isItHandling ? 'current' : isResolved ? 'done' : ''}">
        ${isEscalated ? '🚨' : isItHandling ? '🛠️' : '3.'} Eskalasi &amp; Tindak Lanjut IT
      </div>
      <div class="lc-step ${isResolved ? 'done' : ''}">
        ${isResolved ? '✅' : '4.'} Selesai / Teratasi
      </div>
    </div>
  `;
}

function renderTicketDetail(ticket) {
  const isIT = state.user && state.user.role === 'it_admin';
  const diag = ticket.diagnosis || {};
  const catMeta = CATEGORY_META[diag.category] || CATEGORY_META.software;
  const breakdown = diag.categoryBreakdown || { network: 33, hardware: 33, software: 34 };
  const steps = diag.guidanceSteps || [];
  const completedSteps = steps.filter((s) => s.completed).length;
  const progressPct = steps.length > 0 ? Math.round((completedSteps / steps.length) * 100) : 0;
  const messages = Array.isArray(ticket.messages) ? ticket.messages : [];

  const container = document.getElementById('ticketDetailContainer');
  container.innerHTML = `
    ${buildLifecycleHtml(ticket.status)}

    <!-- HEADER INFORMASI TIKET -->
    <div class="card">
      <div class="card-header-flex" style="margin-bottom: 10px;">
        <div>
          <div class="ticket-meta-top">
            <span class="ticket-id">${escapeHtml(ticket.id)}</span>
            <span class="badge status-${escapeHtml(ticket.status)}">${escapeHtml(STATUS_LABELS[ticket.status] || ticket.status)}</span>
            <span class="urgency-tag urgency-${escapeHtml(ticket.urgency)}">Urgensi: ${escapeHtml(ticket.urgency)}</span>
            ${diag.telemetryIncluded ? '<span class="badge" style="background:#dcfce7;color:#166534;">🩺 Termasuk Scan Perangkat</span>' : ''}
          </div>
          <h2 class="section-title" style="font-size: 1.3rem; margin-top: 6px;">${escapeHtml(ticket.title)}</h2>
        </div>
        <div style="text-align: right; font-size: 0.82rem; color: var(--text-muted);">
          <div>Dilaporkan: <strong>${formatDate(ticket.createdAt)}</strong></div>
          <div>Pelapor: <strong>${escapeHtml(ticket.reporterName)}</strong> (${escapeHtml(ticket.department)})</div>
          <div>Perangkat: <strong>${escapeHtml(ticket.deviceName)}</strong></div>
          ${ticket.assignedAdmin ? `<div>Ditangani IT: <strong>${escapeHtml(ticket.assignedAdmin)}</strong></div>` : ''}
        </div>
      </div>
      <div style="background: var(--surface-alt); border: 1px solid var(--border); padding: 12px 14px; border-radius: 8px; font-size: 0.9rem;">
        <strong>Deskripsi Keluhan Pelapor:</strong> ${escapeHtml(ticket.description)}
      </div>
    </div>

    <!-- HASIL TRACE UTAMA -->
    <div class="diagnosis-hero cat-${escapeHtml(diag.category)}">
      <div class="hero-grid">
        <div>
          <div class="domain-pill-lg ${catMeta.badgeClass}">
            <span>${catMeta.icon}</span>
            <span>Hasil Trace: Masalah pada ${escapeHtml(diag.categoryLabel)}</span>
          </div>
          <div class="diag-title">${escapeHtml(diag.diagnosisTitle)}</div>
          <div class="diag-subcomp">Komponen Terkait: ${escapeHtml(diag.subComponent)} • Tingkat Dampak: ${escapeHtml(diag.severity)}</div>
          <div class="diag-summary-box">
            <strong>Penjelasan Singkat Temuan:</strong><br/>
            ${escapeHtml(diag.rootCauseSummary)}
          </div>
        </div>

        <div class="prob-card">
          <div class="prob-header">
            <span>Skor Penelusuran Bagian</span>
            <span style="color: var(--primary);">Keyakinan: ${diag.confidence}%</span>
          </div>

          <div class="prob-row">
            <div class="prob-label-line">
              <span>🌐 Network (Jaringan)</span>
              <span>${breakdown.network}%</span>
            </div>
            <div class="prob-bar-bg">
              <div class="prob-bar-fill" style="width:${breakdown.network}%; background:${CATEGORY_META.network.barColor}"></div>
            </div>
          </div>

          <div class="prob-row">
            <div class="prob-label-line">
              <span>🔧 Hardware (Perangkat Keras)</span>
              <span>${breakdown.hardware}%</span>
            </div>
            <div class="prob-bar-bg">
              <div class="prob-bar-fill" style="width:${breakdown.hardware}%; background:${CATEGORY_META.hardware.barColor}"></div>
            </div>
          </div>

          <div class="prob-row">
            <div class="prob-label-line">
              <span>💻 Software (Perangkat Lunak)</span>
              <span>${breakdown.software}%</span>
            </div>
            <div class="prob-bar-bg">
              <div class="prob-bar-fill" style="width:${breakdown.software}%; background:${CATEGORY_META.software.barColor}"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- PETUNJUK PENYELESAIAN MASALAH (STEP-BY-STEP GUIDANCE) -->
    <div class="card">
      <div class="card-header-flex" style="margin-bottom: 6px;">
        <div>
          <h3 class="section-title">🛠️ Petunjuk Mengatasi Masalah (Langkah Mandiri)</h3>
          <p class="section-desc">Ikuti petunjuk berikut secara berurutan. Centang kotak di sebelah kiri setiap langkah yang sudah dicoba.</p>
        </div>
        ${
          !isIT && ticket.status !== 'resolved'
            ? `<div style="display:flex;gap:8px;flex-wrap:wrap;" class="no-print">
                <button type="button" class="btn btn-success" id="btnQuickResolveTop">✅ Masalah Sudah Teratasi</button>
                ${
                  ticket.status !== 'escalated' && ticket.status !== 'it_handling'
                    ? '<button type="button" class="btn btn-danger-soft" id="btnOpenEscalateTop">🚨 Belum Berhasil? Eskalasi ke IT</button>'
                    : ''
                }
              </div>`
            : ''
        }
      </div>

      <div class="guidance-progress-wrap">
        <div class="guidance-progress-top">
          <span>Progres Langkah Perbaikan</span>
          <span>${completedSteps} dari ${steps.length} langkah dicoba (${progressPct}%)</span>
        </div>
        <div class="prob-bar-bg" style="height: 10px;">
          <div class="prob-bar-fill" style="width: ${progressPct}%; background: var(--success);"></div>
        </div>
      </div>

      <div class="guidance-steps-list">
        ${steps
          .map(
            (step) => `
            <div class="g-step-card ${step.completed ? 'completed' : ''}">
              <div class="g-step-header">
                <label class="g-check-label">
                  <input type="checkbox" class="step-checkbox" data-step="${step.stepNumber}" ${step.completed ? 'checked' : ''} />
                  <span>Langkah ${step.stepNumber}: ${escapeHtml(step.title)}</span>
                </label>
                <span class="level-badge">Tingkat: ${escapeHtml(step.level)}</span>
              </div>
              <div class="g-instruction">${escapeHtml(step.instruction)}</div>
              ${
                step.command
                  ? `<div class="cmd-box">
                      <code>${escapeHtml(step.command)}</code>
                      <button type="button" class="cmd-copy-btn no-print" data-cmd="${escapeHtml(step.command)}">Salin Perintah</button>
                    </div>`
                  : ''
              }
              <div class="g-outcome">
                <strong>Tanda Berhasil:</strong> ${escapeHtml(step.expectedOutcome)}
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <!-- RUANG ESKALASI & PERCAKAPAN TINDAK LANJUT IT -->
    <div id="escalationChatSection" class="card chat-card ${ticket.status === 'escalated' ? 'escalated-active' : ''}">
      <div class="card-header-flex" style="margin-bottom: 6px;">
        <div>
          <h3 class="section-title">
            ${isIT ? '🛡️ Panel Penanganan & Balasan Teknisi IT' : '💬 Bantuan Eskalasi & Diskusi dengan Teknisi IT'}
          </h3>
          <p class="section-desc">
            ${
              isIT
                ? 'Kirim balasan arahan atau jadwal pengecekan ke pelapor. Pelapor akan langsung menerima notifikasi balasan Anda.'
                : 'Jika langkah panduan mandiri belum mengatasi kendala, eskalasikan ke Tim IT atau balas pesan Teknisi IT di bawah ini.'
            }
          </p>
        </div>
        <span class="badge status-${escapeHtml(ticket.status)}">${escapeHtml(STATUS_LABELS[ticket.status] || ticket.status)}</span>
      </div>

      <div class="escalation-alert">
        <strong>📌 Panduan Kapan Perlu Eskalasi ke IT:</strong> ${escapeHtml(diag.escalationCriteria)}
      </div>

      <!-- THREAD PERCAKAPAN -->
      <div class="chat-thread" id="chatThreadBox">
        ${
          messages.length === 0
            ? `<div class="chat-empty">
                Belum ada riwayat eskalasi atau percakapan pada tiket ini.<br/>
                ${
                  isIT
                    ? 'Anda dapat langsung mengirim pesan proaktif kepada pelapor melalui kolom di bawah.'
                    : 'Klik tombol <strong>"Eskalasi ke Teknisi IT"</strong> jika Anda memerlukan bantuan langsung.'
                }
              </div>`
            : messages
                .map((m) => {
                  const fromIT = m.senderRole === 'it_admin';
                  const isEsc = m.type === 'escalation';
                  return `
                    <div class="chat-bubble ${fromIT ? 'from-it' : 'from-user'} ${isEsc ? 'type-escalation' : ''}">
                      <div class="chat-meta">
                        <span class="chat-sender-badge ${isEsc ? 'esc' : fromIT ? 'it' : 'usr'}">
                          ${isEsc ? '🚨 ESKALASI USER' : fromIT ? '🛡️ TEKNISI IT' : '👤 PELAPOR'}
                        </span>
                        <strong>${escapeHtml(m.senderName)}</strong>
                        <span>• ${formatDate(m.createdAt)}</span>
                      </div>
                      <div class="chat-text">${escapeHtml(m.message)}</div>
                    </div>
                  `;
                })
                .join('')
        }
      </div>

      <!-- COMPOSER BALASAN / TOMBOL AKSI SESUAI ROLE -->
      <div class="no-print">
        ${
          isIT
            ? `
            <div class="reply-composer">
              <div class="quick-replies-bar">
                <span class="preset-label">Template Cepat IT:</span>
                <button type="button" class="btn-chip it-quick-tpl" data-tpl="Halo ${escapeHtml(ticket.reporterName)}, tiket eskalasi Anda sudah kami terima. Teknisi IT akan segera menuju meja/ruangan Anda untuk pengecekan langsung.">🏃 Teknisi menuju lokasi</button>
                <button type="button" class="btn-chip it-quick-tpl" data-tpl="Halo ${escapeHtml(ticket.reporterName)}, mohon coba jalankan perintah pada panduan langkah ke-1 dan ke-2 sebagai Administrator, lalu kabari hasilnya di sini ya.">🛠️ Pandu coba langkah</button>
                <button type="button" class="btn-chip it-quick-tpl" data-tpl="Kendala telah selesai kami perbaiki dari sisi sistem/jaringan. Silakan dicoba kembali dan konfirmasi apabila sudah berjalan normal.">✅ Konfirmasi perbaikan selesai</button>
              </div>
              <form id="replyForm">
                <textarea id="replyMessageInput" rows="3" required placeholder="Tulis balasan, instruksi tambahan, atau tindak lanjut untuk ${escapeHtml(ticket.reporterName)}..."></textarea>
                <div class="reply-actions-row">
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <label for="itStatusSelect" style="font-size:0.83rem;font-weight:600;">Ubah Status Tiket:</label>
                    <select id="itStatusSelect" style="padding:7px 10px;border-radius:8px;border:1px solid var(--border);font-size:0.84rem;">
                      <option value="it_handling" ${ticket.status === 'escalated' || ticket.status === 'it_handling' ? 'selected' : ''}>🛠️ Sedang Ditangani IT</option>
                      <option value="resolved" ${ticket.status === 'resolved' ? 'selected' : ''}>✅ Selesai (Teratasi)</option>
                      <option value="escalated">🚨 Tetap Antrean Eskalasi</option>
                    </select>
                  </div>
                  <button type="submit" class="btn btn-primary">📨 Kirim Balasan ke Pelapor</button>
                </div>
              </form>
            </div>
            `
            : `
            <div class="reply-composer">
              ${
                ticket.status !== 'escalated' && ticket.status !== 'it_handling' && messages.length === 0
                  ? `<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                      <div>
                        <strong style="font-size:0.92rem;">Butuh bantuan langsung dari Tim IT?</strong>
                        <p style="font-size:0.82rem;color:var(--text-muted);">Klik tombol Eskalasi agar Teknisi IT mendapatkan notifikasi dan membantu menangani perangkat Anda.</p>
                      </div>
                      <div style="display:flex;gap:8px;flex-wrap:wrap;">
                        ${ticket.status !== 'resolved' ? '<button type="button" class="btn btn-success" id="btnResolveBottom">✅ Tandai Masalah Teratasi</button>' : ''}
                        <button type="button" class="btn btn-danger" id="btnOpenEscalateModal">🚨 Eskalasi ke Teknisi IT</button>
                      </div>
                    </div>`
                  : `<form id="replyForm">
                      <label for="replyMessageInput" style="display:block;font-size:0.85rem;font-weight:600;margin-bottom:6px;">Balas Pesan / Kirim Update ke Teknisi IT:</label>
                      <textarea id="replyMessageInput" rows="2" required placeholder="Tulis pesan balasan atau kondisi terbaru perangkat Anda untuk Tim IT..."></textarea>
                      <div class="reply-actions-row">
                        <div>
                          ${
                            ticket.status !== 'resolved'
                              ? '<button type="button" class="btn btn-success" id="btnResolveBottom">✅ Masalah Sudah Teratasi</button>'
                              : '<span style="font-size:0.82rem;color:var(--success);font-weight:700;">Tiket ini telah selesai teratasi.</span>'
                          }
                        </div>
                        <button type="submit" class="btn btn-primary">💬 Kirim Balasan ke IT</button>
                      </div>
                    </form>`
              }
            </div>
            `
        }
      </div>
    </div>

    <!-- DETAIL TEKNIS TRACE LOG & TEMUAN DIAGNOSTIK -->
    <div class="resolution-grid" style="margin-bottom: 20px;">
      <div class="card" style="margin-bottom: 0;">
        <h3 class="section-title" style="font-size: 1.05rem;">🔎 Riwayat Alur Penelusuran (Trace Log)</h3>
        <p class="section-desc">Bagaimana aplikasi melacak lokasi masalah pada tiket ini.</p>
        <div class="timeline-list">
          ${(diag.traceTimeline || [])
            .map(
              (tl) => `
              <div class="timeline-step ${tl.status === 'anomaly' ? 'anomaly' : ''}">
                <div class="tl-icon">${tl.status === 'anomaly' ? '!' : '✓'}</div>
                <div class="tl-body">
                  <strong>Tahap ${tl.step}: ${escapeHtml(tl.stage)}</strong>
                  <span>${escapeHtml(tl.summary)}</span>
                </div>
              </div>
            `
            )
            .join('')}
        </div>
      </div>

      <div class="card" style="margin-bottom: 0;">
        <h3 class="section-title" style="font-size: 1.05rem;">📊 Rincian Laporan Temuan Diagnostik</h3>
        <p class="section-desc">Observasi gejala dan hasil pengecekan komponen.</p>
        <div class="findings-grid">
          ${(diag.findings || [])
            .map(
              (f) => `
              <div class="finding-item f-${escapeHtml(f.type)}">
                <div class="finding-top">
                  <span class="finding-layer">${escapeHtml(f.layer)}</span>
                  <strong style="font-size: 0.85rem;">${escapeHtml(f.component)}</strong>
                </div>
                <div class="finding-obs">${escapeHtml(f.observation)}</div>
                <div class="finding-imp">${escapeHtml(f.implication)}</div>
              </div>
            `
            )
            .join('')}
        </div>
        <div style="margin-top: 14px; padding-top: 12px; border-top: 1px solid var(--border);">
          <strong style="font-size: 0.86rem; display: block; margin-bottom: 6px;">💡 Tips Pencegahan ke Depan:</strong>
          <ul class="tips-list">
            ${(diag.preventionTips || []).map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>
  `;

  // Scroll chat box to bottom
  const chatBox = document.getElementById('chatThreadBox');
  if (chatBox) chatBox.scrollTop = chatBox.scrollHeight;

  // Bind step checkboxes
  container.querySelectorAll('.step-checkbox').forEach((cb) => {
    cb.addEventListener('change', async (e) => {
      const stepNumber = Number(e.target.dataset.step);
      await toggleGuidanceStep(ticket.id, stepNumber, e.target.checked);
    });
  });

  // Bind copy command buttons
  container.querySelectorAll('.cmd-copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.cmd);
      showToast('Perintah berhasil disalin! Tempelkan di CMD/PowerShell.');
    });
  });

  // Bind IT Quick Reply Templates
  container.querySelectorAll('.it-quick-tpl').forEach((btn) => {
    btn.addEventListener('click', () => {
      const input = document.getElementById('replyMessageInput');
      if (input) {
        input.value = btn.dataset.tpl;
        input.focus();
      }
    });
  });

  // Bind Reply Form (IT or User)
  document.getElementById('replyForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgInput = document.getElementById('replyMessageInput');
    const message = msgInput.value.trim();
    if (!message) return;

    const statusSelect = document.getElementById('itStatusSelect');
    const newStatus = statusSelect ? statusSelect.value : undefined;

    try {
      const res = await apiFetch(`/api/tickets/${encodeURIComponent(ticket.id)}/replies`, {
        method: 'POST',
        body: JSON.stringify({ message, newStatus })
      });
      if (res.ok) {
        const updated = await res.json();
        state.activeTicket = updated;
        renderTicketDetail(updated);
        fetchTickets(true);
        showToast(isIT ? 'Balasan berhasil dikirim ke pelapor!' : 'Pesan berhasil dikirim ke Teknisi IT!');
      }
    } catch (_) {
      showToast('Gagal mengirim pesan balasan.');
    }
  });

  // Bind Escalate & Resolve buttons for User
  const openEscModal = () => {
    document.getElementById('escalateReason').value = '';
    document.getElementById('escalateModal').classList.remove('hidden');
  };
  document.getElementById('btnOpenEscalateTop')?.addEventListener('click', openEscModal);
  document.getElementById('btnOpenEscalateModal')?.addEventListener('click', openEscModal);

  const markResolved = () => {
    updateTicketStatus(ticket.id, 'resolved', 'Masalah dikonfirmasi selesai oleh pengguna.');
  };
  document.getElementById('btnQuickResolveTop')?.addEventListener('click', markResolved);
  document.getElementById('btnResolveBottom')?.addEventListener('click', markResolved);
}

async function toggleGuidanceStep(ticketId, stepNumber, completed) {
  try {
    const res = await apiFetch(`/api/tickets/${encodeURIComponent(ticketId)}/steps/${stepNumber}`, {
      method: 'PATCH',
      body: JSON.stringify({ completed })
    });
    if (res.ok) {
      const updated = await res.json();
      state.activeTicket = updated;
      renderTicketDetail(updated);
      fetchTickets(true);
    }
  } catch (_) {
    showToast('Gagal menyimpan progres langkah.');
  }
}

async function updateTicketStatus(ticketId, status, resolutionNote) {
  try {
    const res = await apiFetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, resolutionNote })
    });
    if (res.ok) {
      const updated = await res.json();
      state.activeTicket = updated;
      renderTicketDetail(updated);
      fetchTickets(true);
      showToast('Status tiket berhasil diperbarui!');
    }
  } catch (_) {
    showToast('Gagal memperbarui status tiket.');
  }
}

function playTracingAnimation(includeLiveScan) {
  const modal = document.getElementById('traceModal');
  const textEl = document.getElementById('traceStepText');
  const barEl = document.getElementById('traceProgressBar');
  const pillNet = document.getElementById('pillNet');
  const pillHw = document.getElementById('pillHw');
  const pillSw = document.getElementById('pillSw');

  modal.classList.remove('hidden');
  barEl.style.width = '18%';
  pillNet.classList.remove('scanning');
  pillHw.classList.remove('scanning');
  pillSw.classList.remove('scanning');

  const stages = [
    { pct: '36%', text: 'Memeriksa lapisan Jaringan (Adapter, DNS & Gateway)...', pill: pillNet },
    { pct: '66%', text: 'Memeriksa indikator Perangkat Keras (CPU, RAM & Penyimpanan)...', pill: pillHw },
    { pct: '88%', text: 'Menganalisis Sistem Operasi, Driver & Aplikasi...', pill: pillSw },
    { pct: '100%', text: 'Menyiapkan laporan temuan & petunjuk perbaikan...', pill: null }
  ];

  let idx = 0;
  const interval = setInterval(() => {
    if (idx >= stages.length) {
      clearInterval(interval);
      return;
    }
    const st = stages[idx];
    barEl.style.width = st.pct;
    textEl.textContent = st.text;
    pillNet.classList.remove('scanning');
    pillHw.classList.remove('scanning');
    pillSw.classList.remove('scanning');
    if (st.pill) st.pill.classList.add('scanning');
    idx += 1;
  }, includeLiveScan ? 420 : 300);

  return () => {
    clearInterval(interval);
    modal.classList.add('hidden');
  };
}

// Guided questions & Presets
function syncGuidedQuestions() {
  const val = document.getElementById('scopeSymptom').value;
  document.getElementById('qNetworkDetail').classList.toggle('hidden', val !== 'connectivity');
  document.getElementById('qPhysicalDetail').classList.toggle('hidden', val !== 'physical_device');
  document.getElementById('qSoftwareDetail').classList.toggle('hidden', val !== 'os_app');
}

const PRESETS = {
  network: {
    deviceName: 'Laptop Kerja Wi-Fi',
    urgency: 'Tinggi',
    title: 'Wi-Fi status Connected tetapi muncul pesan DNS_PROBE_FINISHED_NXDOMAIN',
    description:
      'Laptop terhubung ke Wi-Fi kantor dengan sinyal penuh, ping ke 8.8.8.8 berhasil jalan, namun browser gagal membuka website perusahaan maupun Google.',
    tags: ['browsing_error'],
    scopeSymptom: 'connectivity',
    networkDetail: 'connected_no_internet'
  },
  hardware: {
    deviceName: 'PC Desktop Ruang Kerja',
    urgency: 'Kritis',
    title: 'Komputer berbunyi klik keras dari harddisk dan muncul Boot Device Not Found',
    description:
      'Sejak kemarin ruang Drive C hampir penuh dan terdengar bunyi klik berulang dari casing PC. Pagi ini saat dinyalakan muncul layar hitam bertuliskan Boot Device Not Found.',
    tags: ['storage_penuh', 'mati_daya'],
    scopeSymptom: 'physical_device',
    physicalSymptom: 'disk_click_full'
  },
  software: {
    deviceName: 'Laptop Rapat Online',
    urgency: 'Sedang',
    title: 'Suara audio dan kamera hilang setelah Windows Update tadi malam',
    description:
      'Kemarin laptop melakukan Windows Update otomatis. Hari ini saat rapat online, speaker tidak mengeluarkan suara sama sekali dan muncul tanda seru kuning di Device Manager.',
    tags: ['driver_update'],
    scopeSymptom: 'os_app',
    softwareContext: 'after_update'
  }
};

function applyPreset(key) {
  const p = PRESETS[key];
  if (!p) return;
  prefillReporterFields();
  document.getElementById('deviceName').value = p.deviceName;
  document.getElementById('urgency').value = p.urgency;
  document.getElementById('title').value = p.title;
  document.getElementById('description').value = p.description;

  document.querySelectorAll('#symptomTagsGroup input[type="checkbox"]').forEach((cb) => {
    cb.checked = p.tags.includes(cb.value);
  });

  document.getElementById('scopeSymptom').value = p.scopeSymptom || '';
  syncGuidedQuestions();
  document.getElementById('networkDetail').value = p.networkDetail || '';
  document.getElementById('physicalSymptom').value = p.physicalSymptom || '';
  document.getElementById('softwareContext').value = p.softwareContext || '';
  showToast(`Contoh kasus ${key.toUpperCase()} telah diisikan.`);
}

async function runStandaloneScan() {
  const btn = document.getElementById('btnRunStandaloneScan');
  const out = document.getElementById('standaloneScanResult');
  btn.disabled = true;
  btn.textContent = '⏳ Sedang Memeriksa...';
  out.innerHTML = '<div class="empty-state"><p>Memindai Network Adapter, DNS, Ping, CPU, RAM, Penyimpanan, dan Sistem Operasi...</p></div>';

  try {
    const res = await apiFetch('/api/system-scan');
    const scan = await res.json();

    const adaptersHtml =
      scan.network.activeAdapters.length > 0
        ? scan.network.activeAdapters.map((a) => `${escapeHtml(a.name)}: ${escapeHtml(a.address)}`).join('<br/>')
        : '<span style="color:var(--danger);font-weight:700;">Tidak ada adapter aktif</span>';

    const diskHtml =
      scan.hardware.disk && scan.hardware.disk.available
        ? `${scan.hardware.disk.freeGB} GB kosong dari ${scan.hardware.disk.totalGB} GB (${scan.hardware.disk.usedPercent}% terpakai)`
        : 'Tidak tersedia';

    out.innerHTML = `
      <div style="margin-bottom: 12px; font-size: 0.85rem; color: var(--text-muted);">
        Nama Komputer: <strong>${escapeHtml(scan.hostname)}</strong> • Waktu Cek: <strong>${formatDate(scan.scannedAt)}</strong>
      </div>
      <div class="probe-cards-grid">
        <div class="probe-card">
          <h3>🌐 Kesehatan Jaringan (Network)</h3>
          <div class="kv-row"><span>Adapter Aktif</span><strong>${adaptersHtml}</strong></div>
          <div class="kv-row">
            <span>Resolusi DNS</span>
            <strong style="color:${scan.network.dnsOk ? 'var(--success)' : 'var(--danger)'}">
              ${scan.network.dnsOk ? `Normal (${scan.network.dnsLatencyMs} ms)` : 'Gagal'}
            </strong>
          </div>
          <div class="kv-row">
            <span>Koneksi Internet (Ping)</span>
            <strong style="color:${scan.network.pingOk ? 'var(--success)' : 'var(--danger)'}">
              ${scan.network.pingOk ? `Stabil (${scan.network.pingMs ?? '<50'} ms)` : 'Terputus'}
            </strong>
          </div>
        </div>

        <div class="probe-card">
          <h3>🔧 Perangkat Keras (Hardware)</h3>
          <div class="kv-row"><span>Prosesor (CPU)</span><strong>${escapeHtml(scan.hardware.cpuModel)}</strong></div>
          <div class="kv-row"><span>Beban CPU</span><strong>${scan.hardware.cpuUsagePercent}%</strong></div>
          <div class="kv-row">
            <span>Pemakaian RAM</span>
            <strong style="color:${scan.hardware.memUsedPercent >= 88 ? 'var(--warning)' : 'var(--text)'}">
              ${scan.hardware.memUsedPercent}% (${scan.hardware.freeMemGB} GB bebas / ${scan.hardware.totalMemGB} GB)
            </strong>
          </div>
          <div class="kv-row"><span>Ruang Drive C:</span><strong>${escapeHtml(diskHtml)}</strong></div>
        </div>

        <div class="probe-card">
          <h3>💻 Sistem Operasi (Software)</h3>
          <div class="kv-row"><span>Sistem Operasi</span><strong>${escapeHtml(scan.os.type)} (${escapeHtml(scan.os.arch)})</strong></div>
          <div class="kv-row"><span>Versi Build</span><strong>${escapeHtml(scan.os.release)}</strong></div>
          <div class="kv-row">
            <span>Durasi Menyala</span>
            <strong style="color:${scan.os.uptimeHours >= 168 ? 'var(--warning)' : 'var(--success)'}">
              ${scan.os.uptimeHours} jam (${(scan.os.uptimeHours / 24).toFixed(1)} hari)
            </strong>
          </div>
        </div>
      </div>
    `;
  } catch (_) {
    out.innerHTML = '<div class="empty-state"><p style="color:var(--danger);">Gagal memindai perangkat.</p></div>';
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 Mulai Cek Perangkat';
  }
}

// ==================== INITIALIZATION ====================

document.addEventListener('DOMContentLoaded', () => {
  // Auth tab switching
  document.querySelectorAll('.auth-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.auth-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      const mode = tab.dataset.authTab;
      document.getElementById('loginForm').classList.toggle('hidden', mode !== 'login');
      document.getElementById('registerForm').classList.toggle('hidden', mode !== 'register');
    });
  });

  // 1-Click Demo Login buttons
  document.querySelectorAll('[data-demo-user]').forEach((btn) => {
    btn.addEventListener('click', () => {
      performLogin(btn.dataset.demoUser, btn.dataset.demoPass);
    });
  });

  // Manual Login Form
  document.getElementById('loginForm').addEventListener('submit', (e) => {
    e.preventDefault();
    performLogin(
      document.getElementById('loginUsername').value,
      document.getElementById('loginPassword').value
    );
  });

  // Register User Form
  document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = document.getElementById('registerError');
    errEl.classList.add('hidden');

    try {
      const res = await requestWithFallback('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: document.getElementById('regName').value,
          department: document.getElementById('regDept').value,
          username: document.getElementById('regUsername').value,
          password: document.getElementById('regPassword').value
        })
      });
      const data = await res.json();
      if (!res.ok) {
        errEl.textContent = data.error || 'Gagal mendaftarkan akun.';
        errEl.classList.remove('hidden');
        return;
      }

      state.token = data.token;
      state.user = data.user;
      localStorage.setItem(STORAGE_TOKEN_KEY, data.token);
      e.target.reset();
      switchView('dashboard');
      showAppShell();
      showToast(`Akun berhasil dibuat! Selamat datang, ${data.user.name}.`);
    } catch (_) {
      errEl.textContent = 'Gagal menghubungi server.';
      errEl.classList.remove('hidden');
    }
  });

  // Logout
  document.getElementById('btnLogout').addEventListener('click', () => handleLogout(true));

  // Notification Bell Dropdown
  document.getElementById('btnToggleNotif').addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('notifDropdown').classList.toggle('hidden');
  });

  document.addEventListener('click', (e) => {
    const wrapper = document.querySelector('.notif-wrapper');
    if (wrapper && !wrapper.contains(e.target)) {
      document.getElementById('notifDropdown').classList.add('hidden');
    }
  });

  document.getElementById('btnMarkAllRead').addEventListener('click', async () => {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    fetchNotifications(true);
  });

  // Navigation
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.getElementById('brandHome').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnNewTicketTop').addEventListener('click', () => switchView('create'));
  document.getElementById('btnCancelCreate').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnBackToList').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnPrintReport').addEventListener('click', () => window.print());
  document.getElementById('btnJumpToChat').addEventListener('click', () => {
    document.getElementById('escalationChatSection')?.scrollIntoView({ behavior: 'smooth' });
  });

  // Escalate Modal Submit
  document.getElementById('btnCancelEscalate').addEventListener('click', () => {
    document.getElementById('escalateModal').classList.add('hidden');
  });

  document.getElementById('escalateForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!state.activeTicket) return;
    const reason = document.getElementById('escalateReason').value.trim();
    try {
      const res = await apiFetch(`/api/tickets/${encodeURIComponent(state.activeTicket.id)}/escalate`, {
        method: 'POST',
        body: JSON.stringify({ reason })
      });
      document.getElementById('escalateModal').classList.add('hidden');
      if (res.ok) {
        const updated = await res.json();
        state.activeTicket = updated;
        renderTicketDetail(updated);
        fetchTickets(true);
        showToast('🚨 Tiket berhasil dieskalasi! Notifikasi telah dikirim ke Teknisi IT.');
        document.getElementById('escalationChatSection')?.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (_) {
      showToast('Gagal mengeskalasi tiket.');
    }
  });

  // Re-trace button
  document.getElementById('btnRetraceLive').addEventListener('click', async () => {
    if (!state.activeTicket) return;
    const stopAnim = playTracingAnimation(true);
    try {
      const [res] = await Promise.all([
        apiFetch(`/api/tickets/${encodeURIComponent(state.activeTicket.id)}/retrace`, {
          method: 'POST',
          body: JSON.stringify({ includeLiveScan: true })
        }),
        new Promise((r) => setTimeout(r, 1400))
      ]);
      stopAnim();
      if (res.ok) {
        const updated = await res.json();
        state.activeTicket = updated;
        renderTicketDetail(updated);
        fetchTickets(true);
        showToast('Penelusuran ulang selesai!');
      }
    } catch (_) {
      stopAnim();
      showToast('Gagal melakukan penelusuran ulang.');
    }
  });

  // Filters
  document.getElementById('searchInput').addEventListener('input', renderFilteredTicketList);
  document.getElementById('filterCategory').addEventListener('change', renderFilteredTicketList);
  document.getElementById('filterStatus').addEventListener('change', () => {
    renderQuickPills();
    renderFilteredTicketList();
  });

  // Guided questions & Presets
  document.getElementById('scopeSymptom').addEventListener('change', syncGuidedQuestions);
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  });

  // Ticket Form Submit
  document.getElementById('ticketForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const includeLiveScan = document.getElementById('includeLiveScan').checked;
    const symptomTags = Array.from(
      document.querySelectorAll('#symptomTagsGroup input[type="checkbox"]:checked')
    ).map((cb) => cb.value);

    const payload = {
      reporterName: document.getElementById('reporterName').value,
      department: document.getElementById('department').value,
      deviceName: document.getElementById('deviceName').value,
      urgency: document.getElementById('urgency').value,
      title: document.getElementById('title').value,
      description: document.getElementById('description').value,
      symptomTags,
      guidedAnswers: {
        scopeSymptom: document.getElementById('scopeSymptom').value,
        networkDetail: document.getElementById('networkDetail').value,
        physicalSymptom: document.getElementById('physicalSymptom').value,
        softwareContext: document.getElementById('softwareContext').value
      },
      includeLiveScan
    };

    const stopAnim = playTracingAnimation(includeLiveScan);

    try {
      const [res] = await Promise.all([
        apiFetch('/api/tickets', {
          method: 'POST',
          body: JSON.stringify(payload)
        }),
        new Promise((r) => setTimeout(r, 1350))
      ]);
      stopAnim();

      if (!res.ok) {
        const errData = await res.json();
        showToast(errData.error || 'Gagal membuat tiket.');
        return;
      }

      const created = await res.json();
      e.target.reset();
      document.getElementById('includeLiveScan').checked = true;
      syncGuidedQuestions();
      prefillReporterFields();

      await fetchTickets(true);
      state.activeTicket = created;
      renderTicketDetail(created);
      switchView('detail');
      showToast(`Tiket ${created.id} dibuat! Berikut temuan & petunjuk solusinya.`);
    } catch (_) {
      stopAnim();
      showToast('Terjadi kesalahan saat memproses tiket.');
    }
  });

  // Standalone Scanner
  document.getElementById('btnRunStandaloneScan').addEventListener('click', runStandaloneScan);

  // Restore session on page load
  restoreSession();
});
