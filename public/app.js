const state = {
  tickets: [],
  stats: null,
  activeTicket: null,
  currentView: 'dashboard'
};

const STATUS_LABELS = {
  diagnosed: 'Terdiagnosis',
  in_progress: 'Sedang Diperbaiki',
  resolved: 'Selesai (Teratasi)',
  escalated: 'Dieskalasi ke IT'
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
  const d = new Date(iso);
  return d.toLocaleString('id-ID', {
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
  toastTimer = setTimeout(() => el.classList.add('hidden'), 3000);
}

function switchView(viewName) {
  state.currentView = viewName;
  document.querySelectorAll('.view-section').forEach((sec) => sec.classList.remove('active'));
  const target = document.getElementById(`view-${viewName}`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === viewName);
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function fetchTickets() {
  try {
    const res = await fetch('/api/tickets');
    const data = await res.json();
    state.tickets = data.tickets || [];
    state.stats = data.stats || null;
    renderDashboard();
  } catch (err) {
    showToast('Gagal memuat daftar tiket.');
  }
}

function renderDashboard() {
  const stats = state.stats || {
    total: 0,
    openOrActive: 0,
    resolved: 0,
    escalated: 0,
    byCategory: { network: 0, hardware: 0, software: 0 }
  };

  document.getElementById('statsGrid').innerHTML = `
    <div class="stat-card">
      <div class="stat-label"><span>Total Tiket Masuk</span><span>📋</span></div>
      <div class="stat-value">${stats.total}</div>
      <div class="stat-sub">${stats.openOrActive} aktif • ${stats.resolved} selesai</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Masalah Network</span><span>🌐</span></div>
      <div class="stat-value" style="color: var(--net-color)">${stats.byCategory.network}</div>
      <div class="stat-sub">DNS, Wi-Fi/LAN, Gateway, Sharing</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Masalah Hardware</span><span>🔧</span></div>
      <div class="stat-value" style="color: var(--hw-color)">${stats.byCategory.hardware}</div>
      <div class="stat-sub">Daya, Suhu/RAM, Disk, Periferal</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Masalah Software</span><span>💻</span></div>
      <div class="stat-value" style="color: var(--sw-color)">${stats.byCategory.software}</div>
      <div class="stat-sub">OS/BSOD, Aplikasi, Driver, Malware</div>
    </div>
    <div class="stat-card">
      <div class="stat-label"><span>Tingkat Penyelesaian</span><span>✅</span></div>
      <div class="stat-value" style="color: var(--success)">${stats.resolved}</div>
      <div class="stat-sub">${stats.escalated} tiket dieskalasi ke Teknisi IT</div>
    </div>
  `;

  renderFilteredTicketList();
}

function renderFilteredTicketList() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const catFilter = document.getElementById('filterCategory').value;
  const statusFilter = document.getElementById('filterStatus').value;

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
        <p>Belum ada tiket yang cocok dengan filter pencarian.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered
    .map((t) => {
      const diag = t.diagnosis || {};
      const catMeta = CATEGORY_META[diag.category] || CATEGORY_META.software;
      const steps = diag.guidanceSteps || [];
      const doneCount = steps.filter((s) => s.completed).length;

      return `
        <div class="ticket-item" data-ticket-id="${escapeHtml(t.id)}">
          <div class="ticket-main">
            <div class="ticket-meta-top">
              <span class="ticket-id">${escapeHtml(t.id)}</span>
              <span class="badge ${catMeta.badgeClass}">${catMeta.icon} ${escapeHtml(catMeta.short)}</span>
              <span class="urgency-tag urgency-${escapeHtml(t.urgency)}">Urgensi: ${escapeHtml(t.urgency)}</span>
            </div>
            <div class="ticket-title">${escapeHtml(t.title)}</div>
            <div class="ticket-subinfo">
              👤 ${escapeHtml(t.reporterName)} (${escapeHtml(t.department)}) • 🖥️ ${escapeHtml(t.deviceName)} • 🕒 ${formatDate(t.createdAt)}
            </div>
          </div>
          <div class="ticket-right">
            <span class="badge status-${escapeHtml(t.status)}">${escapeHtml(STATUS_LABELS[t.status] || t.status)}</span>
            <span class="ticket-subinfo">Panduan: ${doneCount}/${steps.length} langkah • Keyakinan ${diag.confidence || 0}%</span>
          </div>
        </div>
      `;
    })
    .join('');

  listEl.querySelectorAll('.ticket-item').forEach((item) => {
    item.addEventListener('click', () => openTicketDetail(item.dataset.ticketId));
  });
}

async function openTicketDetail(ticketId) {
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}`);
    if (!res.ok) throw new Error('Not found');
    const ticket = await res.json();
    state.activeTicket = ticket;
    renderTicketDetail(ticket);
    switchView('detail');
  } catch (err) {
    showToast('Gagal memuat detail tiket.');
  }
}

function renderTicketDetail(ticket) {
  const diag = ticket.diagnosis || {};
  const catMeta = CATEGORY_META[diag.category] || CATEGORY_META.software;
  const breakdown = diag.categoryBreakdown || { network: 33, hardware: 33, software: 34 };
  const steps = diag.guidanceSteps || [];
  const completedSteps = steps.filter((s) => s.completed).length;
  const progressPct = steps.length > 0 ? Math.round((completedSteps / steps.length) * 100) : 0;

  const container = document.getElementById('ticketDetailContainer');
  container.innerHTML = `
    <!-- HEADER INFORMASI TIKET -->
    <div class="card">
      <div class="card-header-flex" style="margin-bottom: 10px;">
        <div>
          <div class="ticket-meta-top">
            <span class="ticket-id">${escapeHtml(ticket.id)}</span>
            <span class="badge status-${escapeHtml(ticket.status)}">${escapeHtml(STATUS_LABELS[ticket.status] || ticket.status)}</span>
            <span class="urgency-tag urgency-${escapeHtml(ticket.urgency)}">Urgensi: ${escapeHtml(ticket.urgency)}</span>
            ${diag.telemetryIncluded ? '<span class="badge" style="background:#dcfce7;color:#166534;">🩺 Termasuk Telemetri Perangkat</span>' : ''}
          </div>
          <h2 class="section-title" style="font-size: 1.3rem; margin-top: 6px;">${escapeHtml(ticket.title)}</h2>
        </div>
        <div style="text-align: right; font-size: 0.82rem; color: var(--text-muted);">
          <div>Dilaporkan: <strong>${formatDate(ticket.createdAt)}</strong></div>
          <div>Pelapor: <strong>${escapeHtml(ticket.reporterName)}</strong> (${escapeHtml(ticket.department)})</div>
          <div>Perangkat: <strong>${escapeHtml(ticket.deviceName)}</strong></div>
        </div>
      </div>
      <div style="background: var(--surface-alt); border: 1px solid var(--border); padding: 12px 14px; border-radius: 8px; font-size: 0.9rem;">
        <strong>Keluhan Pelapor:</strong> ${escapeHtml(ticket.description)}
      </div>
      ${
        ticket.resolutionNote
          ? `<div style="margin-top: 10px; background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px 14px; border-radius: 8px; font-size: 0.87rem; color: #166534;">
              <strong>Catatan Penyelesaian / Eskalasi:</strong> ${escapeHtml(ticket.resolutionNote)}
            </div>`
          : ''
      }
    </div>

    <!-- HASIL TRACE UTAMA (LOKASI MASALAH) -->
    <div class="diagnosis-hero cat-${escapeHtml(diag.category)}">
      <div class="hero-grid">
        <div>
          <div class="domain-pill-lg ${catMeta.badgeClass}">
            <span>${catMeta.icon}</span>
            <span>Terdeteksi pada Bagian: ${escapeHtml(diag.categoryLabel)}</span>
          </div>
          <div class="diag-title">${escapeHtml(diag.diagnosisTitle)}</div>
          <div class="diag-subcomp">Sub-Bagian Spesifik: ${escapeHtml(diag.subComponent)} • Tingkat Dampak: ${escapeHtml(diag.severity)}</div>
          <div class="diag-summary-box">
            <strong>Kesimpulan Akar Masalah:</strong><br/>
            ${escapeHtml(diag.rootCauseSummary)}
          </div>
        </div>

        <div class="prob-card">
          <div class="prob-header">
            <span>Distribusi Hasil Trace</span>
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

    <!-- ALUR PENELUSURAN (TRACE PIPELINE) & LAPORAN TEMUAN -->
    <div class="resolution-grid" style="margin-bottom: 20px;">
      <div class="card" style="margin-bottom: 0;">
        <h3 class="section-title" style="font-size: 1.05rem;">🔎 Riwayat Alur Penelusuran (Trace Log)</h3>
        <p class="section-desc">Tahapan pemeriksaan otomatis dari gejala menuju isolasi komponen.</p>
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
        <h3 class="section-title" style="font-size: 1.05rem;">📊 Laporan Temuan Diagnostik</h3>
        <p class="section-desc">Rincian indikator gejala dan pemeriksaan kondisi perangkat.</p>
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
      </div>
    </div>

    <!-- PETUNJUK PENYELESAIAN MASALAH (STEP-BY-STEP GUIDANCE) -->
    <div class="card">
      <h3 class="section-title">🛠️ Petunjuk Mengatasi Masalah (Step-by-Step Guidance)</h3>
      <p class="section-desc">Ikuti langkah perbaikan dari tingkat dasar hingga lanjutan berikut. Centang setiap langkah yang sudah Anda coba.</p>

      <div class="guidance-progress-wrap">
        <div class="guidance-progress-top">
          <span>Progres Tindakan Perbaikan</span>
          <span>${completedSteps} dari ${steps.length} langkah selesai (${progressPct}%)</span>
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
                <strong>Indikator Berhasil:</strong> ${escapeHtml(step.expectedOutcome)}
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <!-- PENUTUPAN TIKET, ESKALASI & PENCEGAHAN -->
    <div class="card no-print">
      <div class="resolution-grid">
        <div>
          <h3 class="section-title" style="font-size: 1.05rem; margin-bottom: 8px;">⚡ Konfirmasi Hasil Perbaikan Tiket</h3>
          <p class="section-desc" style="margin-bottom: 12px;">Apakah panduan di atas berhasil mengatasi kendala Anda, atau perlu diteruskan ke Teknisi IT?</p>
          <div class="form-group">
            <label for="resolutionNoteInput">Catatan Penyelesaian / Temuan Tambahan (Opsional)</label>
            <input type="text" id="resolutionNoteInput" value="${escapeHtml(ticket.resolutionNote || '')}" placeholder="Contoh: Berhasil normal kembali setelah flush DNS dan ganti ke 8.8.8.8" />
          </div>
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button type="button" class="btn btn-success" id="btnMarkResolved">✅ Masalah Teratasi (Tutup Tiket)</button>
            <button type="button" class="btn btn-danger-soft" id="btnMarkEscalated">🚨 Eskalasi ke Teknisi IT</button>
          </div>
        </div>

        <div>
          <div class="escalation-alert">
            <strong>⚠️ Kapan Harus Eskalasi ke Teknisi IT?</strong><br/>
            ${escapeHtml(diag.escalationCriteria)}
          </div>
          <div>
            <strong style="font-size: 0.88rem; display: block; margin-bottom: 6px;">💡 Tips Pencegahan ke Depan:</strong>
            <ul class="tips-list">
              ${(diag.preventionTips || []).map((tip) => `<li>${escapeHtml(tip)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>
    </div>
  `;

  // Bind step checkboxes
  container.querySelectorAll('.step-checkbox').forEach((cb) => {
    cb.addEventListener('change', async (e) => {
      const stepNumber = Number(e.target.dataset.step);
      const completed = e.target.checked;
      await toggleGuidanceStep(ticket.id, stepNumber, completed);
    });
  });

  // Bind command copy buttons
  container.querySelectorAll('.cmd-copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigator.clipboard.writeText(btn.dataset.cmd);
      showToast('Perintah berhasil disalin ke clipboard!');
    });
  });

  // Bind resolution & escalation buttons
  document.getElementById('btnMarkResolved').addEventListener('click', () => {
    const note = document.getElementById('resolutionNoteInput').value;
    updateTicketStatus(ticket.id, 'resolved', note || 'Masalah berhasil diatasi mengikuti panduan aplikasi.');
  });

  document.getElementById('btnMarkEscalated').addEventListener('click', () => {
    const note = document.getElementById('resolutionNoteInput').value;
    updateTicketStatus(ticket.id, 'escalated', note || 'Membutuhkan penanganan fisik/lanjutan oleh Teknisi IT.');
  });
}

