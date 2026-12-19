// Invoice endpoints (PROJECT.md §7).
import { api } from '../api.js';

export const invoiceApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return api.get(`/api/invoices${query ? `?${query}` : ''}`);
  },
  get: (id) => api.get(`/api/invoices/${id}`),
  preview: (period) => api.get(`/api/invoices/generate/preview?period=${period}`),
  generate: (period) => api.post('/api/invoices/generate', { period }),
  create: (body) => api.post('/api/invoices', body),
  updateItems: (id, items) => api.put(`/api/invoices/${id}/items`, { items }),
  send: (id) => api.patch(`/api/invoices/${id}/send`),
  pay: (id, body) => api.patch(`/api/invoices/${id}/pay`, body),
  unpay: (id) => api.patch(`/api/invoices/${id}/unpay`),
  cancel: (id) => api.patch(`/api/invoices/${id}/cancel`),
};
