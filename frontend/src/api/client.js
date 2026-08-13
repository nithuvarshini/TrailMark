// src/api/client.js
// Thin fetch wrapper. All AJAX calls to our own backend go through here.
const BASE = '/api';

function getToken() {
  return localStorage.getItem('trailmark_token');
}

async function request(path, { method = 'GET', body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isForm && body) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isForm ? body : body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && data.error) || `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return data;
}

export const api = {
  signup: (payload) => request('/auth/signup', { method: 'POST', body: payload }),
  login: (payload) => request('/auth/login', { method: 'POST', body: payload }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  me: () => request('/auth/me'),
  updateProfile: (payload) => request('/auth/me', { method: 'PUT', body: payload }),

  getMilestones: (query = '') => request(`/milestones${query}`),
  getMilestone: (id) => request(`/milestones/${id}`),
  createMilestone: (formData) => request('/milestones', { method: 'POST', body: formData, isForm: true }),
  updateMilestone: (id, formData) =>
    request(`/milestones/${id}`, { method: 'PUT', body: formData, isForm: true }),
  deleteMilestone: (id) => request(`/milestones/${id}`, { method: 'DELETE' }),
  deleteMilestoneFile: (id, filename) =>
    request(`/milestones/${id}/files/${encodeURIComponent(filename)}`, { method: 'DELETE' }),
  // Attach files to an existing milestone without touching its other fields.
  attachFiles: (id, formData) => request(`/milestones/${id}`, { method: 'PUT', body: formData, isForm: true }),

  // Downloads are behind JWT auth, so a plain <a href> won't carry the
  // Authorization header. Fetch the bytes ourselves and trigger a save.
  downloadFile: async (filename, displayName) => {
    const token = getToken();
    const res = await fetch(`${BASE}/upload/files/${encodeURIComponent(filename)}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      let message = `Download failed (${res.status})`;
      try {
        const data = await res.json();
        message = data.error || message;
      } catch {
        /* ignore */
      }
      throw new Error(message);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = displayName || filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },

  getAnalytics: () => request('/analytics'),

  getDocuments: (query = '') => request(`/documents${query}`),

  getNextActions: (query = '') => request(`/next-actions${query}`),
  createNextAction: (payload) => request('/next-actions', { method: 'POST', body: payload }),
  updateNextAction: (id, payload) => request(`/next-actions/${id}`, { method: 'PUT', body: payload }),
  deleteNextAction: (id) => request(`/next-actions/${id}`, { method: 'DELETE' }),

  getUpcoming: () => request('/upcoming'),

  enableShare: () => request('/auth/share/enable', { method: 'POST' }),
  disableShare: () => request('/auth/share/disable', { method: 'POST' }),
  getPublicProfile: (shareId) => request(`/public/${shareId}`),
  publicFileUrl: (shareId, filename) => `${BASE}/public/${shareId}/files/${encodeURIComponent(filename)}`,
};

export { getToken };