async function toggleGuidanceStep(ticketId, stepNumber, completed) {
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/steps/${stepNumber}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ completed })
    });
    if (res.ok) {
      const updated = await res.json();
      state.activeTicket = updated;
      renderTicketDetail(updated);
      fetchTickets();
    }
  } catch (_) {
    showToast('Gagal menyimpan progres langkah.');
  }
}

async function updateTicketStatus(ticketId, status, resolutionNote) {
  try {
    const res = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, resolutionNote })
    });
    if (res.ok) {
      const updated = await res.json();
      state.activeTicket = updated;
      renderTicketDetail(updated);
      fetchTickets();
      showToast(
        status === 'resolved'
          ? 'Tiket ditandai Selesai (Teratasi)!'
          : 'Tiket berhasil dieskalasi ke Teknisi IT.'
      );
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
    { pct: '35%', text: 'Memeriksa lapisan Jaringan (Network Adapter, DNS & Gateway)...', pill: pillNet },
    { pct: '65%', text: 'Memeriksa indikator Perangkat Keras (CPU, RAM, Penyimpanan & Daya)...', pill: pillHw },
    { pct: '88%', text: 'Menganalisis lapisan Perangkat Lunak (OS, Driver & Aplikasi)...', pill: pillSw },
    { pct: '100%', text: 'Menyusun laporan temuan & petunjuk perbaikan...', pill: null }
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
  }, includeLiveScan ? 450 : 320);

  return () => {
    clearInterval(interval);
    modal.classList.add('hidden');
  };
}

