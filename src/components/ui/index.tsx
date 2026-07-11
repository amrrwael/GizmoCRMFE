import React from 'react'
import { Loader2, Search, ChevronLeft, ChevronRight, X, type LucideIcon } from 'lucide-react'
import { cn } from '../../utils'

// ── Button ────────────────────────────────────────────────────────────────────
type BtnVariant = 'primary' | 'secondary' | 'danger' | 'ghost' | 'success'
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; loading?: boolean; icon?: React.ReactNode
}
export function Button({ variant = 'primary', size = 'md', loading, icon, children, className, disabled, ...props }: ButtonProps) {
  return (
    <button
      disabled={disabled || loading}
      className={cn('btn', `btn-${variant}`, size === 'sm' && 'btn-sm', size === 'lg' && 'btn-lg', className)}
      {...props}
    >
      {loading ? <Loader2 size={15} style={{ animation: 'spin 0.8s linear infinite' }} /> : icon}
      {children}
    </button>
  )
}

// ── Card ──────────────────────────────────────────────────────────────────────
export function Card({ children, style, className }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  return <div className={cn('card', className)} style={style}>{children}</div>
}

// ── Badge ─────────────────────────────────────────────────────────────────────
export function Badge({ label, color = 'var(--ink-600)', bg = 'var(--paper-50)', dot }: { label: string; color?: string; bg?: string; dot?: boolean }) {
  return (
    <span className="badge" style={{ color, background: bg }}>
      {dot && <span className="dot" style={{ background: color }} />}
      {label}
    </span>
  )
}

// ── Input ─────────────────────────────────────────────────────────────────────
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> { label?: string; error?: string; icon?: React.ReactNode }
export function Input({ label, error, icon, className, style, ...props }: InputProps) {
  return (
    <div>
      {label && <label className="field-label">{label}</label>}
      <div style={{ position: 'relative' }}>
        {icon && <span style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-300)', display: 'flex' }}>{icon}</span>}
        <input
          className={cn('input', className)}
          style={{ paddingLeft: icon ? 34 : undefined, borderColor: error ? 'var(--bad-500)' : undefined, ...style }}
          {...props}
        />
      </div>
      {error && <span style={{ fontSize: 12, color: 'var(--bad-500)', marginTop: 4, display: 'block' }}>{error}</span>}
    </div>
  )
}

// ── Textarea ──────────────────────────────────────────────────────────────────
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> { label?: string; error?: string }
export function Textarea({ label, error, className, style, ...props }: TextareaProps) {
  return (
    <div>
      {label && <label className="field-label">{label}</label>}
      <textarea className={cn('textarea', className)} style={{ borderColor: error ? 'var(--bad-500)' : undefined, ...style }} {...props} />
      {error && <span style={{ fontSize: 12, color: 'var(--bad-500)', marginTop: 4, display: 'block' }}>{error}</span>}
    </div>
  )
}

// ── Select ────────────────────────────────────────────────────────────────────
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> { label?: string; error?: string }
export function Select({ label, error, children, className, style, ...props }: SelectProps) {
  return (
    <div>
      {label && <label className="field-label">{label}</label>}
      <select className={cn('select', className)} style={{ borderColor: error ? 'var(--bad-500)' : undefined, ...style }} {...props}>
        {children}
      </select>
      {error && <span style={{ fontSize: 12, color: 'var(--bad-500)', marginTop: 4, display: 'block' }}>{error}</span>}
    </div>
  )
}

