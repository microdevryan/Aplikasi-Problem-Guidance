const fs = require('fs');
const path = require('path');
const { traceProblem } = require('./diagnosticEngine');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'tickets.json');
const SCHEMA_VERSION = 2;

function createSeedStore() {
  const now = Date.now();

  const rawSamples = [
    {
      id: 'TKT-1001',
      ownerUsername: 'budi',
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
      escalatedAt: null,
      assignedAdmin: null,
      resolutionNote: '',
      messages: []
    },
    {
      id: 'TKT-1002',
      ownerUsername: 'siti',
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
      status: 'escalated',
      createdAt: new Date(now - 3600 * 1000 * 3).toISOString(),
      updatedAt: new Date(now - 3600 * 1000 * 1.5).toISOString(),
      escalatedAt: new Date(now - 3600 * 1000 * 1.5).toISOString(),
      assignedAdmin: null,
      resolutionNote: 'Sudah dibersihkan area ventilasi luar tetapi laptop masih panas tinggi dan muncul layar biru lagi. Mohon bantuan pengecekan fisik oleh tim IT.',
      messages: [
        {
          id: 'MSG-1001',
          senderUsername: 'siti',
          senderName: 'Siti Rahmawati',
          senderRole: 'user',
          type: 'escalation',
          message:
            'Sudah dibersihkan area ventilasi luar tetapi laptop masih panas tinggi dan muncul layar biru lagi. Mohon bantuan pengecekan fisik oleh tim IT.',
          createdAt: new Date(now - 3600 * 1000 * 1.5).toISOString()
        }
      ]
    },
    {
      id: 'TKT-1003',
      ownerUsername: 'andi',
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
      escalatedAt: null,
      assignedAdmin: 'Rizky Pratama (IT Support)',
      resolutionNote: 'Masalah selesai setelah menjalankan Quick Repair Office dan membersihkan folder %TEMP% sesuai panduan.',
      messages: [
        {
          id: 'MSG-1002',
          senderUsername: 'admin',
          senderName: 'Rizky Pratama (IT Support)',
          senderRole: 'it_admin',
          type: 'reply',
          message: 'Halo Pak Andi, silakan jalankan langkah 2 (Quick Repair Office) dan langkah 3 (%TEMP%). Kabari jika masih terkendala ya.',
          createdAt: new Date(now - 3600 * 1000 * 19).toISOString()
        },
        {
          id: 'MSG-1003',
          senderUsername: 'andi',
          senderName: 'Andi Pratama',
          senderRole: 'user',
          type: 'reply',
          message: 'Terima kasih tim IT, setelah Quick Repair sekarang Excel sudah lancar kembali!',
          createdAt: new Date(now - 3600 * 1000 * 18).toISOString()
        }
      ]
    }
  ];

  const tickets = rawSamples.map((sample) => {
    const diagnosis = traceProblem(sample, null);
    if (sample.id === 'TKT-1001' && diagnosis.guidanceSteps[0]) {
      diagnosis.guidanceSteps[0].completed = true;
    }
    if (sample.id === 'TKT-1002' && diagnosis.guidanceSteps[0]) {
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

  const notifications = [
    {
      id: 'NTF-1001',
      targetRole: 'it_admin',
      targetUsername: null,
      ticketId: 'TKT-1002',
      type: 'escalation',
      title: '🚨 Eskalasi Tiket Kritis: TKT-1002',
      body: 'Siti Rahmawati (Desain & Multimedia) mengeskalasi masalah Hardware: "Laptop cepat panas berlebih, kipas berisik lalu mati mendadak".',
      readBy: [],
      createdAt: new Date(now - 3600 * 1000 * 1.5).toISOString()
    }
  ];

  return {
    schemaVersion: SCHEMA_VERSION,
    lastCounter: 1003,
    lastMsgCounter: 1003,
    lastNotifCounter: 1001,
    tickets,
    notifications
  };
}

function ensureStore() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(createSeedStore(), null, 2), 'utf8');
    return;
  }

  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    if (parsed.schemaVersion !== SCHEMA_VERSION) {
      fs.writeFileSync(DATA_FILE, JSON.stringify(createSeedStore(), null, 2), 'utf8');
    }
  } catch (_) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(createSeedStore(), null, 2), 'utf8');
  }
}