// Form Conditional Guided Questions
function syncGuidedQuestions() {
  const val = document.getElementById('scopeSymptom').value;
  document.getElementById('qNetworkDetail').classList.toggle('hidden', val !== 'connectivity');
  document.getElementById('qPhysicalDetail').classList.toggle('hidden', val !== 'physical_device');
  document.getElementById('qSoftwareDetail').classList.toggle('hidden', val !== 'os_app');
}

// Preset Quick Fill Scenarios
const PRESETS = {
  network: {
    reporterName: 'Dimas Saputra',
    department: 'Marketing & Sales',
    deviceName: 'Laptop LPT-MKT-08',
    urgency: 'Tinggi',
    title: 'Wi-Fi status Connected tetapi muncul pesan DNS_PROBE_FINISHED_NXDOMAIN',
    description:
      'Laptop terhubung ke Wi-Fi kantor dengan sinyal penuh, ping ke 8.8.8.8 berhasil jalan, namun semua browser gagal membuka website perusahaan maupun Google.',
    tags: ['browsing_error'],
    scopeSymptom: 'connectivity',
    networkDetail: 'connected_no_internet'
  },
  hardware: {
    reporterName: 'Hendro Kusuma',
    department: 'Teknik & Produksi',
    deviceName: 'PC-ENG-02',
    urgency: 'Kritis',
    title: 'Komputer berbunyi klik keras dari harddisk dan muncul Boot Device Not Found',
    description:
      'Sejak kemarin ruang Drive C hampir penuh dan terdengar bunyi klik berulang dari casing PC. Pagi ini saat dinyalakan muncul layar hitam bertuliskan Boot Device Not Found.',
    tags: ['storage_penuh', 'mati_daya'],
    scopeSymptom: 'physical_device',
    physicalSymptom: 'disk_click_full'
  },
  software: {
    reporterName: 'Nadia Putri',
    department: 'Administrasi Umum',
    deviceName: 'Laptop LPT-ADM-05',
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
  document.getElementById('reporterName').value = p.reporterName;
  document.getElementById('department').value = p.department;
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
  showToast(`Contoh kasus ${key.toUpperCase()} telah diisikan ke formulir.`);
}

// Standalone Live System Scanner
async function runStandaloneScan() {
  const btn = document.getElementById('btnRunStandaloneScan');
  const out = document.getElementById('standaloneScanResult');
  btn.disabled = true;
  btn.textContent = '⏳ Memindai Perangkat...';
  out.innerHTML = '<div class="empty-state"><p>Sedang memeriksa Network Adapter, DNS, Ping, CPU, RAM, Disk C:, dan Sistem Operasi...</p></div>';

  try {
    const res = await fetch('/api/system-scan');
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
        Hostname Perangkat: <strong>${escapeHtml(scan.hostname)}</strong> • Waktu Pindai: <strong>${formatDate(scan.scannedAt)}</strong>
      </div>
      <div class="probe-cards-grid">
        <div class="probe-card">
          <h3>🌐 Lapisan Jaringan (Network)</h3>
          <div class="kv-row"><span>Adapter IPv4 Aktif</span><strong>${adaptersHtml}</strong></div>
          <div class="kv-row">
            <span>Resolusi DNS (google.com)</span>
            <strong style="color:${scan.network.dnsOk ? 'var(--success)' : 'var(--danger)'}">
              ${scan.network.dnsOk ? `Berhasil (${scan.network.dnsLatencyMs} ms)` : 'Gagal'}
            </strong>
          </div>
          <div class="kv-row">
            <span>Tes Ping Internet (8.8.8.8)</span>
            <strong style="color:${scan.network.pingOk ? 'var(--success)' : 'var(--danger)'}">
              ${scan.network.pingOk ? `Normal (${scan.network.pingMs ?? '<50'} ms)` : 'Request Timed Out'}
            </strong>
          </div>
        </div>

        <div class="probe-card">
          <h3>🔧 Perangkat Keras (Hardware)</h3>
          <div class="kv-row"><span>Prosesor (CPU)</span><strong>${escapeHtml(scan.hardware.cpuModel)} (${scan.hardware.cpuCores} Core)</strong></div>
          <div class="kv-row"><span>Beban CPU Saat Ini</span><strong>${scan.hardware.cpuUsagePercent}%</strong></div>
          <div class="kv-row">
            <span>Memori RAM</span>
            <strong style="color:${scan.hardware.memUsedPercent >= 88 ? 'var(--warning)' : 'var(--text)'}">
              ${scan.hardware.memUsedPercent}% (${scan.hardware.freeMemGB} GB bebas / ${scan.hardware.totalMemGB} GB)
            </strong>
          </div>
          <div class="kv-row"><span>Penyimpanan Drive C:</span><strong>${escapeHtml(diskHtml)}</strong></div>
        </div>

        <div class="probe-card">
          <h3>💻 Sistem Operasi (Software)</h3>
          <div class="kv-row"><span>Platform OS</span><strong>${escapeHtml(scan.os.type)} (${escapeHtml(scan.os.arch)})</strong></div>
          <div class="kv-row"><span>Versi Kernel / Build</span><strong>${escapeHtml(scan.os.release)}</strong></div>
          <div class="kv-row">
            <span>Durasi Menyala (Uptime)</span>
            <strong style="color:${scan.os.uptimeHours >= 168 ? 'var(--warning)' : 'var(--success)'}">
              ${scan.os.uptimeHours} jam (${(scan.os.uptimeHours / 24).toFixed(1)} hari)
            </strong>
          </div>
        </div>
      </div>
    `;
  } catch (_) {
    out.innerHTML = '<div class="empty-state"><p style="color:var(--danger);">Gagal menjalankan pemindaian perangkat.</p></div>';
  } finally {
    btn.disabled = false;
    btn.textContent = '🔍 Jalankan Pemindaian Sekarang';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Navigation
  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });
  document.getElementById('brandHome').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnNewTicketTop').addEventListener('click', () => switchView('create'));
  document.getElementById('btnCancelCreate').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnBackToList').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('btnPrintReport').addEventListener('click', () => window.print());

  // Re-trace button on detail view
  document.getElementById('btnRetraceLive').addEventListener('click', async () => {
    if (!state.activeTicket) return;
    const stopAnim = playTracingAnimation(true);
    try {
      const [res] = await Promise.all([
        fetch(`/api/tickets/${encodeURIComponent(state.activeTicket.id)}/retrace`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ includeLiveScan: true })
        }),
        new Promise((r) => setTimeout(r, 1500))
      ]);
      stopAnim();
      if (res.ok) {
        const updated = await res.json();
        state.activeTicket = updated;
        renderTicketDetail(updated);
        fetchTickets();
        showToast('Penelusuran ulang & pemindaian telemetri perangkat selesai!');
      }
    } catch (_) {
      stopAnim();
      showToast('Gagal melakukan penelusuran ulang.');
    }
  });

  // Filters
  document.getElementById('searchInput').addEventListener('input', renderFilteredTicketList);
  document.getElementById('filterCategory').addEventListener('change', renderFilteredTicketList);
  document.getElementById('filterStatus').addEventListener('change', renderFilteredTicketList);

  // Guided questions & Presets
  document.getElementById('scopeSymptom').addEventListener('change', syncGuidedQuestions);
  document.querySelectorAll('[data-preset]').forEach((btn) => {
    btn.addEventListener('click', () => applyPreset(btn.dataset.preset));
  });

  // Ticket creation & tracing submit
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
        fetch('/api/tickets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }),
        new Promise((r) => setTimeout(r, 1450))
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

      await fetchTickets();
      state.activeTicket = created;
      renderTicketDetail(created);
      switchView('detail');
      showToast(`Tiket ${created.id} berhasil dibuat & masalah teridentifikasi!`);
    } catch (err) {
      stopAnim();
      showToast('Terjadi kesalahan jaringan saat memproses tiket.');
    }
  });

  // Standalone scanner
  document.getElementById('btnRunStandaloneScan').addEventListener('click', runStandaloneScan);

  // Initial load
  fetchTickets();
});
