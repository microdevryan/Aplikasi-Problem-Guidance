const express = require('express');
const path = require('path');
const { runLiveSystemScan } = require('./src/systemScanner');
const { traceProblem } = require('./src/diagnosticEngine');
const {
  authenticateUser,
  registerUser,
  createToken,
  requireAuth
} = require('./src/authStore');
const {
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
} = require('./src/ticketStore');

const app = express();
const PORT = process.env.PORT || 3000;

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function computeStats(tickets) {
  const stats = {
    total: tickets.length,
    openOrActive: 0,
    escalated: 0,
    itHandling: 0,
    resolved: 0,
    byCategory: {
      network: 0,
      hardware: 0,
      software: 0
    }
  };

  for (const t of tickets) {
    if (t.status === 'resolved') stats.resolved += 1;
    else if (t.status === 'escalated') {
      stats.escalated += 1;
      stats.openOrActive += 1;
    } else if (t.status === 'it_handling') {
      stats.itHandling += 1;
      stats.openOrActive += 1;
    } else {
      stats.openOrActive += 1;
    }

    const cat = t.diagnosis && t.diagnosis.category;
    if (cat && stats.byCategory[cat] !== undefined) {
      stats.byCategory[cat] += 1;
    }
  }

  return stats;
}

// ==================== AUTH ENDPOINTS ====================

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username dan password wajib diisi.' });
  }
  const user = authenticateUser(username, password);
  if (!user) {
    return res.status(401).json({ error: 'Username atau password salah.' });
  }
  const token = createToken(user);
  res.json({ token, user });
});

app.post('/api/auth/register', (req, res) => {
  try {
    const { username, password, name, department } = req.body || {};
    const user = registerUser({ username, password, name, department });
    const token = createToken(user);
    res.status(201).json({ token, user });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// ==================== NOTIFICATIONS ENDPOINTS ====================

app.get('/api/notifications', requireAuth, (req, res) => {
  const result = getNotificationsForUser(req.user);
  res.json(result);
});

app.post('/api/notifications/read-all', requireAuth, (req, res) => {
  markAllNotificationsRead(req.user);
  res.json(getNotificationsForUser(req.user));
});

app.post('/api/notifications/:id/read', requireAuth, (req, res) => {
  markNotificationRead(req.params.id, req.user.username);
  res.json(getNotificationsForUser(req.user));
});

// ==================== SYSTEM PROBE ====================

app.get('/api/system-scan', requireAuth, async (req, res) => {
  try {
    const scan = await runLiveSystemScan();
    res.json(scan);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memindai sistem perangkat.', detail: err.message });
  }
});

// ==================== TICKETS ENDPOINTS (ROLE-SCOPED) ====================

app.get('/api/tickets', requireAuth, (req, res) => {
  const tickets = getTicketsForUser(req.user);
  res.json({
    stats: computeStats(tickets),
    tickets
  });
});

app.get('/api/tickets/:id', requireAuth, (req, res) => {
  const ticket = getTicketById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, ticket)) {
    return res.status(403).json({ error: 'Anda tidak memiliki akses untuk melihat tiket pengguna lain.' });
  }
  res.json(ticket);
});

app.post('/api/tickets', requireAuth, async (req, res) => {
  try {
    const {
      reporterName,
      department,
      deviceName,
      urgency,
      title,
      description,
      symptomTags,
      guidedAnswers,
      includeLiveScan
    } = req.body || {};

    if (!title || !String(title).trim()) {
      return res.status(400).json({ error: 'Judul masalah wajib diisi.' });
    }
    if (!description || !String(description).trim()) {
      return res.status(400).json({ error: 'Deskripsi keluhan/gejala wajib diisi.' });
    }

    let liveScan = null;
    if (includeLiveScan) {
      liveScan = await runLiveSystemScan();
    }

    const diagnosis = traceProblem(
      { title, description, symptomTags, guidedAnswers },
      liveScan
    );

    const created = createTicket(
      req.user,
      {
        reporterName: reporterName || req.user.name,
        department: department || req.user.department,
        deviceName: deviceName || (liveScan ? liveScan.hostname : 'Perangkat Pengguna'),
        urgency,
        title,
        description,
        symptomTags,
        guidedAnswers
      },
      diagnosis
    );

    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Terjadi kesalahan saat memproses tiket.', detail: err.message });
  }
});

app.post('/api/tickets/:id/retrace', requireAuth, async (req, res) => {
  try {
    const existing = getTicketById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    }
    if (!canUserAccessTicket(req.user, existing)) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }

    const { guidedAnswers, includeLiveScan } = req.body || {};
    const mergedGuided = guidedAnswers ? { ...existing.guidedAnswers, ...guidedAnswers } : existing.guidedAnswers;

    let liveScan = existing.diagnosis ? existing.diagnosis.telemetrySnapshot : null;
    if (includeLiveScan) {
      liveScan = await runLiveSystemScan();
    }

    const newDiagnosis = traceProblem(
      {
        title: existing.title,
        description: existing.description,
        symptomTags: existing.symptomTags,
        guidedAnswers: mergedGuided
      },
      liveScan
    );

    const updated = updateTicket(req.params.id, (ticket) => ({
      ...ticket,
      guidedAnswers: mergedGuided,
      diagnosis: newDiagnosis
    }));

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Gagal melakukan penelusuran ulang.', detail: err.message });
  }
});

