import React, { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Plus, Check, XCircle, CheckSquare, ScrollText, Briefcase, Send, Mail, PhoneCall } from 'lucide-react'
import { contactsApi, activitiesApi, telegramApi } from '../api'
import { ActivityType, ActivityStatus } from '../types'
import { Card, Avatar, Badge, Button, Modal, Input, Textarea, Select, Spinner, EmptyState } from '../components/ui'
import { fmt, activityTypeConfig, statusConfig } from '../utils'
import toast from 'react-hot-toast'

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [showActivityModal, setShowActivityModal] = useState(false)
  const [actForm, setActForm] = useState({ type: ActivityType.Call, title: '', description: '', dueDate: '' })
  const [saving, setSaving] = useState(false)
  const [tlPage, setTlPage] = useState(1)

  const { data: contact, isLoading } = useQuery({
    queryKey: ['contact', id],
    queryFn: () => contactsApi.getById(id!),
    enabled: !!id,
  })

  const { data: timeline } = useQuery({
    queryKey: ['timeline', id, tlPage],
    queryFn: () => contactsApi.getTimeline(id!, { page: tlPage, pageSize: 20 }),
    enabled: !!id,
  })

  const { data: activities } = useQuery({
    queryKey: ['activities', 'contact', id],
    queryFn: () => activitiesApi.getAll({ contactId: id!, pageSize: 50 }),
    enabled: !!id,
  })

  const { data: telegramStatus } = useQuery({
    queryKey: ['telegram-connected', id],
    queryFn: () => telegramApi.isConnected(id!),
    enabled: !!id,
  })

  const completeMut = useMutation({
    mutationFn: ({ aid, outcome }: { aid: string; outcome?: string }) => activitiesApi.complete(aid, outcome),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['activities', 'contact', id] }); qc.invalidateQueries({ queryKey: ['timeline', id] }); toast.success('Activity completed') },
  })

  const handleCreateActivity = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true)
    try {
      await activitiesApi.create({ ...actForm, contactId: id!, dueDate: actForm.dueDate || undefined })
      qc.invalidateQueries({ queryKey: ['activities', 'contact', id] })
      qc.invalidateQueries({ queryKey: ['timeline', id] })
      toast.success('Activity created')
      setShowActivityModal(false)
      setActForm({ type: ActivityType.Call, title: '', description: '', dueDate: '' })
    } catch { toast.error('Failed to create activity') }
    finally { setSaving(false) }
  }

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={40} /></div>
  if (!contact) return <EmptyState icon={XCircle} title="Contact not found" action={<Button onClick={() => navigate('/contacts')} icon={<ArrowLeft size={14} />}>Back</Button>} />

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <button onClick={() => navigate('/contacts')} style={{ background: 'none', border: 'none', color: 'var(--signal-500)', fontSize: 13.5, fontWeight: 600, cursor: 'pointer', textAlign: 'left', display: 'flex', alignItems: 'center', gap: 6 }}>
        <ArrowLeft size={14} /> Back to Contacts
      </button>

      <Card style={{ padding: 24 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 20, flexWrap: 'wrap' }}>
          <Avatar name={contact.fullName} size={72} url={contact.avatarUrl} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>{contact.fullName}</h1>
            <p style={{ color: 'var(--ink-600)', fontSize: 13.5, marginBottom: 8 }}>{contact.position} {contact.company ? `@ ${contact.company}` : ''}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {contact.tags.map(t => <Badge key={t} label={t} color="var(--signal-500)" bg="var(--signal-100)" />)}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {telegramStatus?.isConnected && (
              <Link to="/telegram"><Button variant="secondary" size="sm" icon={<Send size={13} />}>Message</Button></Link>
            )}
            <Link to={`/inbox?contactId=${contact.id}`}><Button variant="secondary" size="sm" icon={<Mail size={13} />}>Email</Button></Link>
            <Link to={`/calls?contactId=${contact.id}`}><Button variant="secondary" size="sm" icon={<PhoneCall size={13} />}>Call</Button></Link>
            <Button variant="secondary" size="sm" onClick={() => setShowActivityModal(true)} icon={<Plus size={14} />}>Log Activity</Button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16, marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--line)' }}>
          <Meta label="EMAIL" value={contact.email} accent />
          <Meta label="PHONE" value={contact.phone ?? '—'} />
          <Meta label="ASSIGNED TO" value={contact.assignedToName ?? 'Unassigned'} />
          <Meta label="DEALS" value={contact.dealCount} />
          <Meta label="ACTIVITIES" value={contact.activityCount} />
          <Meta label="ADDED" value={fmt.date(contact.createdAt)} />
        </div>

        {contact.notes && (
          <div style={{ marginTop: 16, padding: '12px 14px', background: 'var(--warn-100)', borderRadius: 8, border: '1px solid var(--warn-500)33' }}>
            <p style={{ fontSize: 11.5, color: 'var(--warn-600)', fontWeight: 700, marginBottom: 4, letterSpacing: '.03em' }}>NOTES</p>
            <p style={{ fontSize: 13.5, color: 'var(--ink-950)' }}>{contact.notes}</p>
          </div>
        )}
      </Card>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, alignItems: 'start' }}>
        <Card style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
            <h2 style={{ fontSize: 15, fontWeight: 700 }}>Activities</h2>
            <Button size="sm" onClick={() => setShowActivityModal(true)} icon={<Plus size={14} />}>Add</Button>
          </div>
          {!activities?.items.length
            ? <EmptyState icon={CheckSquare} title="No activities yet" />
            : <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {activities.items.map(a => {
                  const cfg = activityTypeConfig[a.type]
                  const TypeIcon = cfg.icon
                  return (
                    <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 12px', background: 'var(--paper-50)', borderRadius: 8 }}>
                      <TypeIcon size={17} color={cfg.color} style={{ flexShrink: 0, marginTop: 2 }} />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p style={{ fontSize: 13, fontWeight: 600 }}>{a.title}</p>
                        <p style={{ fontSize: 12, color: 'var(--ink-600)' }}>
                          {a.dueDate ? `Due ${fmt.dueDate(a.dueDate)}` : 'No due date'} · {a.assignedToName}
                        </p>
                        {a.isOverdue && <span style={{ fontSize: 11, color: 'var(--bad-500)', fontWeight: 700 }}>OVERDUE</span>}
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
                        <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 20, background: statusConfig[a.status].bg, color: statusConfig[a.status].color }}>
                          {statusConfig[a.status].label}
                        </span>
                        {a.status === ActivityStatus.Pending && (
                          <button onClick={() => completeMut.mutate({ aid: a.id })} style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: 11, color: 'var(--good-500)', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}>
                            <Check size={11} /> Complete
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
          }
        </Card>

        <Card style={{ padding: 20 }}>
          <h2 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Timeline</h2>
          {!timeline?.items.length
            ? <EmptyState icon={ScrollText} title="No timeline events yet" />
            : <div style={{ position: 'relative' }}>
                <div style={{ position: 'absolute', left: 15, top: 0, bottom: 0, width: 2, background: 'var(--line)' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
                  {timeline.items.map((item) => {
                    const isDeal = item.itemType === 'Deal'
                    const ItemIcon = isDeal ? Briefcase : activityTypeConfig[ActivityType.Call].icon
                    return (
                      <div key={item.id} style={{ display: 'flex', gap: 14, paddingBottom: 16, position: 'relative' }}>
                        <div style={{ width: 32, height: 32, borderRadius: '50%', background: isDeal ? 'var(--signal-500)' : 'var(--plum-500)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', flexShrink: 0, zIndex: 1 }}>
                          <ItemIcon size={14} />
                        </div>
                        <div style={{ flex: 1, paddingTop: 4 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <span style={{ fontSize: 11, fontWeight: 700, color: isDeal ? 'var(--signal-500)' : 'var(--plum-500)', textTransform: 'uppercase' }}>{item.itemType}</span>
                            <span style={{ fontSize: 11, color: 'var(--ink-300)' }}>{fmt.relativeTime(item.timestamp)}</span>
                          </div>
                          <p style={{ fontSize: 13, fontWeight: 600, marginTop: 2 }}>{item.title}</p>
                          {item.description && <p style={{ fontSize: 12, color: 'var(--ink-600)', marginTop: 2 }}>{item.description}</p>}
                          {item.actorName && <p style={{ fontSize: 11, color: 'var(--ink-300)', marginTop: 2 }}>by {item.actorName}</p>}
                        </div>
                      </div>
                    )
                  })}
                </div>
                {timeline.totalPages > 1 && (
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 8 }}>
                    {tlPage > 1 && <Button size="sm" variant="secondary" onClick={() => setTlPage(p => p - 1)}>Earlier</Button>}
                    {tlPage < timeline.totalPages && <Button size="sm" variant="secondary" onClick={() => setTlPage(p => p + 1)}>Later</Button>}
                  </div>
                )}
              </div>
          }
        </Card>
      </div>

      <Modal open={showActivityModal} onClose={() => setShowActivityModal(false)} title="Log Activity">
        <form onSubmit={handleCreateActivity} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Select label="Type" value={actForm.type} onChange={e => setActForm(f => ({ ...f, type: +e.target.value as ActivityType }))}>
            {Object.entries(activityTypeConfig).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
          </Select>
          <Input label="Title *" value={actForm.title} onChange={e => setActForm(f => ({ ...f, title: e.target.value }))} required />
          <Textarea label="Description" value={actForm.description} onChange={e => setActForm(f => ({ ...f, description: e.target.value }))} rows={2} />
          <Input label="Due Date" type="datetime-local" value={actForm.dueDate} onChange={e => setActForm(f => ({ ...f, dueDate: e.target.value }))} />
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
            <Button type="button" variant="secondary" onClick={() => setShowActivityModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Log Activity</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}

function Meta({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div>
      <p style={{ fontSize: 11.5, color: 'var(--ink-300)', marginBottom: 2, fontWeight: 700, letterSpacing: '.03em' }}>{label}</p>
      <p style={{ fontSize: 13.5, color: accent ? 'var(--signal-500)' : 'var(--ink-950)' }}>{value}</p>
    </div>
  )
}
