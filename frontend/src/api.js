const DEFAULT_API_BASE_URL =
  typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://localhost:8000/api/v1'
    : 'https://sdrtravels.onrender.com/api/v1'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).replace(/\/$/, '')
const TOKEN_KEY = 'sdr_admin_token'

export const authStorage = {
  get: () => localStorage.getItem(TOKEN_KEY) || '',
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request(path, options = {}) {
  const token = authStorage.get()
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/login')) {
      authStorage.clear()
      window.dispatchEvent(new CustomEvent('sdr-auth-expired'))
    }
    let message = `Request failed (${response.status})`
    try {
      const payload = await response.json()
      if (payload?.detail) {
        message = Array.isArray(payload.detail)
          ? payload.detail.map((d) => d.msg).join(', ')
          : payload.detail
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message)
  }

  if (response.status === 204) {
    return null
  }

  return response.json()
}

export const api = {
  login: (username, password) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),
  me: () => request('/auth/me'),
  getAgents: () => request('/agents'),
  createAgent: (payload) =>
    request('/agents', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  uploadAgentDocument: (filename, data) =>
    request('/agents/upload', {
      method: 'POST',
      body: JSON.stringify({ filename, data }),
    }),
  updateAgent: (id, payload) =>
    request(`/agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteAgent: (id) =>
    request(`/agents/${id}`, {
      method: 'DELETE',
    }),
  getPackages: (params = {}) => {
    const search = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        search.set(key, String(value))
      }
    })
    const qs = search.toString()
    return request(`/packages${qs ? `?${qs}` : ''}`)
  },
  getPackage: (slug) => request(`/packages/${encodeURIComponent(slug)}`),
  createPackage: (payload) =>
    request('/packages', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updatePackage: (id, payload) =>
    request(`/packages/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  uploadPackageImage: (filename, data) =>
    request('/packages/upload', {
      method: 'POST',
      body: JSON.stringify({ filename, data }),
    }),
  deletePackage: (id) =>
    request(`/packages/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  getDestinations: () => request('/destinations'),
  createBooking: (payload) =>
    request('/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getBookings: (status) =>
    request(`/bookings${status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : ''}`),
  getBooking: (ref) => request(`/bookings/${encodeURIComponent(ref)}`),
  trackBooking: (ref, mobile) =>
    request(`/bookings/track?ref=${encodeURIComponent(ref)}&mobile=${encodeURIComponent(mobile)}`),
  updateBookingStatus: (ref, status) =>
    request(`/bookings/${encodeURIComponent(ref)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  createTransfer: (payload) =>
    request('/transfers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getTransfers: (status) =>
    request(`/transfers${status && status !== 'ALL' ? `?status=${encodeURIComponent(status)}` : ''}`),
  updateTransferStatus: (ref, status) =>
    request(`/transfers/${encodeURIComponent(ref)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  assignTransfer: (ref, agentId) =>
    request(`/transfers/${encodeURIComponent(ref)}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ agentId }),
    }),
  acceptTransfer: (ref) =>
    request(`/transfers/${encodeURIComponent(ref)}/accept`, {
      method: 'POST',
    }),
  startTransfer: (ref, otp) =>
    request(`/transfers/${encodeURIComponent(ref)}/start`, {
      method: 'POST',
      body: JSON.stringify({ otp }),
    }),
  getTransferPublic: (ref) =>
    request(`/transfers/${encodeURIComponent(ref)}/public`),
  rateTransfer: (ref, rating, feedback = '') =>
    request(`/transfers/${encodeURIComponent(ref)}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, feedback }),
    }),
  getOffers: (activeOnly) =>
    request(`/offers${activeOnly !== undefined ? `?active=${activeOnly}` : ''}`),
  createOffer: (payload) =>
    request('/offers', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateOffer: (id, payload) =>
    request(`/offers/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteOffer: (id) =>
    request(`/offers/${id}`, {
      method: 'DELETE',
    }),
  submitContact: (payload) =>
    request('/contact', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  subscribeNewsletter: (email) =>
    request('/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
}
