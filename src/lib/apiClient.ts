import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig, AxiosResponse } from 'axios';
import { API_V1 } from './constants';
import { sessionManager } from './sessionManager';
import { useAuthStore } from '../store/authStore';

const apiClient = axios.create({
  baseURL: API_V1,
  withCredentials: true, // Important: sends cookies automatically
  headers: {
    'Content-Type': 'application/json',
  },
});

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (error: AxiosError | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Request interceptor: Add session_id header for guest users
apiClient.interceptors.request.use(
  (config) => {
    // Add session_id header for guest users (when not authenticated)
    const authStore = useAuthStore.getState();
    if (!authStore.isAuthenticated) {
      const sessionId = sessionManager.getSessionId();
      config.headers['X-Session-ID'] = sessionId;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor: Store session_id from cart responses and handle 401 errors
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // If this is a cart response and includes session_id, store it
    if (response.data?.session_id && !useAuthStore.getState().isAuthenticated) {
      const sessionId = response.data.session_id;
      // Update session manager with the session_id from backend
      sessionManager.setSessionId(sessionId);
    }
    return response;
  },
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean };

    // If not a 401 error, reject immediately
    if (error.response?.status !== 401) {
      return Promise.reject(error);
    }

    // Don't retry refresh, logout, or login endpoints
    if (
      originalRequest.url?.includes('/auth/refresh') ||
      originalRequest.url?.includes('/auth/logout') ||
      originalRequest.url?.includes('/auth/login') ||
      originalRequest._retry
    ) {
      if (originalRequest.url?.includes('/auth/refresh')) {
        // Refresh failed, logout user
        const authStore = useAuthStore.getState();
        authStore.logout();
        await apiClient.post('/auth/logout').catch(() => {});
        window.dispatchEvent(new CustomEvent('auth:sessionExpired'));
      }
      return Promise.reject(error);
    }

    // If already refreshing, queue this request
    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        failedQueue.push({ resolve, reject });
      })
        .then(() => {
          return apiClient(originalRequest);
        })
        .catch((err) => {
          return Promise.reject(err);
        });
    }

    originalRequest._retry = true;
    isRefreshing = true;

    try {
      // Try to refresh the token
      const refreshResponse = await apiClient.post('/auth/refresh');
      // Update user in store if refresh returns user data
      if (refreshResponse.data?.user) {
        const authStore = useAuthStore.getState();
        authStore.updateUser(refreshResponse.data.user);
      }
      processQueue(null, null);
      isRefreshing = false;
      // Retry the original request
      return apiClient(originalRequest);
    } catch (refreshError) {
      // Refresh failed, logout user
      processQueue(refreshError as AxiosError, null);
      isRefreshing = false;
      const authStore = useAuthStore.getState();
      authStore.logout();
      await apiClient.post('/auth/logout').catch(() => {});
      window.dispatchEvent(new CustomEvent('auth:sessionExpired'));
      return Promise.reject(error);
    }
  }
);

export default apiClient;
