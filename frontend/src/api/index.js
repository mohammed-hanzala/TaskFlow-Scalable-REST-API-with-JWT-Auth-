import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  headers: { 'Content-Type': 'application/json' },
  timeout: 10000,
})

// Attach JWT on every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Handle 401 globally — clear storage and redirect to login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// ── Auth ──────────────────────────────────────────────────────────
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login:    (data) => api.post('/auth/login', data),
  me:       ()     => api.get('/auth/me'),
}

// ── Tasks ─────────────────────────────────────────────────────────
export const tasksAPI = {
  getAll:  (params) => api.get('/tasks', { params }),
  getOne:  (id)     => api.get(`/tasks/${id}`),
  create:  (data)   => api.post('/tasks', data),
  update:  (id, data) => api.put(`/tasks/${id}`, data),
  remove:  (id)     => api.delete(`/tasks/${id}`),
}

// ── Admin ─────────────────────────────────────────────────────────
export const adminAPI = {
  getStats:       ()          => api.get('/admin/stats'),
  getUsers:       (params)    => api.get('/admin/users', { params }),
  getUser:        (id)        => api.get(`/admin/users/${id}`),
  updateRole:     (id, role)  => api.put(`/admin/users/${id}/role`, { role }),
  deleteUser:     (id)        => api.delete(`/admin/users/${id}`),
}

export default api
