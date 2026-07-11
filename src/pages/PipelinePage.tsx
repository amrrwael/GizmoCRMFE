import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { DragDropContext, Droppable, Draggable, DropResult } from '@hello-pangea/dnd'
import { Plus, X } from 'lucide-react'
import { dealsApi, contactsApi, usersApi } from '../api'
import { DealStage, DealDto, UserRole } from '../types'
import { useAuthStore } from '../store/authStore'
import { Button, Modal, Input, Textarea, Select, Avatar, Spinner } from '../components/ui'
import { fmt, stageConfig, extractApiError } from '../utils'
import toast from 'react-hot-toast'

const STAGE_ORDER: DealStage[] = [DealStage.Lead, DealStage.Qualified, DealStage.Proposal, DealStage.Negotiation, DealStage.Won, DealStage.Lost]

const STAGE_KEYS: Record<DealStage, string> = {
  [DealStage.Lead]:'lead', [DealStage.Qualified]:'qualified', [DealStage.Proposal]:'proposal',
  [DealStage.Negotiation]:'negotiation', [DealStage.Won]:'won', [DealStage.Lost]:'lost',
}

const EMPTY_FORM = { title:'', value:'', contactId:'', ownerId:'', expectedCloseDate:'', description:'' }

export default function PipelinePage() {
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)
  const [showModal, setShowModal] = useState(false)
  const [showLostModal, setShowLostModal] = useState(false)
  const [pendingMove, setPendingMove] = useState<{ id:string; stage:DealStage }|null>(null)
  const [lostReason, setLostReason] = useState('')
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [selectedDeal, setSelectedDeal] = useState<DealDto|null>(null)

  const { data: board, isLoading } = useQuery({ queryKey: ['kanban'], queryFn: dealsApi.getKanban, refetchInterval: 20000 })
  const { data: contacts } = useQuery({ queryKey: ['contacts','all'], queryFn: () => contactsApi.getAll({ pageSize: 200 }) })
  const { data: users } = useQuery({ queryKey: ['users'], queryFn: usersApi.getAll, enabled: user?.role !== UserRole.Sales })

  const moveMut = useMutation({
    mutationFn: ({ id, stage, lostReason }: { id:string; stage:DealStage; lostReason?:string }) =>
      dealsApi.moveStage(id, stage, lostReason),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kanban'] }); toast.success('Deal moved') },
    onError: (e) => toast.error(extractApiError(e)),
  })

  const createMut = useMutation({
    mutationFn: dealsApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kanban'] }); toast.success('Deal created'); setShowModal(false) },
    onError: (e) => { setFormError(extractApiError(e)) },
  })

  const deleteMut = useMutation({
    mutationFn: dealsApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['kanban'] }); toast.success('Deal deleted') },
  })

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return
    const destStage = +result.destination.droppableId as DealStage
    const srcStage = +result.source.droppableId as DealStage
    if (destStage === srcStage && result.destination.index === result.source.index) return
    const dealId = result.draggableId
    if (destStage === DealStage.Lost) {
      setPendingMove({ id: dealId, stage: DealStage.Lost })
      setShowLostModal(true)
    } else {
      moveMut.mutate({ id: dealId, stage: destStage })
    }
  }

  const handleLostConfirm = () => {
    if (!pendingMove || !lostReason.trim()) return
    moveMut.mutate({ id: pendingMove.id, stage: DealStage.Lost, lostReason })
    setShowLostModal(false); setLostReason(''); setPendingMove(null)
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setFormError('')
    try {
      await createMut.mutateAsync({ title:form.title, value:+form.value, contactId:form.contactId, ownerId:form.ownerId||undefined, expectedCloseDate:form.expectedCloseDate||undefined, description:form.description||undefined })
    } finally { setSaving(false) }
  }

  if (isLoading) return <div style={{ display:'flex', justifyContent:'center', padding:80 }}><Spinner size={40}/></div>
  if (!board) return null

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20, height:'100%' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Sales Pipeline</h1>
          <p style={{ color:'var(--ink-600)', fontSize:14 }}>Drag deals between stages to update their status</p>
        </div>
        <Button onClick={()=>{ setForm(EMPTY_FORM); setFormError(''); setShowModal(true) }} icon={<Plus size={15} />}>New Deal</Button>
      </div>

      {/* Pipeline totals bar */}
      <div style={{ display:'flex', gap:8, overflowX:'auto', paddingBottom:4 }}>
        {STAGE_ORDER.map(stage => {
          const key = STAGE_KEYS[stage] as keyof typeof board
          const col = board[key]
          const cfg = stageConfig[stage]
          return (
            <div key={stage} style={{ background:cfg.bg, borderRadius:8, padding:'8px 14px', flexShrink:0, border:`1px solid ${cfg.color}22` }}>
              <p style={{ fontSize:11, fontWeight:700, color:cfg.color, textTransform:'uppercase' }}>{cfg.label}</p>
              <p style={{ fontSize:15, fontWeight:700, color:'var(--ink-950)' }}>{fmt.currency(col.totalValue)}</p>
              <p style={{ fontSize:11, color:'var(--ink-600)' }}>{col.count} deal{col.count!==1?'s':''}</p>
            </div>
          )
        })}
      </div>

      {/* Kanban Board */}
      <DragDropContext onDragEnd={onDragEnd}>
        <div style={{ display:'flex', gap:12, overflowX:'auto', paddingBottom:8, flex:1 }}>
          {STAGE_ORDER.map(stage => {
            const key = STAGE_KEYS[stage] as keyof typeof board
            const col = board[key]
            const cfg = stageConfig[stage]
            return (
              <div key={stage} style={{ minWidth:240, width:240, flexShrink:0, display:'flex', flexDirection:'column', gap:8 }}>
                {/* Column header */}
                <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 10px', background:cfg.bg, borderRadius:8, border:`1px solid ${cfg.color}33` }}>
                  <span style={{ fontSize:13, fontWeight:700, color:cfg.color }}>{cfg.label}</span>
                  <span style={{ fontSize:12, color:cfg.color, background:'var(--paper-0)', borderRadius:12, padding:'1px 8px', fontWeight:700 }}>{col.count}</span>
                </div>

                {/* Droppable column */}
                <Droppable droppableId={String(stage)}>
                  {(provided, snapshot) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.droppableProps}
                      style={{
                        flex:1, minHeight:120, padding:4, borderRadius:10, transition:'background .15s',
                        background: snapshot.isDraggingOver ? cfg.bg : 'transparent',
                        display:'flex', flexDirection:'column', gap:8,
                      }}
                    >
                      {col.deals.length === 0 && !snapshot.isDraggingOver && (
                        <div style={{ textAlign:'center', padding:'20px 8px', color:'#cbd5e1', fontSize:12, border:'2px dashed #e2e8f0', borderRadius:8 }}>
                          Drop deals here
                        </div>
                      )}

                      {col.deals.map((deal, index) => (
                        <Draggable key={deal.id} draggableId={deal.id} index={index}>
                          {(prov, snap) => (
                            <div
                              ref={prov.innerRef}
                              {...prov.draggableProps}
                              {...prov.dragHandleProps}
                              onClick={()=>setSelectedDeal(deal)}
                              style={{
                                background:'var(--paper-0)', borderRadius:10, padding:'12px 14px',
                                boxShadow: snap.isDragging ? '0 8px 24px rgba(0,0,0,.15)' : '0 1px 4px rgba(0,0,0,.06)',
                                border:'1px solid var(--line)', cursor:'grab', transition:'box-shadow .15s',
                                ...prov.draggableProps.style,
                              }}
                            >
                              <p style={{ fontSize:13, fontWeight:600, marginBottom:4, lineHeight:1.3 }}>{deal.title}</p>
                              <p style={{ fontSize:18, fontWeight:700, color:cfg.color, marginBottom:6 }}>{fmt.currency(deal.value)}</p>
                              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                                <Avatar name={deal.contactName} size={20}/>
                                <p style={{ fontSize:11, color:'var(--ink-600)', flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{deal.contactName}</p>
                              </div>
                              {deal.expectedCloseDate && (
                                <p style={{ fontSize:11, color:'var(--ink-300)', marginTop:4 }}>Close: {fmt.date(deal.expectedCloseDate)}</p>
                              )}
                              <div style={{ marginTop:6, height:3, background:'var(--paper-50)', borderRadius:2 }}>
                                <div style={{ height:'100%', width:`${deal.probability}%`, background:cfg.color, borderRadius:2, transition:'width .3s' }}/>
                              </div>
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>
                  )}
                </Droppable>
              </div>
            )
          })}
        </div>
      </DragDropContext>

      {/* Deal detail sidebar */}
      {selectedDeal && (
        <div onClick={()=>setSelectedDeal(null)} style={{ position:'fixed', inset:0, background:'rgba(0,0,0,.3)', zIndex:200 }}>
          <div onClick={e=>e.stopPropagation()} style={{ position:'absolute', right:0, top:0, bottom:0, width:380, background:'var(--paper-0)', boxShadow:'-8px 0 30px rgba(0,0,0,.12)', padding:24, overflowY:'auto' }}>
            <button onClick={()=>setSelectedDeal(null)} style={{ background:'none', border:'none', cursor:'pointer', float:'right', color:'var(--ink-600)', display:'flex' }} aria-label="Close"><X size={20} /></button>
            <h2 style={{ fontSize:18, fontWeight:700, marginBottom:4 }}>{selectedDeal.title}</h2>
            <p style={{ fontSize:24, fontWeight:700, color: stageConfig[selectedDeal.stage].color, marginBottom:16 }}>{fmt.currency(selectedDeal.value)}</p>

            <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:20 }}>
              <Row label="Stage" value={<span style={{ color:stageConfig[selectedDeal.stage].color, fontWeight:600 }}>{stageConfig[selectedDeal.stage].label}</span>}/>
              <Row label="Probability" value={`${selectedDeal.probability}%`}/>
              <Row label="Contact" value={selectedDeal.contactName}/>
              <Row label="Owner" value={selectedDeal.ownerName}/>
              <Row label="Close Date" value={fmt.date(selectedDeal.expectedCloseDate)}/>
              <Row label="Activities" value={selectedDeal.activityCount}/>
              <Row label="Created" value={fmt.date(selectedDeal.createdAt)}/>
            </div>

            {selectedDeal.description && (
              <div style={{ padding:'10px 12px', background:'var(--paper-50)', borderRadius:8, marginBottom:16 }}>
                <p style={{ fontSize:12, color:'var(--ink-300)', marginBottom:4 }}>DESCRIPTION</p>
                <p style={{ fontSize:13 }}>{selectedDeal.description}</p>
              </div>
            )}

            {selectedDeal.lostReason && (
              <div style={{ padding:'10px 12px', background:'var(--bad-100)', borderRadius:8, marginBottom:16 }}>
                <p style={{ fontSize:12, color:'var(--bad-500)', marginBottom:4 }}>LOST REASON</p>
                <p style={{ fontSize:13, color:'var(--bad-600)' }}>{selectedDeal.lostReason}</p>
              </div>
            )}

            {/* Progress bar */}
            <div style={{ marginBottom:16 }}>
              <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
                <span style={{ fontSize:12, color:'var(--ink-600)' }}>Win probability</span>
                <span style={{ fontSize:12, fontWeight:700 }}>{selectedDeal.probability}%</span>
              </div>
              <div style={{ height:6, background:'var(--paper-50)', borderRadius:3 }}>
                <div style={{ height:'100%', width:`${selectedDeal.probability}%`, background: stageConfig[selectedDeal.stage].color, borderRadius:3 }}/>
              </div>
            </div>

            {user?.role !== UserRole.Sales && (
              <Button variant="danger" size="sm" onClick={()=>{ if(confirm('Delete this deal?')) { deleteMut.mutate(selectedDeal.id); setSelectedDeal(null) }}}>Delete Deal</Button>
            )}
          </div>
        </div>
      )}

      {/* Create Deal Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title="New Deal">
        <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <Input label="Title *" value={form.title} onChange={e=>setForm(f=>({...f,title:e.target.value}))} required/>
          <Input label="Value ($) *" type="number" min="0" step="0.01" value={form.value} onChange={e=>setForm(f=>({...f,value:e.target.value}))} required/>
          <Select label="Contact *" value={form.contactId} onChange={e=>setForm(f=>({...f,contactId:e.target.value}))} required>
            <option value="">Select contact…</option>
            {contacts?.items.map(c=><option key={c.id} value={c.id}>{c.fullName} {c.company?`(${c.company})`:''}</option>)}
          </Select>
          {user?.role !== UserRole.Sales && (
            <Select label="Assign To" value={form.ownerId} onChange={e=>setForm(f=>({...f,ownerId:e.target.value}))}>
              <option value="">Assign to me</option>
              {users?.map(u=><option key={u.id} value={u.id}>{u.fullName}</option>)}
            </Select>
          )}
          <Input label="Expected Close Date" type="date" value={form.expectedCloseDate} onChange={e=>setForm(f=>({...f,expectedCloseDate:e.target.value}))}/>
          <Textarea label="Description" value={form.description} onChange={e=>setForm(f=>({...f,description:e.target.value}))} rows={2}/>
          {formError && <div style={{ color:'var(--bad-500)', fontSize:13, background:'var(--bad-100)', padding:'8px 12px', borderRadius:8 }}>{formError}</div>}
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
            <Button type="button" variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create Deal</Button>
          </div>
        </form>
      </Modal>

      {/* Lost Reason Modal */}
      <Modal open={showLostModal} onClose={()=>{setShowLostModal(false);setPendingMove(null)}} title="Mark Deal as Lost">
        <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <p style={{ fontSize:14, color:'var(--ink-600)' }}>Please provide a reason why this deal was lost. This helps improve your team's strategy.</p>
          <Textarea label="Lost Reason *" value={lostReason} onChange={e=>setLostReason(e.target.value)} placeholder="e.g. Budget constraints, went with competitor…" rows={3}/>
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
            <Button variant="secondary" onClick={()=>{setShowLostModal(false);setPendingMove(null)}}>Cancel</Button>
            <Button variant="danger" disabled={!lostReason.trim()} onClick={handleLostConfirm}>Mark as Lost</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
      <span style={{ fontSize:12, color:'var(--ink-300)', textTransform:'uppercase', fontWeight:600 }}>{label}</span>
      <span style={{ fontSize:13, fontWeight:500 }}>{value}</span>
    </div>
  )
}
