import { Buffer } from 'node:buffer';
import { createHmac, timingSafeEqual } from 'node:crypto';
import process from 'node:process';

const cookieName = 'kopiko_admin_session';
const sessionLifetimeSeconds = 8 * 60 * 60;

function safeEqual(left, right) {
  const leftDigest = createHmac('sha256', 'kopiko-admin-compare').update(left).digest();
  const rightDigest = createHmac('sha256', 'kopiko-admin-compare').update(right).digest();
  return timingSafeEqual(leftDigest, rightDigest);
}

function sessionSignature(payload) {
  return createHmac('sha256', process.env.SESSION_SECRET).update(payload).digest('base64url');
}

export function issueAdminSession(email) {
  const payload = Buffer.from(JSON.stringify({
    email,
    expiresAt: Math.floor(Date.now() / 1000) + sessionLifetimeSeconds,
  })).toString('base64url');
  const token = `${payload}.${sessionSignature(payload)}`;
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';

  return `${cookieName}=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionLifetimeSeconds}${secure}`;
}

export function clearAdminSession() {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}

function getAdminFromRequest(req) {
  const token = req.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);

  if (!token || !process.env.SESSION_SECRET) return null;

  const [payload, signature, extra] = token.split('.');
  if (!payload || !signature || extra) return null;

  const expected = sessionSignature(payload);
  const expectedBytes = Buffer.from(expected);
  const actualBytes = Buffer.from(signature);
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof session.email !== 'string' || session.expiresAt <= Math.floor(Date.now() / 1000)) return null;
    return { email: session.email };
  } catch {
    return null;
  }
}

export function requireAdmin(req, res, next) {
  const admin = getAdminFromRequest(req);
  if (!admin) return res.status(401).json({ message: 'Admin sign-in required.' });
  req.admin = admin;
  return next();
}

export function verifyAdminCredentials(email, password) {
  const configuredEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_PASSWORD;
  const configured = configuredEmail && configuredPassword && process.env.SESSION_SECRET;

  if (!configured || typeof email !== 'string' || typeof password !== 'string') return false;
  return safeEqual(email.trim().toLowerCase(), configuredEmail) && safeEqual(password, configuredPassword);
}