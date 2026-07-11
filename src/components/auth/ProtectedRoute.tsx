import { Navigate, Outlet } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'
import { UserRole } from '../../types'

interface Props {
  allowedRoles?: UserRole[]
}

export default function ProtectedRoute({ allowedRoles }: Props) {
  const { user, accessToken } = useAuthStore()

  if (!accessToken || !user) return <Navigate to="/login" replace />

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 80, gap: 12 }}>
        <ShieldAlert size={44} color="var(--bad-500)" />
        <h2 style={{ fontSize: 19, fontWeight: 700, color: 'var(--ink-950)' }}>Access denied</h2>
        <p style={{ color: 'var(--ink-600)', fontSize: 13.5 }}>You don't have permission to view this page.</p>
      </div>
    )
  }

  return <Outlet />
}
