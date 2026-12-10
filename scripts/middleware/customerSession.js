import { createHash, randomBytes } from 'node:crypto';
import process from 'node:process';

const cookieName = 'kopiko_customer_session';
const sessionLifetimeSeconds = 60 * 60 * 24 * 365;

function parseCookies(header = '') {
  return Object.fromEntries(header.split(';').map((part) => {
    const separator = part.indexOf('=');
    if (separator < 0) return ['', ''];
    return [part.slice(0, separator).trim(), part.slice(separator + 1).trim()];
  }).filter(([name]) => name));
}

export function requireCustomerSession(req, res, next) {
  let token = parseCookies(req.headers.cookie)[cookieName];
  if (!token || !/^[a-f0-9]{64}$/.test(token)) {
    token = randomBytes(32).toString('hex');
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    res.append('Set-Cookie', `${cookieName}=${token}; HttpOnly; SameSite=Lax; Path=/api; Max-Age=${sessionLifetimeSeconds}${secure}`);
  }

  req.customerSessionId = createHash('sha256').update(token).digest('hex');
  return next();
}