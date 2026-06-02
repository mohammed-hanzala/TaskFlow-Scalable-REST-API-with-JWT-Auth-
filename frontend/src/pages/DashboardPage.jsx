import { useState, useEffect, useCallback } from 'react'
import { tasksAPI } from '../api'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const STATUSES = ['', 'todo', 'in-progress', 'done']
const PRIORITIES = ['', 'low', 'medium', 'high']

function TaskModal({ task, onClose, onSaved }) {
  const isEdit = !!task?.id
  const [form, setForm] = useState({
    title: task?.title || '',
    description: task?.description || '',
    status: task?.status || 'todo',
    priority: task?.priority || 'medium',
  })
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => setForm(f => ({ ...f, [e.target.name]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      if (isEdit) {
        await tasksAPI.update(task.id, form)
        toast.success('Task updated!')
      } else {
        await tasksAPI.create(form)
        toast.success('Task created!')
      }
      onSaved()
      onClose()
    } catch (err) {
      const errs = err.response?.data?.errors
      const msg = errs?.join(', ') || err.response?.data?.message || 'Failed to save task'
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="modal-title">{isEdit ? '✏️ Edit Task' : '✨ New Task'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <form className="modal-form" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Title *</label>
            <input className="form-input" name="title" placeholder="Task title"
              value={form.title} onChange={handleChange} required disabled={loading} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <textarea className="form-input" name="description" placeholder="Optional description..."
              value={form.description} onChange={handleChange} disabled={loading} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" name="status" value={form.status} onChange={handleChange} disabled={loading}>
                <option value="todo">📌 Todo</option>
                <option value="in-progress">🔄 In Progress</option>
                <option value="done">✅ Done</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select className="form-input" name="priority" value={form.priority} onChange={handleChange} disabled={loading}>
                <option value="low">🟢 Low</option>
                <option value="medium">🟡 Medium</option>
                <option value="high">🔴 High</option>
              </select>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? <><div className="spinner" />&nbsp;Saving...</> : isEdit ? 'Update Task' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function TaskCard({ task, onEdit, onDelete, isAdmin }) {
  const statusClass = { 'todo': 'badge-todo', 'in-progress': 'badge-progress', 'done': 'badge-done' }
  const priorityClass = { low: 'badge-low', medium: 'badge-medium', high: 'badge-high' }

  return (
    <div className="task-card">
      <div className="task-card-header">
        <h3 className="task-title">{task.title}</h3>
        <span className={`badge ${priorityClass[task.priority]}`}>{task.priority}</span>
      </div>
      {task.description && <p className="task-description">{task.description}</p>}
      <div className="task-meta">
        <span className={`badge ${statusClass[task.status]}`}>
          {task.status === 'in-progress' ? 'In Progress' : task.status.charAt(0).toUpperCase() + task.status.slice(1)}
        </span>
        {isAdmin && task.owner && (
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>by {task.owner.name}</span>
        )}
        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
          {new Date(task.createdAt).toLocaleDateString()}
        </span>
      </div>
      <div className="task-actions">
        <button className="btn btn-secondary btn-sm" onClick={() => onEdit(task)}>✏️ Edit</button>
        <button className="btn btn-danger btn-sm" onClick={() => onDelete(task.id)}>🗑 Delete</button>
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const { user } = useAuth()
  const [tasks, setTasks] = useState([])
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 })
  const [filters, setFilters] = useState({ status: '', priority: '', page: 1, limit: 9 })
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'create' | task object

  const fetchTasks = useCallback(async () => {
    setLoading(true)
    try {
      const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
      const res = await tasksAPI.getAll(params)
      setTasks(res.data.data)
      setPagination(res.data.pagination)
    } catch {
      toast.error('Failed to load tasks')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this task?')) return
    try {
      await tasksAPI.remove(id)
      toast.success('Task deleted')
      fetchTasks()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete')
    }
  }

  const stats = {
    total: pagination.total,
    todo: tasks.filter(t => t.status === 'todo').length,
    inProgress: tasks.filter(t => t.status === 'in-progress').length,
    done: tasks.filter(t => t.status === 'done').length,
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">
            {user?.role === 'admin' ? '🛡️ All Tasks' : '📋 My Tasks'}
          </h1>
          <p className="page-subtitle">
            {user?.role === 'admin' ? 'Managing all user tasks' : `Welcome back, ${user?.name}`}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModal('create')}>
          ✨ New Task
        </button>
      </div>

      <div className="stats-grid">
        {[
          { label: 'Total', value: pagination.total, icon: '📦' },
          { label: 'Todo', value: stats.todo, icon: '📌' },
          { label: 'In Progress', value: stats.inProgress, icon: '🔄' },
          { label: 'Done', value: stats.done, icon: '✅' },
        ].map(s => (
          <div key={s.label} className="stat-card">
            <div style={{ fontSize: 24, marginBottom: 4 }}>{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="filters-bar">
        <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 600 }}>Filter:</span>
        <select className="filter-select" value={filters.status}
          onChange={e => setFilters(f => ({ ...f, status: e.target.value, page: 1 }))}>
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Status'}</option>)}
        </select>
        <select className="filter-select" value={filters.priority}
          onChange={e => setFilters(f => ({ ...f, priority: e.target.value, page: 1 }))}>
          {PRIORITIES.map(p => <option key={p} value={p}>{p || 'All Priority'}</option>)}
        </select>
        <button className="btn btn-secondary btn-sm" onClick={() => setFilters({ status: '', priority: '', page: 1, limit: 9 })}>
          ✕ Clear
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60 }}>
          <div className="spinner" style={{ width: 36, height: 36, margin: '0 auto', borderWidth: 3 }} />
          <p style={{ marginTop: 12, color: 'var(--text-muted)' }}>Loading tasks...</p>
        </div>
      ) : tasks.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📭</div>
          <p className="empty-state-title">No tasks found</p>
          <p className="empty-state-desc">Create your first task to get started</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setModal('create')}>
            ✨ Create Task
          </button>
        </div>
      ) : (
        <>
          <div className="tasks-grid">
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} isAdmin={user?.role === 'admin'}
                onEdit={t => setModal(t)} onDelete={handleDelete} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button className="pagination-btn" disabled={filters.page <= 1}
                onClick={() => setFilters(f => ({ ...f, page: f.page - 1 }))}>‹</button>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} className={`pagination-btn ${p === filters.page ? 'active' : ''}`}
                  onClick={() => setFilters(f => ({ ...f, page: p }))}>{p}</button>
              ))}
              <button className="pagination-btn" disabled={filters.page >= pagination.totalPages}
                onClick={() => setFilters(f => ({ ...f, page: f.page + 1 }))}>›</button>
            </div>
          )}
        </>
      )}

      {modal && (
        <TaskModal
          task={modal === 'create' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={fetchTasks}
        />
      )}
    </div>
  )
}
