import axios from 'axios';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000';

const api = axios.create({ baseURL: BASE });

api.interceptors.request.use((cfg) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('merchant_access_token');
    if (token) cfg.headers.Authorization = `Bearer ${token}`;
  }
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('merchant_refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${BASE}/auth/refresh`, { refreshToken: refresh });
          localStorage.setItem('merchant_access_token', data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.removeItem('merchant_access_token');
          localStorage.removeItem('merchant_refresh_token');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(err);
  },
);

export default api;

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  register: (data: { name: string; phone: string; password: string; businessName: string; city?: string }) =>
    api.post('/auth/register', { ...data, role: 'MERCHANT' }).then((r) => r.data),
  login: (phone: string, password: string) =>
    api.post('/auth/login', { phone, password }).then((r) => r.data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then((r) => r.data),
};

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const merchantDashboardApi = {
  getStats: () => api.get('/merchant/dashboard').then((r) => r.data),
};

// ─── Orders ───────────────────────────────────────────────────────────────────
export const merchantOrdersApi = {
  list: (params?: Record<string, any>) =>
    api.get('/merchant/orders', { params }).then((r) => r.data),
  get: (id: string) => api.get(`/merchant/orders/${id}`).then((r) => r.data),
  create: (data: Record<string, any>) =>
    api.post('/orders', data).then((r) => r.data),
  cancel: (id: string) =>
    api.post(`/orders/${id}/cancel`).then((r) => r.data),
  requestReturn: (id: string, reason: string) =>
    api.post(`/orders/${id}/request-return`, { reason }).then((r) => r.data),
  quote: (data: Record<string, any>) =>
    api.post('/pricing/quote', data).then((r) => r.data),
};

// ─── Wallet ───────────────────────────────────────────────────────────────────
export const merchantWalletApi = {
  get: () => api.get('/merchant/wallet').then((r) => r.data),
  transactions: (params?: Record<string, any>) =>
    api.get('/wallet/transactions', { params }).then((r) => r.data),
  requestWithdrawal: (data: { amount: number; paymentMethod: string; accountNumber?: string; iban?: string }) =>
    api.post('/wallet/withdrawals', data).then((r) => r.data),
  withdrawals: (params?: Record<string, any>) =>
    api.get('/wallet/withdrawals', { params }).then((r) => r.data),
};

// ─── API Settings ─────────────────────────────────────────────────────────────
export const merchantApiSettingsApi = {
  get: () => api.get('/merchant/api-settings').then((r) => r.data),
  regenerateKey: () => api.post('/merchant/api-settings/regenerate').then((r) => r.data),
  configureWebhook: (data: { url: string; events: string[] }) =>
    api.post('/api/v1/webhook/configure', data).then((r) => r.data),
  webhookLogs: (params?: Record<string, any>) =>
    api.get('/merchant/webhook-logs', { params }).then((r) => r.data),
};

// ─── Recipient ────────────────────────────────────────────────────────────────
export const recipientApi = {
  get: (phone: string) => api.get(`/merchant/recipient/${phone}`).then((r) => r.data),
};
