const express = require('express');
const path = require('path');
const { runLiveSystemScan } = require('./src/systemScanner');
const { traceProblem } = require('./src/diagnosticEngine');
const {
  getAllTickets,
  getTicketById,
  createTicket,
  updateTicket,
  deleteTicket
} = require('./src/ticketStore');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

function computeStats(tickets) {
  const stats = {
    total: tickets.length,
    openOrActive: 0,
    resolved: 0,
    escalated: 0,
    byCategory: {
      network: 0,
      hardware: 0,
      software: 0
    }
  };

  for (const t of tickets) {
    if (t.status === 'resolved') stats.resolved += 1;
    else if (t.status === 'escalated') stats.escalated += 1;
    else stats.openOrActive += 1;

    const cat = t.diagnosis && t.diagnosis.category;
    if (cat && stats.byCategory[cat] !== undefined) {
      stats.byCategory[cat] += 1;
    }
  }

  return stats;
}

// Get all tickets + dashboard summary
app.get('/api/tickets', (req, res) => {
  const tickets = getAllTickets();
  res.json({
    stats: computeStats(tickets),
    tickets
  });
});

// Get single ticket detail
app.get('/api/tickets/:id', (req, res) => {
  const ticket = getTicketById(req.params.id);
  if (!ticket) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  res.json(ticket);
});

// Run standalone live system & network scan
app.get('/api/system-scan', async (req, res) => {
  try {
    const scan = await runLiveSystemScan();
    res.json(scan);
  } catch (err) {
    res.status(500).json({ error: 'Gagal memindai sistem perangkat.', detail: err.message });
  }
});

// Create new ticket & automatically trace the problem
app.post('/api/tickets', async (req, res) => {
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
      {
        reporterName,
        department,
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

// Re-trace / refine diagnosis on an existing ticket
app.post('/api/tickets/:id/retrace', async (req, res) => {
  try {
    const existing = getTicketById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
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
app.patch('/api/tickets/:id/steps/:stepNumber', (req, res) => {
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

  if (!updated) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  res.json(updated);
});

// Update ticket status (diagnosed, in_progress, resolved, escalated)
app.patch('/api/tickets/:id/status', (req, res) => {
  const { status, resolutionNote } = req.body || {};
  const allowed = ['diagnosed', 'in_progress', 'resolved', 'escalated'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ error: 'Status tiket tidak valid.' });
  }

  const updated = updateTicket(req.params.id, (ticket) => ({
    ...ticket,
    status,
    resolutionNote: resolutionNote !== undefined ? String(resolutionNote).trim() : ticket.resolutionNote
  }));

  if (!updated) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  res.json(updated);
});

// Delete ticket
app.delete('/api/tickets/:id', (req, res) => {
  const ok = deleteTicket(req.params.id);
  if (!ok) {
    return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
  }
  res.json({ deleted: true });
});

app.listen(PORT, () => {
  console.log(`Server IT Problem Guidance berjalan di http://localhost:${PORT}`);
});
