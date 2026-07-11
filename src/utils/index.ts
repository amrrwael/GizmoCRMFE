import { format, formatDistanceToNow, isPast, isToday, isTomorrow } from 'date-fns'
import { Phone, Users, CheckSquare, Mail, FileText, type LucideIcon } from 'lucide-react'
import { DealStage, ActivityType, ActivityStatus, UserRole } from '../types'

export const fmt = {
  currency: (v: number) =>
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(v),

  date: (d: string | null | undefined) =>
    d ? format(new Date(d), 'MMM d, yyyy') : '—',

  datetime: (d: string | null | undefined) =>
    d ? format(new Date(d), 'MMM d, yyyy h:mm a') : '—',

  time: (d: string | null | undefined) =>
    d ? format(new Date(d), 'h:mm a') : '—',

  relativeTime: (d: string | null | undefined) =>
    d ? formatDistanceToNow(new Date(d), { addSuffix: true }) : '—',

  dueDate: (d: string | null | undefined) => {
    if (!d) return null
    const dt = new Date(d)
    if (isPast(dt)) return `Overdue · ${format(dt, 'MMM d')}`
    if (isToday(dt)) return 'Today'
    if (isTomorrow(dt)) return 'Tomorrow'
    return format(dt, 'MMM d, yyyy')
  },

  initials: (name: string) =>
    name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase(),

  percent: (v: number) => `${Math.round(v)}%`,

  duration: (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60)
    const s = totalSeconds % 60
    return `${m}:${s.toString().padStart(2, '0')}`
  },
}

// Design-system palette, mirrored from the CSS custom properties in index.html
// so TS-driven colors (badges, rails, charts) stay in lockstep with the CSS.
export const palette = {
  ink950: '#10121B', ink600: '#565A73', ink300: '#9A9DB3',
  paper0: '#FFFFFF', paper50: '#F5F4F0', line: '#E4E1D8',
  signal500: '#3C4DE0', signal100: '#E8E9FB',
  good500: '#1E8E63', good100: '#DEF3E8',
  warn500: '#C97A2B', warn100: '#F7E9D6',
  bad500: '#C4433D', bad100: '#FBE4E2',
  plum500: '#7C4DBF', plum100: '#EEE4F9',
}

export const stageConfig: Record<DealStage, { label: string; color: string; bg: string }> = {
  [DealStage.Lead]:        { label: 'Lead',        color: palette.ink600,   bg: palette.paper50 },
  [DealStage.Qualified]:   { label: 'Qualified',   color: palette.signal500, bg: palette.signal100 },
  [DealStage.Proposal]:    { label: 'Proposal',    color: palette.plum500,  bg: palette.plum100 },
  [DealStage.Negotiation]: { label: 'Negotiation', color: palette.warn500,  bg: palette.warn100 },
  [DealStage.Won]:         { label: 'Won',         color: palette.good500,  bg: palette.good100 },
  [DealStage.Lost]:        { label: 'Lost',        color: palette.bad500,   bg: palette.bad100 },
}

export const activityTypeConfig: Record<ActivityType, { label: string; icon: LucideIcon; color: string }> = {
  [ActivityType.Call]:    { label: 'Call',    icon: Phone,       color: palette.signal500 },
  [ActivityType.Meeting]: { label: 'Meeting', icon: Users,       color: palette.plum500 },
  [ActivityType.Task]:    { label: 'Task',    icon: CheckSquare, color: palette.warn500 },
  [ActivityType.Email]:   { label: 'Email',   icon: Mail,        color: palette.signal500 },
  [ActivityType.Note]:    { label: 'Note',    icon: FileText,    color: palette.ink600 },
}

export const statusConfig: Record<ActivityStatus, { label: string; color: string; bg: string }> = {
  [ActivityStatus.Pending]:    { label: 'Pending',     color: palette.warn500,  bg: palette.warn100 },
  [ActivityStatus.InProgress]: { label: 'In Progress', color: palette.signal500, bg: palette.signal100 },
  [ActivityStatus.Completed]:  { label: 'Completed',   color: palette.good500,  bg: palette.good100 },
  [ActivityStatus.Cancelled]:  { label: 'Cancelled',   color: palette.ink600,   bg: palette.paper50 },
}

export const roleConfig: Record<UserRole, { label: string; color: string }> = {
  [UserRole.Admin]:   { label: 'Admin',   color: palette.plum500 },
  [UserRole.Manager]: { label: 'Manager', color: palette.signal500 },
  [UserRole.Sales]:   { label: 'Sales',   color: palette.good500 },
}

export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ')
}

export function extractApiError(err: unknown): string {
  if (err && typeof err === 'object' && 'response' in err) {
    const res = (err as { response?: { data?: { title?: string; message?: string; errors?: Record<string, string[]> } } }).response
    if (res?.data?.errors) {
      return Object.values(res.data.errors).flat().join('. ')
    }
    if (res?.data?.title) return res.data.title
    if (res?.data?.message) return res.data.message
  }
  return 'An unexpected error occurred.'
}
