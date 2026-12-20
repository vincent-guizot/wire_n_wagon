import { ERROR_CODE_MESSAGES } from '../constants/index.js';

export function getUserErrorMessage(error, fallback = 'Request failed. Please try again.') {
  if (!error) return fallback;
  if (error.message && error.code && error.code !== 'INTERNAL_ERROR') {
    return error.message;
  }
  if (error.code && ERROR_CODE_MESSAGES[error.code]) {
    return ERROR_CODE_MESSAGES[error.code];
  }
  return error.response?.data?.message || error.message || fallback;
}
