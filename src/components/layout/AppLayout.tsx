import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, Users, Briefcase, CheckSquare, Plug, ShieldCheck,
  LogOut, ChevronLeft, ChevronRight, Send, Mail, PhoneCall, Zap,
} from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { authApi } from '../../api'
import { UserRole } from '../../types'
import { Avatar } from '../ui'
import { roleConfig } from '../../utils'

const navItems = [
  { to: '/',            icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/contacts',    icon: Users,           label: 'Contacts' },
  { to: '/deals',       icon: Briefcase,       label: 'Pipeline' },
  { to: '/activities',  icon: CheckSquare,     label: 'Activities' },
]

const commsNav = [
  { to: '/telegram', icon: Send,      label: 'Telegram' },
  { to: '/inbox',     icon: Mail,      label: 'Email' },
  { to: '/calls',     icon: PhoneCall, label: 'Calls' },
]

const settingsNav = [
  { to: '/integrations', icon: Plug, label: 'Integrations' },
]

const adminNav = [
  { to: '/users', icon: ShieldCheck, label: 'Users' },
]

export default function AppLayout() {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const [collapsed, setCollapsed] = useState(false)

  const handleLogout = async () => {
    try { await authApi.logout() } catch { /* ignore — log out locally regardless */ }
    logout()
    navigate('/login')
  }

  const sw = collapsed ? 68 : 248

  const renderLink = (item: { to: string; icon: typeof LayoutDashboard; label: string }) => (
    <NavLink key={item.to} to={item.to} end={item.to === '/'}
      className={({ isActive }) => `nav-item${isActive ? ' active' : ''}`}
      style={{ justifyContent: collapsed ? 'center' : 'flex-start' }}
    >
      <item.icon size={17} strokeWidth={2} style={{ flexShrink: 0 }} />
      {!collapsed && <span>{item.label}</span>}
    </NavLink>
  )

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <aside style={{
        width: sw, flexShrink: 0, background: 'var(--ink-950)',
        display: 'flex', flexDirection: 'column', transition: 'width .18s ease',
        position: 'fixed', top: 0, left: 0, bottom: 0, zIndex: 100, overflow: 'hidden',
      }}>
        <div style={{ padding: '20px 18px', display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid var(--line-dark)' }}>
          <div style={{ width: 30, height: 30, borderRadius: 8, background: 'var(--signal-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Zap size={16} color="#fff" fill="#fff" />
          </div>
          {!collapsed && <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: 16, color: '#fff', letterSpacing: '-0.01em' }}>GizmoCRM</span>}
        </div>

        <nav style={{ flex: 1, padding: '14px 10px', display: 'flex', flexDirection: 'column', gap: 2, overflowY: 'auto' }}>
          {navItems.map(renderLink)}

          <NavSectionLabel collapsed={collapsed} label="Communications" />
          {commsNav.map(renderLink)}

          <NavSectionLabel collapsed={collapsed} label="Workspace" />
          {settingsNav.map(renderLink)}
          {user?.role !== UserRole.Sales && adminNav.map(renderLink)}
        </nav>

        <div style={{ padding: '12px 10px', borderTop: '1px solid var(--line-dark)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 6px' }}>
            <Avatar name={user?.fullName ?? '?'} size={30} />
            {!collapsed && (
              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: 13, fontWeight: 600, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.fullName}</p>
                <p style={{ fontSize: 11, color: roleConfig[user?.role ?? UserRole.Sales].color, fontWeight: 600 }}>{roleConfig[user?.role ?? UserRole.Sales].label}</p>
              </div>
            )}
          </div>
          <button onClick={handleLogout} className="nav-item" style={{ width: '100%', border: 'none', background: 'none', marginTop: 2, justifyContent: collapsed ? 'center' : 'flex-start' }}>
            <LogOut size={16} />{!collapsed && 'Log out'}
          </button>
        </div>

        <button onClick={() => setCollapsed(c => !c)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          style={{ position: 'absolute', top: 24, right: -11, width: 22, height: 22, borderRadius: '50%', background: 'var(--signal-500)', border: '2px solid var(--paper-50)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
        </button>
      </aside>

      <main style={{ flex: 1, marginLeft: sw, transition: 'margin .18s ease', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <header style={{ height: 58, background: 'var(--paper-0)', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 14, position: 'sticky', top: 0, zIndex: 50 }}>
          <div style={{ flex: 1 }} />
          <Avatar name={user?.fullName ?? '?'} size={32} />
        </header>

        <div style={{ flex: 1, padding: 24 }}>
          <Outlet />
        </div>
      </main>
    </div>
  )
}

function NavSectionLabel({ collapsed, label }: { collapsed: boolean; label: string }) {
  if (collapsed) return <div style={{ margin: '10px 0', height: 1, background: 'var(--line-dark)' }} />
  return <p style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: 'var(--ink-300)', margin: '14px 12px 4px' }}>{label}</p>
}
