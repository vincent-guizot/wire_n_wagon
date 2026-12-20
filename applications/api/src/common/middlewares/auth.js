import { AppError } from '../contract/response.js';
import { verifyToken } from '../../helpers/index.js';

function readBearer(req) {
  const header = req.get('authorization') || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function identify(secret) {
  return (req, _res, next) => {
    const token = readBearer(req);
    if (!token) return next();
    try {
      const payload = verifyToken(token, secret);
      if (payload.typ && payload.typ !== 'access') return next();
      req.user = { id: payload.sub, role: payload.role, username: payload.username };
    } catch {
      req.user = undefined;
    }
    return next();
  };
}

export function authenticate(secret) {
  return (req, _res, next) => {
    const token = readBearer(req);
    if (!token) return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    try {
      const payload = verifyToken(token, secret);
      if (payload.typ && payload.typ !== 'access') {
        return next(new AppError(401, 'Invalid access token', 'UNAUTHORIZED'));
      }
      req.user = { id: payload.sub, role: payload.role, username: payload.username };
      return next();
    } catch {
      return next(new AppError(401, 'Invalid or expired token', 'UNAUTHORIZED'));
    }
  };
}

export function requireRoles(...roles) {
  return (req, _res, next) => {
    if (!req.user) return next(new AppError(401, 'Authentication required', 'UNAUTHORIZED'));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, `Insufficient role. Required: ${roles.join(', ')}`, 'FORBIDDEN'));
    }
    return next();
  };
}
