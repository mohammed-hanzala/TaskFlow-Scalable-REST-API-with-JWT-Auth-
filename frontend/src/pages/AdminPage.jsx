import { useState, useEffect, useCallback } from 'react'
import { adminAPI } from '../api'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

export default function AdminPage() {
  const { user: me } = useAuth()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 })
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [actionLoading, setActionLoading] = useState({})

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [statsRes, usersRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers({ page, limit: 10 }),
      ])
      setStats(statsRes.data.data)
      setUsers(usersRes.data.data)
      setPagination(usersRes.data.pagination)
    } catch {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => { fetchData() }, [fetchData])

  const handleRoleChange = async (userId, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    if (!window.confirm(`Change role to "${newRole}"?`)) return
    setActionLoading(l => ({ ...l, [userId]: true }))
    try {
      await adminAPI.updateRole(userId, newRole)
      toast.success(`Role updated to ${newRole}`)
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update role')
    } finally {
      setActionLoading(l => ({ ...l, [userId]: false }))
    }
  }

  const handleDelete = async (userId, name) => {
    if (!window.confirm(`Delete user "${name}" and all their tasks? This cannot be undone.`)) return
    setActionLoading(l => ({ ...l, [userId]: true }))
    try {
      await adminAPI.deleteUser(userId)
      toast.success('User deleted')
      fetchData()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete user')
    } finally {
      setActionLoading(l => ({ ...l, [userId]: false }))
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">🛡️ Admin Panel</h1>
          <p className="page-subtitle">Manage users and monitor platform activity</p>
        </div>
        <a href="/api/v1/docs" target="_blank" rel="noopener noreferrer" className="btn btn-secondary">
          📚 API Docs
        </a>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="stats-grid" style={{ marginBottom: 28 }}>
          {[
            { label: 'Total Users', value: stats.totalUsers, icon: '👥' },
            { label: 'Total Tasks', value: stats.totalTasks, icon: '📦' },
            { label: 'Todo', value: stats.tasksByStatus.todo, icon: '📌' },
            { label: 'In Progress', value: stats.tasksByStatus.inProgress, icon: '🔄' },
            { label: 'Done', value: stats.tasksByStatus.done, icon: '✅' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div style={{ fontSize: 22, marginBottom: 4 }}>{s.icon}</div>
              <div className="stat-value">{s.value}</div>
              <div className="stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Users Table */}
      <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>All Users</h2>
        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{pagination.total} total</span>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div className="spinner" style={{ width: 36, height: 36, margin: '0 auto', borderWidth: 3 }} />
          <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading users...</p>
        </div>
      ) : (
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>User</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{
                        width: 32, height: 32, borderRadius: '50%',
                        background: 'linear-gradient(135deg, var(--primary), var(--accent-blue))',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 12, fontWeight: 700, color: '#fff', flexShrink: 0
                      }}>
                        {u.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                      </div>
                      <span style={{ fontWeight: 600 }}>
                        {u.name}
                        {u.id === me?.id && <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 6 }}>(you)</span>}
                      </span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{u.email}</td>
                  <td>
                    <span className={`badge ${u.role === 'admin' ? 'badge-admin' : 'badge-user'}`}>
                      {u.role === 'admin' ? '🛡️' : '👤'} {u.role}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: 13 }}>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        className={`btn btn-sm ${u.role === 'admin' ? 'btn-secondary' : 'btn-success'}`}
                        onClick={() => handleRoleChange(u.id, u.role)}
                        disabled={u.id === me?.id || actionLoading[u.id]}
                        title={u.id === me?.id ? 'Cannot change your own role' : ''}
                      >
                        {actionLoading[u.id] ? <div className="spinner" style={{ width: 14, height: 14 }} />
                          : u.role === 'admin' ? '↓ Demote' : '↑ Promote'}
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(u.id, u.name)}
                        disabled={u.id === me?.id || actionLoading[u.id]}
                        title={u.id === me?.id ? 'Cannot delete your own account' : ''}
                      >
                        {actionLoading[u.id] ? <div className="spinner" style={{ width: 14, height: 14 }} /> : '🗑'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${p === page ? 'active' : ''}`}
                  onClick={() => setPage(p)}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