// ── Modal ─────────────────────────────────────────────────────────────────────
interface ModalProps { open: boolean; onClose: () => void; title: string; children: React.ReactNode; width?: number }
export function Modal({ open, onClose, title, children, width = 520 }: ModalProps) {
  if (!open) return null
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(16,18,27,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div onClick={e => e.stopPropagation()} className="card" style={{ width: '100%', maxWidth: width, maxHeight: '90vh', overflow: 'auto', boxShadow: 'var(--shadow-pop)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: '1px solid var(--line)' }}>
          <h2 style={{ fontSize: 16, fontWeight: 700 }}>{title}</h2>
          <button onClick={onClose} className="btn-ghost btn btn-sm" style={{ padding: 6 }} aria-label="Close"><X size={18} /></button>
        </div>
        <div style={{ padding: '20px 22px' }}>{children}</div>
      </div>
    </div>
  )
}

// ── Avatar ────────────────────────────────────────────────────────────────────
const AVATAR_COLORS = ['#3C4DE0', '#1E8E63', '#C97A2B', '#C4433D', '#7C4DBF', '#187A54', '#2F3FC7']
export function Avatar({ name, size = 36, url }: { name: string; size?: number; url?: string | null }) {
  const initials = name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase()
  const bg = AVATAR_COLORS[name.charCodeAt(0) % AVATAR_COLORS.length]
  if (url) return <img src={url} alt={name} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover' }} />
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', background: bg, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: size * 0.36, fontWeight: 700, fontFamily: 'var(--font-display)', flexShrink: 0 }}>
      {initials}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────────────────────────
export function Spinner({ size = 24 }: { size?: number }) {
  return <Loader2 size={size} color="var(--signal-500)" style={{ animation: 'spin 0.8s linear infinite' }} />
}

// ── Empty State ───────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: React.ReactNode }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px' }}>
      <div style={{ width: 52, height: 52, borderRadius: 14, background: 'var(--paper-50)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 14px' }}>
        <Icon size={24} color="var(--ink-300)" />
      </div>
      <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--ink-950)', marginBottom: 6 }}>{title}</h3>
      {description && <p style={{ fontSize: 13.5, color: 'var(--ink-600)', marginBottom: 16 }}>{description}</p>}
      {action}
    </div>
  )
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
export function StatCard({ label, value, icon: Icon, color = 'var(--signal-500)', trend }: { label: string; value: string | number; icon: LucideIcon; color?: string; trend?: { value: number; label: string } }) {
  return (
    <Card style={{ padding: '20px 22px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <p style={{ fontSize: 12.5, color: 'var(--ink-600)', fontWeight: 600, marginBottom: 6 }}>{label}</p>
          <p className="text-mono" style={{ fontSize: 26, fontWeight: 700, color: 'var(--ink-950)' }}>{value}</p>
          {trend && (
            <p style={{ fontSize: 12, color: trend.value >= 0 ? 'var(--good-500)' : 'var(--bad-500)', marginTop: 4, fontWeight: 600 }}>
              {trend.value >= 0 ? '▲' : '▼'} {Math.abs(trend.value)}% {trend.label}
            </p>
          )}
        </div>
        <div style={{ width: 40, height: 40, borderRadius: 10, background: color + '16', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={19} color={color} />
        </div>
      </div>
    </Card>
  )
}

// ── Pagination ────────────────────────────────────────────────────────────────
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'center', padding: '16px 0' }}>
      <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)} icon={<ChevronLeft size={14} />}>Prev</Button>
      <span className="text-mono" style={{ fontSize: 12.5, color: 'var(--ink-600)' }}>Page {page} of {totalPages}</span>
      <Button variant="secondary" size="sm" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next <ChevronRight size={14} /></Button>
    </div>
  )
}

// ── Search Bar ────────────────────────────────────────────────────────────────
export function SearchBar({ value, onChange, placeholder = 'Search…' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div style={{ position: 'relative' }}>
      <Search size={15} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-300)' }} />
      <input
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input"
        style={{ paddingLeft: 34, background: 'var(--paper-50)', width: 260 }}
      />
    </div>
  )
}

// ── Live status dot (used across Telegram / Gmail / Calls integrations) ───────
export function LiveDot({ connected }: { connected: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: connected ? 'var(--good-500)' : 'var(--ink-300)' }}>
      <span className={cn('dot', connected && 'dot-pulse')} style={{ background: connected ? 'var(--good-500)' : 'var(--ink-300)' }} />
      {connected ? 'Connected' : 'Not connected'}
    </span>
  )
}
