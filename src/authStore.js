const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = path.join(__dirname, '..', 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const TOKEN_SECRET = process.env.AUTH_SECRET || 'smarttrace-it-guidance-local-secret-2026';

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, originalHash] = stored.split(':');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(originalHash, 'hex'));
}

function createSeedUsers() {
  return [
    {
      id: 'USR-1',
      username: 'admin',
      passwordHash: hashPassword('admin123'),
      name: 'Rizky Pratama (IT Support)',
      department: 'Tim IT Support & Jaringan',
      role: 'it_admin',
      createdAt: new Date().toISOString()
    },
    {
      id: 'USR-2',
      username: 'budi',
      passwordHash: hashPassword('user123'),
      name: 'Budi Santoso',
      department: 'Divisi Keuangan',
      role: 'user',
      createdAt: new Date().toISOString()
    },
    {
      id: 'USR-3',
      username: 'siti',
      passwordHash: hashPassword('user123'),
      name: 'Siti Rahmawati',
      department: 'Desain & Multimedia',
      role: 'user',
      createdAt: new Date().toISOString()
    },
    {
      id: 'USR-4',
      username: 'andi',
      passwordHash: hashPassword('user123'),
      name: 'Andi Pratama',
      department: 'Operasional & HR',
      role: 'user',
      createdAt: new Date().toISOString()
    }
  ];
}

function ensureUsersFile() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify({ lastId: 4, users: createSeedUsers() }, null, 2), 'utf8');
  }
}

function readUsersStore() {
  ensureUsersFile();
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch (_) {
    const fallback = { lastId: 4, users: createSeedUsers() };
    fs.writeFileSync(USERS_FILE, JSON.stringify(fallback, null, 2), 'utf8');
    return fallback;
  }
}

function writeUsersStore(store) {
  ensureUsersFile();
  fs.writeFileSync(USERS_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    name: u.name,
    department: u.department,
    role: u.role
  };
}

function createToken(user) {
  const payload = Buffer.from(
    JSON.stringify({
      id: user.id,
      username: user.username,
      role: user.role,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7 // 7 days
    })
  ).toString('base64url');

  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig !== expectedSig) return null;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    const store = readUsersStore();
    const user = store.users.find((u) => u.username === decoded.username);
    return sanitizeUser(user);
  } catch (_) {
    return null;
  }
}

function authenticateUser(username, password) {
  const norm = String(username || '').trim().toLowerCase();
  const store = readUsersStore();
  const user = store.users.find((u) => u.username.toLowerCase() === norm);
  if (!user) return null;
  if (!verifyPassword(password, user.passwordHash)) return null;
  return sanitizeUser(user);
}

function registerUser({ username, password, name, department }) {
  const norm = String(username || '').trim().toLowerCase();
  if (!/^[a-z0-9_.-]{3,24}$/.test(norm)) {
    throw new Error('Username harus 3-24 karakter (huruf kecil, angka, titik, atau underscore).');
  }
  if (!password || String(password).length < 4) {
    throw new Error('Password minimal 4 karakter.');
  }
  if (!name || !String(name).trim()) {
    throw new Error('Nama lengkap wajib diisi.');
  }

  const store = readUsersStore();
  if (store.users.some((u) => u.username.toLowerCase() === norm)) {
    throw new Error('Username sudah digunakan. Silakan pilih username lain.');
  }

  store.lastId = (store.lastId || 4) + 1;
  const newUser = {
    id: `USR-${store.lastId}`,
    username: norm,
    passwordHash: hashPassword(password),
    name: String(name).trim(),
    department: String(department || 'Umum').trim(),
    role: 'user',
    createdAt: new Date().toISOString()
  };

  store.users.push(newUser);
  writeUsersStore(store);
  return sanitizeUser(newUser);
}

function getAdmins() {
  const store = readUsersStore();
  return store.users.filter((u) => u.role === 'it_admin').map(sanitizeUser);
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const user = verifyToken(token);
  if (!user) {
    return res.status(401).json({ error: 'Sesi login berakhir atau belum login. Silakan masuk terlebih dahulu.' });
  }
  req.user = user;
  next();
}

module.exports = {
  authenticateUser,
  registerUser,
  createToken,
  verifyToken,
  getAdmins,
  requireAuth
};
