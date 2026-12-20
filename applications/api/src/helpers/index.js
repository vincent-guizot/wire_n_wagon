import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export const hashPassword = (password) => bcrypt.hashSync(password, 10);
export const comparePassword = (password, hash) => bcrypt.compareSync(password, hash);

export const signAccessToken = (payload, secret, expiresIn = '15m') =>
  jwt.sign({ sub: payload.id, role: payload.role, username: payload.username, typ: 'access' }, secret, { expiresIn });

export const signRefreshToken = (payload, secret, expiresIn = '7d') =>
  jwt.sign({ sub: payload.id, role: payload.role, typ: 'refresh' }, secret, { expiresIn });

export const verifyToken = (token, secret) => jwt.verify(token, secret);

export function maskName(name) {
  if (!name || typeof name !== 'string') return '';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0].toUpperCase()}.`;
}

export function maskEmail(email) {
  if (!email || typeof email !== 'string' || !email.includes('@')) return '';
  const [local, domain] = email.split('@');
  if (!local || !domain) return '';
  return `${local[0]}***@${domain}`;
}

export function toIsoUtc(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) throw new RangeError('Invalid date');
  return date.toISOString();
}
