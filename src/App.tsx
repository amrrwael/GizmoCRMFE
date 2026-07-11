import React from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'

import AppLayout from './components/layout/AppLayout'
import ProtectedRoute from './components/auth/ProtectedRoute'

import LoginPage         from './pages/LoginPage'
import DashboardPage     from './pages/DashboardPage'
import ContactsPage      from './pages/ContactsPage'
import ContactDetailPage from './pages/ContactDetailPage'
import PipelinePage      from './pages/PipelinePage'
import ActivitiesPage    from './pages/ActivitiesPage'
import UsersPage         from './pages/UsersPage'
import IntegrationsPage  from './pages/IntegrationsPage'
import TelegramInboxPage from './pages/TelegramInboxPage'
import GmailInboxPage    from './pages/GmailInboxPage'
import CallsPage         from './pages/CallsPage'
import NotFoundPage      from './pages/NotFoundPage'

import { UserRole } from './types'
import { useAuthStore } from './store/authStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: (failureCount, error: unknown) => {
        const status = (error as { response?: { status?: number } })?.response?.status
        if (status === 401 || status === 403 || status === 404) return false
        return failureCount < 2
      },
    },
  },
})

function RedirectIfAuth({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore(s => s.isAuthenticated())
  return isAuthenticated ? <Navigate to="/" replace /> : <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<RedirectIfAuth><LoginPage /></RedirectIfAuth>} />

          {/* Protected — all authenticated users */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/"               element={<DashboardPage />} />
              <Route path="/contacts"       element={<ContactsPage />} />
              <Route path="/contacts/:id"   element={<ContactDetailPage />} />
              <Route path="/deals"          element={<PipelinePage />} />
              <Route path="/activities"     element={<ActivitiesPage />} />
              <Route path="/integrations"   element={<IntegrationsPage />} />
              <Route path="/telegram"       element={<TelegramInboxPage />} />
              <Route path="/inbox"          element={<GmailInboxPage />} />
              <Route path="/calls"          element={<CallsPage />} />

              {/* Admin + Manager only */}
              <Route element={<ProtectedRoute allowedRoles={[UserRole.Admin, UserRole.Manager]} />}>
                <Route path="/users" element={<UsersPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: { fontSize: 13.5, fontWeight: 500, borderRadius: 10, boxShadow: 'var(--shadow-pop)', fontFamily: 'var(--font-body)' },
          success: { iconTheme: { primary: '#1E8E63', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#C4433D', secondary: '#fff' } },
        }}
      />
    </QueryClientProvider>
  )
}
