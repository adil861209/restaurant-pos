import axios from 'axios';
import { emitToast } from '../context/ToastContext';

const TOKEN_STORAGE_KEY = 'pos_auth_token';
const BRANCH_STORAGE_KEY = 'pos_selected_branch_id';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setAuthToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

export function getActiveBranchId() {
  return localStorage.getItem(BRANCH_STORAGE_KEY) || 'all';
}

export function setActiveBranchId(branchId) {
  localStorage.setItem(BRANCH_STORAGE_KEY, String(branchId ?? 'all'));
}

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(
  (config) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    const branchId = getActiveBranchId();
    if (branchId) {
      config.headers['X-Branch-Id'] = branchId;
      // Also inject branch_id query param on GET requests unless explicitly provided
      if (config.method?.toLowerCase() === 'get') {
        config.params = {
          branch_id: branchId,
          ...(config.params || {}),
        };
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => {
    const payload = response.data;
    // Enforce standardized { success, data, message } envelope handling
    if (payload && typeof payload === 'object' && 'success' in payload) {
      if (!payload.success) {
        const message = payload.message || 'Request could not be completed.';
        if (!response.config?.suppressErrorToast) {
          emitToast({ type: 'error', title: 'Action Failed', message });
        }
        return Promise.reject(new Error(message));
      }
      return payload;
    }
    return payload;
  },
  (error) => {
    const status = error.response?.status;
    const serverMessage = error.response?.data?.message;
    const validationErrors = error.response?.data?.errors;

    let message = serverMessage || 'Unable to reach the server. Please try again.';
    if (validationErrors && typeof validationErrors === 'object') {
      const firstKey = Object.keys(validationErrors)[0];
      if (firstKey && Array.isArray(validationErrors[firstKey])) {
        message = validationErrors[firstKey][0];
      }
    } else if (status === 401) {
      message = serverMessage || 'Your session has expired. Please sign in again.';
    } else if (status === 403) {
      message = serverMessage || 'You do not have permission for this action.';
    }

    if (!error.config?.suppressErrorToast) {
      emitToast({
        type: 'error',
        title: status ? `Error ${status}` : 'Network Error',
        message,
      });
    }

    return Promise.reject(error);
  }
);

export default apiClient;
