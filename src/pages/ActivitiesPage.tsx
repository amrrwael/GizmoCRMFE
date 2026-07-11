import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Check, Trash2, User, Briefcase, CalendarClock, CheckSquare } from 'lucide-react'
import { activitiesApi, contactsApi } from '../api'
import { ActivityType, ActivityStatus } from '../types'
import { Button, Card, Select, Pagination, Modal, Input, Textarea, EmptyState, Spinner } from '../components/ui'
import { fmt, activityTypeConfig, statusConfig, extractApiError } from '../utils'
import toast from 'react-hot-toast'

const EMPTY_FORM = { type: ActivityType.Call, title: '', description: '', dueDate: '', contactId: '', dealId: '', reminderAt: '' }

export default function ActivitiesPage() {
  const qc = useQueryClient()

  const [page, setPage] = useState(1)
  const [statusFilter, setStatusFilter] = useState<ActivityStatus | ''>('')
  const [onlyOverdue, setOnlyOverdue] = useState(false)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [outcomeModal, setOutcomeModal] = useState<string | null>(null)
  const [outcome, setOutcome] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['activities', page, statusFilter, onlyOverdue],
    queryFn: () => activitiesApi.getAll({ page, pageSize: 20, status: statusFilter || undefined, onlyOverdue }),
    placeholderData: prev => prev,
  })

  const { data: contacts } = useQuery({ queryKey: ['contacts', 'all'], queryFn: () => contactsApi.getAll({ pageSize: 200 }) })

  const createMut = useMutation({
    mutationFn: activitiesApi.create,
    onError: (e) => toast.error(extractApiError(e)),
  })

  const completeMut = useMutation({
    mutationFn: ({ id, outcome }: { id: string; outcome?: string }) => activitiesApi.complete(id, outcome),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['activities'] }); toast.success('Marked complete'); setOutcomeModal(null) },
    onError: (e) => toast.error(extractApiError(e)),
  })

  const cancelMut = useMutation({
    mutationFn: activitiesApi.cancel,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['activities'] }); toast.success('Activity cancelled') },
  })

  const deleteMut = useMutation({
    mutationFn: activitiesApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['activities'] }); toast.success('Deleted') },
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    try {
      const payload = {
        type: form.type,
        title: form.title,
        description: form.description || undefined,
        dueDate: form.dueDate || undefined,
        reminderAt: form.reminderAt || undefined,
        contactId: form.contactId || undefined,
        dealId: form.dealId || undefined,
      }
      await createMut.mutateAsync(payload)
      qc.invalidateQueries({ queryKey: ['activities'] })
      toast.success('Activity created')
      setShowModal(false)
      setForm(EMPTY_FORM)
    } catch (error) {
      toast.error(extractApiError(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 700 }}>Activities</h1>
          <p style={{ color: 'var(--ink-600)', fontSize: 13.5 }}>{data?.totalCount ?? 0} total activities</p>
        </div>
        <Button onClick={() => { setForm(EMPTY_FORM); setShowModal(true) }} icon={<Plus size={15} />}>Log Activity</Button>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value as ActivityStatus | ''); setPage(1) }} className="select" style={{ width: 'auto', background: 'var(--paper-50)' }}>
          <option value="">All statuses</option>
          {Object.entries(statusConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13.5, cursor: 'pointer' }}>
          <input type="checkbox" checked={onlyOverdue} onChange={e => { setOnlyOverdue(e.target.checked); setPage(1) }} style={{ width: 16, height: 16 }} />
          Show overdue only
        </label>
      </div>

      <Card>
        {isLoading
          ? <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><Spinner size={36} /></div>
          : !data?.items.length
            ? <EmptyState icon={CheckSquare} title="No activities found" description="Log a new activity to get started." action={<Button onClick={() => setShowModal(true)}>Log Activity</Button>} />
            : <>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  {data.items.map(a => {
                    const cfg = activityTypeConfig[a.type]
                    const TypeIcon = cfg.icon
                    return (
                      <div key={a.id} className="row-hover" style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
                        <div style={{ width: 38, height: 38, borderRadius: 10, background: cfg.color + '18', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          <TypeIcon size={17} color={cfg.color} />
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 2 }}>
                            <span style={{ fontSize: 14, fontWeight: 600 }}>{a.title}</span>
                            {a.isOverdue && <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--bad-500)', background: 'var(--bad-100)', padding: '1px 8px', borderRadius: 20 }}>OVERDUE</span>}
                          </div>
                          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
                            {a.contactName && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--ink-600)' }}><User size={12} />{a.contactName}</span>}
                            {a.dealTitle && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--ink-600)' }}><Briefcase size={12} />{a.dealTitle}</span>}
                            {a.dueDate && <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: a.isOverdue ? 'var(--bad-500)' : 'var(--ink-600)' }}><CalendarClock size={12} />{fmt.dueDate(a.dueDate)}</span>}
                          </div>
                          {a.outcome && <p style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--good-500)', marginTop: 4 }}><Check size={12} />{a.outcome}</p>}
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
                          <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 10px', borderRadius: 20, background: statusConfig[a.status].bg, color: statusConfig[a.status].color }}>
                            {statusConfig[a.status].label}
                          </span>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {a.status === ActivityStatus.Pending && <>
                              <Button size="sm" variant="success" onClick={() => { setOutcomeModal(a.id); setOutcome('') }} icon={<Check size={13} />}>Done</Button>
                              <Button size="sm" variant="secondary" onClick={() => { if (confirm('Cancel this activity?')) cancelMut.mutate(a.id) }}>Cancel</Button>
                            </>}
                            <Button size="sm" variant="ghost" onClick={() => { if (confirm('Delete?')) deleteMut.mutate(a.id) }} icon={<Trash2 size={14} />} />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
                <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />
              </>
        }
      </Card>

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Log New Activity">
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Select label="Activity Type" value={form.type} onChange={e => setForm(f => ({ ...f, type: +e.target.value as ActivityType }))}>
            {Object.entries(activityTypeConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
          <Input label="Title *" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          <Select label="Linked Contact *" value={form.contactId} onChange={e => setForm(f => ({ ...f, contactId: e.target.value }))}>
            <option value="">Select contact…</option>
            {contacts?.items.map(c => <option key={c.id} value={c.id}>{c.fullName}</option>)}
          </Select>
          <Textarea label="Description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Input label="Due Date" type="datetime-local" value={form.dueDate} onChange={e => setForm(f => ({ ...f, dueDate: e.target.value }))} />
            <Input label="Reminder At" type="datetime-local" value={form.reminderAt} onChange={e => setForm(f => ({ ...f, reminderAt: e.target.value }))} />
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Activity</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!outcomeModal} onClose={() => setOutcomeModal(null)} title="Complete Activity">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Textarea label="Outcome (optional)" value={outcome} onChange={e => setOutcome(e.target.value)} placeholder="What was the result?" rows={3} />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button variant="secondary" onClick={() => setOutcomeModal(null)}>Cancel</Button>
            <Button variant="success" onClick={() => completeMut.mutate({ id: outcomeModal!, outcome: outcome || undefined })}>Mark Complete</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
