import { Op } from 'sequelize';
import { User } from '../../database/sequelize.js';
import { AppError } from '../../common/contract/response.js';
import { comparePassword, signAccessToken, signRefreshToken, verifyToken } from '../../helpers/index.js';
import { ROLES } from '../../constants/index.js';

const toPublicUser = (u) => ({
  id: u.id,
  username: u.username,
  email: u.email,
  role: u.role,
  createdAt: u.createdAt,
  updatedAt: u.updatedAt,
});

function buildSession(user, env) {
  const accessToken = signAccessToken(user, env.JWT_SECRET, env.JWT_ACCESS_EXPIRES_IN);
  const refreshToken = signRefreshToken(user, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES_IN);
  return {
    accessToken,
    refreshToken,
    expiresIn: 900,
    user: toPublicUser(user),
  };
}

export async function registerUser({ username, email, password }, env) {
  const normalizedEmail = email.toLowerCase().trim();
  const existingUsername = await User.findOne({ where: { username } });
  if (existingUsername) throw new AppError(409, 'Username is already registered', 'CONFLICT');

  const existingEmail = await User.findOne({ where: { email: normalizedEmail } });
  if (existingEmail) throw new AppError(409, 'Email is already registered', 'CONFLICT');

  const created = await User.create({
    username,
    email: normalizedEmail,
    password,
    role: ROLES.CLIENT,
  });

  return buildSession(created, env);
}

export async function loginUser({ email, username, password }, env) {
  const identifier = (email || username || '').trim();
  const normalized = identifier.toLowerCase();

  const user = await User.findOne({
    where: {
      [Op.or]: [{ email: normalized }, { username: identifier }],
    },
  });

  if (!user || !comparePassword(password, user.password)) {
    throw new AppError(401, 'Invalid email/username or password', 'UNAUTHORIZED');
  }

  return buildSession(user, env);
}

export async function refreshAccessToken({ refreshToken }, env) {
  let payload;
  try {
    payload = verifyToken(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token', 'UNAUTHORIZED');
  }
  if (payload.typ !== 'refresh') {
    throw new AppError(401, 'Token is not a refresh token', 'UNAUTHORIZED');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) throw new AppError(401, 'User no longer exists', 'UNAUTHORIZED');

  return {
    accessToken: signAccessToken(user, env.JWT_SECRET, env.JWT_ACCESS_EXPIRES_IN),
    expiresIn: 900,
  };
}

export async function getCurrentUser(userId) {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError(404, 'User not found', 'NOT_FOUND');
  return toPublicUser(user);
}
