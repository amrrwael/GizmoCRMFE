import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Users, Plus } from 'lucide-react'
import { contactsApi } from '../api'
import { useAuthStore } from '../store/authStore'
import { UserRole } from '../types'
import { Button, Card, SearchBar, Badge, Avatar, Pagination, Modal, Input, Textarea, EmptyState, Spinner } from '../components/ui'
import { fmt, extractApiError } from '../utils'
import toast from 'react-hot-toast'

const EMPTY_FORM = { firstName:'', lastName:'', email:'', phone:'', company:'', position:'', notes:'', tags:'' }

export default function ContactsPage() {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const user = useAuthStore(s => s.user)

  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [tagFilter, setTagFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editContact, setEditContact] = useState<null | { id: string } & typeof EMPTY_FORM>(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['contacts', page, search, tagFilter],
    queryFn: () => contactsApi.getAll({ page, pageSize: 20, search: search || undefined, tag: tagFilter || undefined }),
    placeholderData: prev => prev,
  })



  const deleteMut = useMutation({
    mutationFn: contactsApi.delete,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); toast.success('Contact deleted') },
    onError: (e) => toast.error(extractApiError(e)),
  })

  const openCreate = () => { setEditContact(null); setForm(EMPTY_FORM); setFormError(''); setShowModal(true) }
  const openEdit = (c: NonNullable<typeof data>['items'][0]) => {
    setEditContact({ id: c.id, ...EMPTY_FORM })
    setForm({ firstName: c.firstName, lastName: c.lastName, email: c.email, phone: c.phone??'', company: c.company??'', position: c.position??'', notes: c.notes??'', tags: c.tags.join(', ') })
    setFormError('')
    setShowModal(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true); setFormError('')
    const payload = { ...form, phone: form.phone||undefined, company: form.company||undefined, position: form.position||undefined, notes: form.notes||undefined, tags: form.tags ? form.tags.split(',').map(t=>t.trim()).filter(Boolean) : [] }
    try {
      if (editContact) { await contactsApi.update(editContact.id, payload); toast.success('Contact updated') }
      else { await contactsApi.create(payload); toast.success('Contact created') }
      qc.invalidateQueries({ queryKey: ['contacts'] })
      setShowModal(false)
    } catch(err) { setFormError(extractApiError(err)) }
    finally { setSaving(false) }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Contacts</h1>
          <p style={{ color:'var(--ink-600)', fontSize:14 }}>{data?.totalCount ?? 0} total contacts</p>
        </div>
        <Button onClick={openCreate} icon={<Plus size={15} />}>New Contact</Button>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
        <SearchBar value={search} onChange={v=>{setSearch(v);setPage(1)}} placeholder="Search name, email, company…"/>
        <input value={tagFilter} onChange={e=>{setTagFilter(e.target.value);setPage(1)}} placeholder="Filter by tag…"
          style={{ padding:'8px 12px', fontSize:14, border:'1px solid var(--line)', borderRadius:8, outline:'none', background:'var(--paper-50)', width:180 }}/>
      </div>

      {/* Table */}
      <Card>
        {isLoading
          ? <div style={{ display:'flex', justifyContent:'center', padding:60 }}><Spinner size={36}/></div>
          : !data?.items.length
            ? <EmptyState icon={Users} title="No contacts found" description="Try a different search or create a new contact." action={<Button onClick={openCreate}>Create Contact</Button>}/>
            : <>
                <table style={{ width:'100%', borderCollapse:'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom:'2px solid var(--line)' }}>
                      {['Contact','Company','Email','Tags','Deals','Assigned To','Created',''].map(h=>(
                        <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:12, fontWeight:600, color:'var(--ink-600)', whiteSpace:'nowrap' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.items.map(c => (
                      <tr key={c.id} onClick={()=>navigate(`/contacts/${c.id}`)} style={{ borderBottom:'1px solid var(--line)', cursor:'pointer', transition:'background .1s' }}
                        onMouseEnter={e=>(e.currentTarget.style.background='var(--paper-50)')}
                        onMouseLeave={e=>(e.currentTarget.style.background='')}>
                        <td style={{ padding:'12px 16px' }}>
                          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                            <Avatar name={c.fullName} size={34} url={c.avatarUrl}/>
                            <div>
                              <p style={{ fontWeight:600, fontSize:14 }}>{c.fullName}</p>
                              <p style={{ fontSize:12, color:'var(--ink-600)' }}>{c.position}</p>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:14 }}>{c.company ?? '—'}</td>
                        <td style={{ padding:'12px 16px', fontSize:13, color:'var(--signal-500)' }}>{c.email}</td>
                        <td style={{ padding:'12px 16px' }}>
                          <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
                            {c.tags.slice(0,2).map(t=><Badge key={t} label={t} color="var(--signal-500)" bg="var(--signal-100)"/>)}
                            {c.tags.length>2 && <Badge label={`+${c.tags.length-2}`} color="var(--ink-600)" bg="var(--paper-50)"/>}
                          </div>
                        </td>
                        <td style={{ padding:'12px 16px', fontSize:14, textAlign:'center' }}>{c.dealCount}</td>
                        <td style={{ padding:'12px 16px', fontSize:13, color:'var(--ink-600)' }}>{c.assignedToName ?? '—'}</td>
                        <td style={{ padding:'12px 16px', fontSize:12, color:'var(--ink-300)' }}>{fmt.date(c.createdAt)}</td>
                        <td style={{ padding:'12px 16px' }} onClick={e=>e.stopPropagation()}>
                          <div style={{ display:'flex', gap:6 }}>
                            <Button size="sm" variant="secondary" onClick={()=>openEdit(c)}>Edit</Button>
                            {user?.role !== UserRole.Sales && (
                              <Button size="sm" variant="danger" onClick={()=>{ if(confirm('Delete this contact?')) deleteMut.mutate(c.id) }}>Del</Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage}/>
              </>
        }
      </Card>

      {/* Create / Edit Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title={editContact ? 'Edit Contact' : 'New Contact'} width={560}>
        <form onSubmit={handleSave} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Input label="First Name *" value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} required/>
            <Input label="Last Name *"  value={form.lastName}  onChange={e=>setForm(f=>({...f,lastName:e.target.value}))}  required/>
          </div>
          <Input label="Email *" type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} required/>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Input label="Phone" value={form.phone} onChange={e=>setForm(f=>({...f,phone:e.target.value}))}/>
            <Input label="Company" value={form.company} onChange={e=>setForm(f=>({...f,company:e.target.value}))}/>
          </div>
          <Input label="Position / Title" value={form.position} onChange={e=>setForm(f=>({...f,position:e.target.value}))}/>
          <Input label="Tags (comma separated)" value={form.tags} onChange={e=>setForm(f=>({...f,tags:e.target.value}))} placeholder="enterprise, hot-lead, vip"/>
          <Textarea label="Notes" value={form.notes} onChange={e=>setForm(f=>({...f,notes:e.target.value}))} rows={3}/>
          {formError && <div style={{ color:'var(--bad-500)', fontSize:13, background:'var(--bad-100)', padding:'8px 12px', borderRadius:8 }}>{formError}</div>}
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end', paddingTop:4 }}>
            <Button type="button" variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>{editContact ? 'Save Changes' : 'Create Contact'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
