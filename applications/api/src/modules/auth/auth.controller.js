import { sendCreated, sendSuccess } from '../../common/contract/response.js';
import { getCurrentUser, loginUser, refreshAccessToken, registerUser } from './auth.service.js';

export const createAuthController = (env) => ({
  register: async (req, res) => {
    const session = await registerUser(req.valid.body, env);
    return sendCreated(res, session, 'Client registered successfully');
  },
  login: async (req, res) => {
    const session = await loginUser(req.valid.body, env);
    return sendSuccess(res, session, 'Login successful');
  },
  refresh: async (req, res) => {
    const result = await refreshAccessToken(req.valid.body, env);
    return sendSuccess(res, result, 'Token refreshed');
  },
  me: async (req, res) => {
    const user = await getCurrentUser(req.user.id);
    return sendSuccess(res, user);
  },
});
