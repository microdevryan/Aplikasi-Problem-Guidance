const os = require('os');
const dns = require('dns').promises;
const { execFile } = require('child_process');

function execWithTimeout(cmd, args, timeoutMs = 2500) {
  return new Promise((resolve) => {
    execFile(cmd, args, { timeout: timeoutMs, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ error, stdout: stdout || '', stderr: stderr || '' });
    });
  });
}

async function checkNetworkProbe() {
  const interfaces = os.networkInterfaces();
  const activeAdapters = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const iface of list) {
      if (!iface.internal && iface.family === 'IPv4') {
        activeAdapters.push({
          name,
          address: iface.address,
          netmask: iface.netmask,
          mac: iface.mac
        });
      }
    }
  }

  const hasAdapter = activeAdapters.length > 0;

  // DNS test with timeout
  let dnsOk = false;
  let dnsResolvedIp = null;
  let dnsLatencyMs = null;
  if (hasAdapter) {
    const startDns = Date.now();
    try {
      const res = await Promise.race([
        dns.lookup('google.com'),
        new Promise((_, reject) => setTimeout(() => reject(new Error('DNS timeout')), 2000))
      ]);
      dnsOk = Boolean(res && res.address);
      dnsResolvedIp = res ? res.address : null;
      dnsLatencyMs = Date.now() - startDns;
    } catch (_) {
      dnsOk = false;
    }
  }

  // Ping test to 8.8.8.8
  let pingOk = false;
  let pingMs = null;
  if (hasAdapter) {
    const isWin = process.platform === 'win32';
    const args = isWin ? ['-n', '1', '-w', '1500', '8.8.8.8'] : ['-c', '1', '-W', '2', '8.8.8.8'];
    const pingRes = await execWithTimeout('ping', args, 2200);
    if (!pingRes.error && /TTL=/i.test(pingRes.stdout)) {
      pingOk = true;
      const match = pingRes.stdout.match(/(?:time|waktu)[=<]\s*(\d+)\s*ms/i);
      pingMs = match ? Number(match[1]) : null;
    }
  }

  return {
    hasAdapter,
    activeAdapters,
    dnsOk,
    dnsResolvedIp,
    dnsLatencyMs,
    pingOk,
    pingMs
  };
}

async function checkDiskSpace() {
  if (process.platform !== 'win32') {
    return { available: false };
  }
  const res = await execWithTimeout(
    'powershell.exe',
    ['-NoProfile', '-Command', 'Get-PSDrive C | Select-Object Used,Free | ConvertTo-Json -Compress'],
    2500
  );
  if (!res.error && res.stdout.trim()) {
    try {
      const parsed = JSON.parse(res.stdout.trim());
      const usedBytes = Number(parsed.Used || 0);
      const freeBytes = Number(parsed.Free || 0);
      const totalBytes = usedBytes + freeBytes;
      if (totalBytes > 0) {
        return {
          available: true,
          drive: 'C:',
          totalGB: Number((totalBytes / 1073741824).toFixed(1)),
          freeGB: Number((freeBytes / 1073741824).toFixed(1)),
          usedPercent: Math.round((usedBytes / totalBytes) * 100)
        };
      }
    } catch (_) {
      // ignore parse failure
    }
  }
  return { available: false };
}

function sampleCpuUsageMs(delayMs = 200) {
  const snapshot = () => {
    const cpus = os.cpus();
    let idle = 0;
    let total = 0;
    for (const cpu of cpus) {
      for (const type of Object.keys(cpu.times)) {
        total += cpu.times[type];
      }
      idle += cpu.times.idle;
    }
    return { idle, total };
  };

  return new Promise((resolve) => {
    const start = snapshot();
    setTimeout(() => {
      const end = snapshot();
      const idleDiff = end.idle - start.idle;
      const totalDiff = end.total - start.total;
      const usagePercent = totalDiff > 0 ? Math.max(0, Math.min(100, Math.round((1 - idleDiff / totalDiff) * 100))) : 0;
      resolve(usagePercent);
    }, delayMs);
  });
}

async function runLiveSystemScan() {
  const [network, disk, cpuUsagePercent] = await Promise.all([
    checkNetworkProbe(),
    checkDiskSpace(),
    sampleCpuUsageMs(220)
  ]);

  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const usedMem = totalMem - freeMem;
  const memUsedPercent = Math.round((usedMem / totalMem) * 100);
  const cpus = os.cpus();
  const uptimeSeconds = os.uptime();
  const uptimeHours = Number((uptimeSeconds / 3600).toFixed(1));

  return {
    scannedAt: new Date().toISOString(),
    hostname: os.hostname(),
    os: {
      platform: os.platform(),
      type: os.type(),
      release: os.release(),
      arch: os.arch(),
      uptimeHours
    },
    hardware: {
      cpuModel: cpus[0] ? cpus[0].model.trim() : 'Unknown CPU',
      cpuCores: cpus.length,
      cpuUsagePercent,
      totalMemGB: Number((totalMem / 1073741824).toFixed(1)),
      freeMemGB: Number((freeMem / 1073741824).toFixed(1)),
      memUsedPercent,
      disk
    },
    network
  };
}

module.exports = {
  runLiveSystemScan
};