function readStore() {
  ensureStore();
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeStore(data) {
  ensureStore();
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

function canUserAccessTicket(user, ticket) {
  if (!user || !ticket) return false;
  if (user.role === 'it_admin') return true;
  return ticket.ownerUsername === user.username;
}

function getTicketsForUser(user) {
  const store = readStore();
  const visible =
    user.role === 'it_admin'
      ? store.tickets
      : store.tickets.filter((t) => t.ownerUsername === user.username);

  return visible.sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
}

function getTicketById(id) {
  const store = readStore();
  return store.tickets.find((t) => t.id === id) || null;
}

function createNotificationInStore(store, { targetRole = null, targetUsername = null, ticketId, type, title, body }) {
  store.lastNotifCounter = (store.lastNotifCounter || 1000) + 1;
  const notif = {
    id: `NTF-${store.lastNotifCounter}`,
    targetRole,
    targetUsername,
    ticketId,
    type,
    title,
    body,
    readBy: [],
    createdAt: new Date().toISOString()
  };
  store.notifications = store.notifications || [];
  store.notifications.unshift(notif);
  return notif;
}

function appendMessageInTicket(store, ticket, { senderUsername, senderName, senderRole, type, message }) {
  store.lastMsgCounter = (store.lastMsgCounter || 1000) + 1;
  const msg = {
    id: `MSG-${store.lastMsgCounter}`,
    senderUsername,
    senderName,
    senderRole,
    type,
    message: String(message || '').trim(),
    createdAt: new Date().toISOString()
  };
  ticket.messages = Array.isArray(ticket.messages) ? ticket.messages : [];
  ticket.messages.push(msg);
  return msg;
}

function createTicket(user, payload, diagnosis) {
  const store = readStore();
  store.lastCounter = (store.lastCounter || 1000) + 1;
  const nowIso = new Date().toISOString();

  const newTicket = {
    id: `TKT-${store.lastCounter}`,
    ownerUsername: user.username,
    reporterName: (payload.reporterName || user.name || 'Pengguna').trim(),
    department: (payload.department || user.department || 'Umum').trim(),
    deviceName: (payload.deviceName || 'Perangkat Lokal').trim(),
    urgency: payload.urgency || 'Sedang',
    title: (payload.title || '').trim(),
    description: (payload.description || '').trim(),
    symptomTags: Array.isArray(payload.symptomTags) ? payload.symptomTags : [],
    guidedAnswers: payload.guidedAnswers || {},
    status: 'diagnosed',
    createdAt: nowIso,
    updatedAt: nowIso,
    escalatedAt: null,
    assignedAdmin: null,
    resolutionNote: '',
    messages: [],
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

  const updated = updaterFn(store.tickets[idx], store);
  updated.updatedAt = new Date().toISOString();
  store.tickets[idx] = updated;
  writeStore(store);
  return updated;
}

function addReplyToTicket(id, senderUser, { message, newStatus }) {
  const store = readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const ticket = store.tickets[idx];
  const nowIso = new Date().toISOString();

  appendMessageInTicket(store, ticket, {
    senderUsername: senderUser.username,
    senderName: senderUser.name,
    senderRole: senderUser.role,
    type: 'reply',
    message
  });

  if (senderUser.role === 'it_admin') {
    ticket.assignedAdmin = senderUser.name;
    if (newStatus && ['it_handling', 'resolved', 'in_progress', 'escalated'].includes(newStatus)) {
      ticket.status = newStatus;
      if (newStatus === 'resolved') {
        ticket.resolutionNote = message;
      }
    } else if (ticket.status === 'escalated') {
      // Automatically mark as "Sedang Ditangani IT" when IT replies to an escalated ticket
      ticket.status = 'it_handling';
    }

    // Notify ticket owner
    if (ticket.ownerUsername !== senderUser.username) {
      createNotificationInStore(store, {
        targetUsername: ticket.ownerUsername,
        ticketId: ticket.id,
        type: 'it_reply',
        title: `💬 Balasan Teknisi IT pada ${ticket.id}`,
        body: `${senderUser.name}: "${String(message).slice(0, 110)}${String(message).length > 110 ? '...' : ''}"`
      });
    }
  } else {
    // User replied — notify IT Admin if ticket is escalated or being handled by IT (or has IT interaction)
    createNotificationInStore(store, {
      targetRole: 'it_admin',
      ticketId: ticket.id,
      type: 'user_reply',
      title: `📩 Balasan Pelapor pada ${ticket.id}`,
      body: `${senderUser.name} membalas pada tiket "${ticket.title}": "${String(message).slice(0, 90)}${String(message).length > 90 ? '...' : ''}"`
    });
  }

  ticket.updatedAt = nowIso;
  store.tickets[idx] = ticket;
  writeStore(store);
  return ticket;
}

function escalateTicket(id, senderUser, escalationReason) {
  const store = readStore();
  const idx = store.tickets.findIndex((t) => t.id === id);
  if (idx === -1) return null;

  const ticket = store.tickets[idx];
  const nowIso = new Date().toISOString();
  const reasonText =
    String(escalationReason || '').trim() ||
    'Pelapor meminta bantuan penanganan lebih lanjut oleh Teknisi IT.';

  ticket.status = 'escalated';
  ticket.escalatedAt = nowIso;
  ticket.resolutionNote = reasonText;
  ticket.updatedAt = nowIso;

  appendMessageInTicket(store, ticket, {
    senderUsername: senderUser.username,
    senderName: senderUser.name,
    senderRole: senderUser.role,
    type: 'escalation',
    message: reasonText
  });

  const catLabel = ticket.diagnosis ? ticket.diagnosis.categoryLabel : 'Umum';
  createNotificationInStore(store, {
    targetRole: 'it_admin',
    ticketId: ticket.id,
    type: 'escalation',
    title: `🚨 Eskalasi Tiket (${ticket.urgency}): ${ticket.id}`,
    body: `${ticket.reporterName} (${ticket.department}) mengeskalasi masalah ${catLabel}: "${ticket.title}" — ${reasonText.slice(0, 90)}`
  });

  store.tickets[idx] = ticket;
  writeStore(store);
  return ticket;
}

function getNotificationsForUser(user) {
  const store = readStore();
  const all = store.notifications || [];
  const list = all.filter((n) => {
    if (user.role === 'it_admin' && n.targetRole === 'it_admin') return true;
    if (n.targetUsername && n.targetUsername === user.username) return true;
    return false;
  });

  const mapped = list.map((n) => ({
    ...n,
    isRead: Array.isArray(n.readBy) && n.readBy.includes(user.username)
  }));

  const unreadCount = mapped.filter((n) => !n.isRead).length;
  return { unreadCount, notifications: mapped.slice(0, 30) };
}

function markNotificationRead(notifId, username) {
  const store = readStore();
  const notif = (store.notifications || []).find((n) => n.id === notifId);
  if (!notif) return false;
  notif.readBy = Array.isArray(notif.readBy) ? notif.readBy : [];
  if (!notif.readBy.includes(username)) {
    notif.readBy.push(username);
    writeStore(store);
  }
  return true;
}

function markAllNotificationsRead(user) {
  const store = readStore();
  let changed = false;
  for (const n of store.notifications || []) {
    const matches =
      (user.role === 'it_admin' && n.targetRole === 'it_admin') ||
      (n.targetUsername && n.targetUsername === user.username);
    if (matches) {
      n.readBy = Array.isArray(n.readBy) ? n.readBy : [];
      if (!n.readBy.includes(user.username)) {
        n.readBy.push(user.username);
        changed = true;
      }
    }
  }
  if (changed) writeStore(store);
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
  canUserAccessTicket,
  getTicketsForUser,
  getTicketById,
  createTicket,
  updateTicket,
  addReplyToTicket,
  escalateTicket,
  getNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
  deleteTicket
};
