const fs = require('fs');
const path = require('path');
const { traceProblem } = require('./diagnosticEngine');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tickets.json');

function createSeedTickets() {
  const now = Date.now();

  const samples = [
    {
      id: 'TKT-1001',
      reporterName: 'Budi Santoso',
      department: 'Divisi Keuangan',
      deviceName: 'PC-FIN-04 (Windows 11)',
      urgency: 'Tinggi',
      title: 'Wi-Fi terhubung tapi tidak bisa buka website kantor & Google',
      description:
        'Sejak pagi ikon Wi-Fi normal connected, ping ke 8.8.8.8 jalan, tapi saat buka Chrome muncul pesan DNS_PROBE_FINISHED_NXDOMAIN dan situs tidak dapat dijangkau.',
      symptomTags: ['browsing_error'],
      guidedAnswers: {
        scopeSymptom: 'connectivity',
        networkDetail: 'connected_no_internet'
      },
      status: 'in_progress',
      createdAt: new Date(now - 3600 * 1000 * 5).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 4).toISOString(),
      resolutionNote: ''
    },
    {
      id: 'TKT-1002',
      reporterName: 'Siti Rahmawati',
      department: 'Desain & Multimedia',
      deviceName: 'Laptop Kerja LPT-DSN-02',
      urgency: 'Kritis',
      title: 'Laptop cepat panas berlebih, kipas berisik lalu mati mendadak',
      description:
        'Saat sedang membuka dokumen kerja, bodi bawah laptop terasa sangat panas (overheat), suara fan berisik kencang, lalu sempat muncul layar biru MEMORY_MANAGEMENT.',
      symptomTags: ['panas_bising'],
      guidedAnswers: {
        scopeSymptom: 'physical_device',
        physicalSymptom: 'heat_noise'
      },
      status: 'diagnosed',
      createdAt: new Date(now - 3600 * 1000 * 3).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 3).toISOString(),
      resolutionNote: ''
    },
    {
      id: 'TKT-1003',
      reporterName: 'Andi Pratama',
      department: 'Operasional & HR',
      deviceName: 'PC-HRD-01',
      urgency: 'Sedang',
      title: 'Aplikasi Microsoft Excel sering Not Responding dan keluar sendiri',
      description:
        'Setiap membuka file laporan bulanan, aplikasi Excel tiba-tiba freeze muncul tulisan Not Responding lalu force close keluar sendiri.',
      symptomTags: ['aplikasi_crash'],
      guidedAnswers: {
        scopeSymptom: 'os_app',
        softwareContext: 'specific_app_error'
      },
      status: 'resolved',
      createdAt: new Date(now - 3600 * 1000 * 22).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 18).toISOString(),
      resolutionNote: 'Masalah selesai setelah menjalankan Quick Repair Office dan membersihkan folder %TEMP% sesuai panduan.'
    }
  ];

  return samples.map((sample) => {
    const diagnosis = traceProblem(sample, null);
    if (sample.id === 'TKT-1001' && diagnosis.guidanceSteps[0]) {
      diagnosis.guidanceSteps[0].completed = true;
    }
    if (sample.id === 'TKT-1003') {
      diagnosis.guidanceSteps = diagnosis.guidanceSteps.map((s) => ({ ...s, completed: true }));
    }
    return {
      ...sample,
      diagnosis
    };
  });
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const seeded = {
      lastCounter: 1003,
      tickets: createSeedTickets()
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(seeded, null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw);
  } catch (_) {
    const fallback = { lastCounter: 1003, tickets: createSeedTickets() };
    fs.writeFileSync(DATA_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function getAllTickets() {
  const store = readStore();
  return store.tickets.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

function getTicketById(id) {
  const store = readStore();
  return store.tickets.find((t) => t.id === id) || null;
}

function createTicket(payload, diagnosis) {
  const store = readStore();
  store.lastCounter = (store.lastCounter || 1000) + 1;
  const nowIso = new Date().toISOString();

  const newTicket = {
    id: `TKT-${store.lastCounter}`,
    reporterName: (payload.reporterName || 'Pengguna').trim(),
    department: (payload.department || 'Umum').trim(),
    deviceName: (payload.deviceName || 'Perangkat Lokal').trim(),
    urgency: payload.urgency || 'Sedang',
    title: (payload.title || '').trim(),
    description: (payload.description || '').trim(),
    symptomTags: Array.isArray(payload.symptomTags) ? payload.symptomTags : [],
    guidedAnswers: payload.guidedAnswers || {},
    status: 'diagnosed',
    createdAt: nowIso,
    updatedAt: nowIso,
    resolutionNote: '',
    diagnosis
  };

  store.tickets.unshift(newTicket);
  writeStore(store);
  return newTicket;
}

function updateTicket(id, updaterFn) {
  const store = readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const updated = updaterFn(store.tickets[idx]);
  updated.updatedAt = new Date().toISOString();
  store.tickets[idx] = updated;
  writeStore(store);
  return updated;
}

function deleteTicket(id) {
  const store = readStore();
  const initialLen = store.tickets.length;
  store.tickets = store.tickets.filter((t) => t.id !== id);
  if (store.tickets.length === initialLen) return false;
  writeStore(store);
  return true;
}

module.exports = {
  getAllTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket
};
