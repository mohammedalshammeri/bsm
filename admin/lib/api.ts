import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';

export const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach access token on every request
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('access_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auto-refresh on 401
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      const refresh = localStorage.getItem('refresh_token');
      if (refresh) {
        try {
          const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken: refresh });
          localStorage.setItem('access_token', data.accessToken);
          original.headers.Authorization = `Bearer ${data.accessToken}`;
          return api(original);
        } catch {
          localStorage.clear();
          window.location.href = '/login';
        }
      } else {
        localStorage.clear();
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  },
);

// ─── Auth ─────────────────────────────────────────────
export const authApi = {
  login: (phone: string, password: string) =>
    api.post('/auth/login', { phone, password }).then((r) => r.data),
  logout: (refreshToken: string) =>
    api.post('/auth/logout', { refreshToken }).then((r) => r.data),
};

// ─── Dashboard ────────────────────────────────────────
export const dashboardApi = {
  getStats: () => api.get('/admin/dashboard').then((r) => r.data),
};

// ─── Orders ───────────────────────────────────────────
export const ordersApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/orders', { params }).then((r) => r.data),
  get: (id: string) => api.get(`/admin/orders/${id}`).then((r) => r.data),
  assignDriver: (id: string, driverId: string) =>
    api.patch(`/admin/orders/${id}/assign-driver`, { driverId }).then((r) => r.data),
  updateStatus: (id: string, status: string) =>
    api.patch(`/admin/orders/${id}/status`, { status }).then((r) => r.data),
};

// ─── Drivers ──────────────────────────────────────────
export const driversApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/drivers', { params }).then((r) => r.data),
  review: (id: string, status: string, reason?: string) =>
    api.patch(`/admin/drivers/${id}/review`, { status, rejectionReason: reason }).then((r) => r.data),
  toggle: (id: string) =>
    api.post(`/admin/drivers/${id}/toggle`).then((r) => r.data),
  live: () => api.get('/admin/drivers/live').then((r) => r.data),
};

// ─── Merchants ────────────────────────────────────────
export const merchantsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/merchants', { params }).then((r) => r.data),
  toggle: (id: string) =>
    api.patch(`/admin/merchants/${id}/toggle`).then((r) => r.data),
};

// ─── Withdrawals ──────────────────────────────────────
export const withdrawalsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/withdrawals', { params }).then((r) => r.data),
  approve: (id: string) =>
    api.patch(`/admin/withdrawals/${id}/approve`).then((r) => r.data),
  reject: (id: string, reason: string) =>
    api.patch(`/admin/withdrawals/${id}/reject`, { reason }).then((r) => r.data),
  markPaid: (id: string) =>
    api.patch(`/admin/withdrawals/${id}/paid`).then((r) => r.data),
};

// ─── Pricing ──────────────────────────────────────────
export const pricingApi = {
  getRules: () => api.get('/admin/pricing').then((r) => r.data),
  updateRule: (id: string, data: any) =>
    api.patch(`/admin/pricing/${id}`, data).then((r) => r.data),
  getZones: () => api.get('/admin/zones').then((r) => r.data),
  createZone: (data: any) => api.post('/admin/zones', data).then((r) => r.data),
  updateZone: (id: string, data: any) =>
    api.patch(`/admin/zones/${id}`, data).then((r) => r.data),
  getSurge: () => api.get('/admin/surge-pricing').then((r) => r.data),
  createSurge: (data: any) =>
    api.post('/admin/surge-pricing', data).then((r) => r.data),
};

// ─── Rewards ──────────────────────────────────────────
export const rewardsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/rewards', { params }).then((r) => r.data),
  create: (data: any) => api.post('/admin/rewards', data).then((r) => r.data),
  update: (id: string, data: any) =>
    api.patch(`/admin/rewards/${id}`, data).then((r) => r.data),
  delete: (id: string) => api.delete(`/admin/rewards/${id}`).then((r) => r.data),
};

// ─── Return Requests ──────────────────────────────────
export const returnRequestsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/return-requests', { params }).then((r) => r.data),
  resolve: (id: string, status: 'APPROVED' | 'REJECTED') =>
    api.patch(`/admin/return-requests/${id}/resolve`, { status }).then((r) => r.data),
};

// ─── Reports ──────────────────────────────────────────
export const reportsApi = {
  get: (params?: Record<string, any>) =>
    api.get('/admin/reports', { params }).then((r) => r.data),
};

// ─── Complaints ───────────────────────────────────────
export const complaintsApi = {
  list: (params?: Record<string, any>) =>
    api.get('/admin/complaints', { params }).then((r) => r.data),
  resolve: (id: string, resolution: string) =>
    api.patch(`/admin/complaints/${id}/resolve`, { resolution }).then((r) => r.data),
};
