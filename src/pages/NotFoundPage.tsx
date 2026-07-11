import { useNavigate } from 'react-router-dom'
import { SearchX, ArrowLeft } from 'lucide-react'
import { Button } from '../components/ui'

export default function NotFoundPage() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 16, background: 'var(--paper-50)' }}>
      <div style={{ width: 76, height: 76, borderRadius: 20, background: 'var(--paper-0)', border: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <SearchX size={34} color="var(--ink-300)" />
      </div>
      <h1 style={{ fontSize: 26, fontWeight: 700, color: 'var(--ink-950)' }}>Page not found</h1>
      <p style={{ color: 'var(--ink-600)', fontSize: 14 }}>The page you're looking for doesn't exist.</p>
      <Button onClick={() => navigate('/')} icon={<ArrowLeft size={14} />}>Back to Dashboard</Button>
    </div>
  )
}
