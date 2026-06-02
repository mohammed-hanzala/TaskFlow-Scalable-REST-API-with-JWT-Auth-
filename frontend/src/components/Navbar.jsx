import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?'

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <div className="navbar-brand-icon">⚡</div>
        TaskFlow
      </div>

      <div className="navbar-nav">
        <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
          📋 Dashboard
        </NavLink>
        {user?.role === 'admin' && (
          <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            🛡️ Admin
          </NavLink>
        )}
      </div>

      <div className="navbar-user">
        <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
          {user?.name}
          {user?.role === 'admin' && (
            <span className="badge badge-admin" style={{ marginLeft: 8 }}>Admin</span>
          )}
        </span>
        <div className="user-avatar" title={user?.email}>{initials}</div>
        <button className="btn btn-secondary btn-sm" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  )
}
