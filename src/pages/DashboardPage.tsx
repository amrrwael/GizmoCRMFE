import { useQuery } from '@tanstack/react-query'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import {
  Users, Briefcase, DollarSign, Trophy, ListChecks, AlertTriangle,
  Award, CalendarClock, Zap, PartyPopper, Inbox, Phone, Handshake, CheckSquare, Mail, FileText,
  type LucideIcon,
} from 'lucide-react'
import { dashboardApi } from '../api'
import { fmt } from '../utils'
import { Card, StatCard, Spinner, Avatar, EmptyState } from '../components/ui'

const STAGE_COLORS = ['var(--ink-300)', 'var(--signal-500)', 'var(--plum-500)', 'var(--warn-500)', 'var(--good-500)', 'var(--bad-500)']

const activityTypeIcon: Record<number, LucideIcon> = { 1: Phone, 2: Handshake, 3: CheckSquare, 4: Mail, 5: FileText }

export default function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ['dashboard'], queryFn: dashboardApi.get, refetchInterval: 30000 })

  if (isLoading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 400 }}><Spinner size={40} /></div>
  if (!data) return null

  const { summary, dealsByStage, topSalesReps, recentActivities, upcomingActivities, totalPipelineValue, wonRevenueThisMonth, overdueActivitiesCount } = data

  const pieData = dealsByStage.map((s, i) => ({ name: s.label, value: s.count, color: STAGE_COLORS[i] }))
  const barData = dealsByStage.map(s => ({ name: s.label, value: s.totalValue }))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 style={{ fontSize: 24, fontWeight: 700 }}>Dashboard</h1>
        <p style={{ color: 'var(--ink-600)', fontSize: 13.5, marginTop: 2 }}>Your CRM at a glance — {fmt.date(new Date().toISOString())}</p>
      </div>

      {overdueActivitiesCount > 0 && (
        <div style={{ background: 'var(--bad-100)', border: '1px solid var(--bad-500)33', borderRadius: 10, padding: '12px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
          <AlertTriangle size={18} color="var(--bad-600)" />
          <span style={{ fontSize: 13.5, color: 'var(--bad-600)', fontWeight: 500 }}>
            You have <strong>{overdueActivitiesCount}</strong> overdue {overdueActivitiesCount === 1 ? 'activity' : 'activities'} that need attention.
          </span>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 16 }}>
        <StatCard label="Total Contacts"     value={summary.totalContacts}             icon={Users}      color="var(--signal-500)" />
        <StatCard label="Open Deals"         value={summary.openDeals}                 icon={Briefcase}  color="var(--plum-500)" />
        <StatCard label="Pipeline Value"     value={fmt.currency(totalPipelineValue)}  icon={DollarSign} color="var(--good-500)" />
        <StatCard label="Won This Month"     value={fmt.currency(wonRevenueThisMonth)} icon={Trophy}     color="var(--warn-500)" />
        <StatCard label="Pending Activities" value={summary.pendingActivities}         icon={ListChecks} color="var(--plum-500)" />
        <StatCard label="Overdue"            value={overdueActivitiesCount}            icon={AlertTriangle} color="var(--bad-500)" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <Card style={{ padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Pipeline Value by Stage</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={barData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--line)" />
              <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(0)}k`} stroke="var(--line)" />
              <Tooltip formatter={(v: number) => fmt.currency(v)} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {barData.map((_, i) => <Cell key={i} fill={STAGE_COLORS[i]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card style={{ padding: 20 }}>
          <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Deals by Stage</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
              </Pie>
              <Legend formatter={(v) => <span style={{ fontSize: 12 }}>{v}</span>} />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16 }}>
        <Card style={{ padding: 20 }}>
          <SectionTitle icon={Award} label="Top Sales Reps" />
          {topSalesReps.length === 0
            ? <EmptyState icon={Users} title="No data yet" />
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {topSalesReps.map((rep, i) => (
                  <div key={rep.userId} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span className="text-mono" style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-300)', width: 16 }}>#{i + 1}</span>
                    <Avatar name={rep.fullName} size={32} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{rep.fullName}</p>
                      <p style={{ fontSize: 11, color: 'var(--ink-600)' }}>{rep.wonDeals} won · {fmt.percent(rep.winRate)} rate</p>
                    </div>
                    <span className="text-mono" style={{ fontSize: 13, fontWeight: 700, color: 'var(--good-500)' }}>{fmt.currency(rep.wonValue)}</span>
                  </div>
                ))}
              </div>
          }
        </Card>

        <Card style={{ padding: 20 }}>
          <SectionTitle icon={CalendarClock} label="Upcoming (7 days)" />
          {upcomingActivities.length === 0
            ? <EmptyState icon={PartyPopper} title="All clear" description="No upcoming activities" />
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {upcomingActivities.slice(0, 6).map(a => {
                  const ActIcon = activityTypeIcon[a.type]
                  return (
                    <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                      <ActIcon size={16} color="var(--ink-600)" style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.title}</p>
                        <p style={{ fontSize: 11, color: 'var(--ink-600)' }}>{fmt.dueDate(a.dueDate)} · {a.contactName ?? a.assignedTo}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
          }
        </Card>

        <Card style={{ padding: 20 }}>
          <SectionTitle icon={Zap} label="Recent Activity" />
          {recentActivities.length === 0
            ? <EmptyState icon={Inbox} title="No recent activity" />
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentActivities.slice(0, 6).map(a => (
                  <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                    <Avatar name={a.actorName} size={28} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        <strong>{a.actorName}</strong> · {a.title}
                      </p>
                      <p style={{ fontSize: 11, color: 'var(--ink-300)' }}>{fmt.relativeTime(a.timestamp)}</p>
                    </div>
                  </div>
                ))}
              </div>
          }
        </Card>
      </div>
    </div>
  )
}

function SectionTitle({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
      <Icon size={16} color="var(--ink-600)" />
      <h3 style={{ fontSize: 15, fontWeight: 700 }}>{label}</h3>
    </div>
  )
}