// Toggle troubleshooting guidance step completion
app.patch('/api/tickets/:id/steps/:stepNumber', requireAuth, (req, res) => {
  const existing = getTicketById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, existing)) {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  const stepNum = Number(req.params.stepNumber);
  const { completed } = req.body || {};

  const updated = updateTicket(req.params.id, (ticket) => {
    if (!ticket.diagnosis || !Array.isArray(ticket.diagnosis.guidanceSteps)) {
      return ticket;
    }
    const steps = ticket.diagnosis.guidanceSteps.map((s) =>
      s.stepNumber === stepNum ? { ...s, completed: Boolean(completed) } : s
    );
    const anyCompleted = steps.some((s) => s.completed);
    let nextStatus = ticket.status;
    if (ticket.status === 'diagnosed' && anyCompleted) {
      nextStatus = 'in_progress';
    }
    return {
      ...ticket,
      status: nextStatus,
      diagnosis: {
        ...ticket.diagnosis,
        guidanceSteps: steps
      }
    };
  });

  res.json(updated);
});

// Escalate ticket to IT (triggers notification for IT/Admin)
app.post('/api/tickets/:id/escalate', requireAuth, (req, res) => {
  const existing = getTicketById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, existing)) {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  const { reason } = req.body || {};
  const updated = escalateTicket(req.params.id, req.user, reason);
  res.json(updated);
});

// Add reply / follow-up message on a ticket (IT/Admin or Ticket Owner)
app.post('/api/tickets/:id/replies', requireAuth, (req, res) => {
  const existing = getTicketById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, existing)) {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  const { message, newStatus } = req.body || {};
  if (!message || !String(message).trim()) {
    return res.status(400).json({ error: 'Pesan balasan tidak boleh kosong.' });
  }

  const updated = addReplyToTicket(req.params.id, req.user, { message, newStatus });
  res.json(updated);
});

// Update ticket status (diagnosed, in_progress, escalated, it_handling, resolved)
app.patch('/api/tickets/:id/status', requireAuth, (req, res) => {
  const existing = getTicketById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, existing)) {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }

  const { status, resolutionNote } = req.body || {};
  const allowed = ['diagnosed', 'in_progress', 'escalated', 'it_handling', 'resolved'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Status tiket tidak valid.' });
  }

  if (status === 'escalated') {
    const escalated = escalateTicket(req.params.id, req.user, resolutionNote);
    return res.json(escalated);
  }

  const updated = updateTicket(req.params.id, (ticket, store) => {
    const next = {
      ...ticket,
      status,
      resolutionNote: resolutionNote !== undefined ? String(resolutionNote).trim() : ticket.resolutionNote
    };
    if (req.user.role === 'it_admin' && ticket.ownerUsername !== req.user.username) {
      next.assignedAdmin = req.user.name;
      const statusText =
        status === 'resolved'
          ? 'Selesai (Teratasi)'
          : status === 'it_handling'
            ? 'Sedang Ditangani Teknisi IT'
            : status;
      store.lastNotifCounter = (store.lastNotifCounter || 1000) + 1;
      store.notifications.unshift({
        id: `NTF-${store.lastNotifCounter}`,
        targetRole: null,
        targetUsername: ticket.ownerUsername,
        ticketId: ticket.id,
        type: 'status_update',
        title: `🔔 Status Tiket ${ticket.id} Diperbarui`,
        body: `${req.user.name} mengubah status tiket menjadi "${statusText}"${next.resolutionNote ? `: ${next.resolutionNote}` : '.'}`,
        readBy: [],
        createdAt: new Date().toISOString()
      });
    }
    return next;
  });

  res.json(updated);
});

// Delete ticket (Admin or Owner)
app.delete('/api/tickets/:id', requireAuth, (req, res) => {
  const existing = getTicketById(req.params.id);
  if (!existing) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  if (!canUserAccessTicket(req.user, existing)) {
    return res.status(403).json({ error: 'Akses ditolak.' });
  }
  deleteTicket(req.params.id);
  res.json({ deleted: true });
});

app.listen(PORT, () => {
  console.log(`Server IT Problem Guidance berjalan di http://localhost:${PORT}`);
});
