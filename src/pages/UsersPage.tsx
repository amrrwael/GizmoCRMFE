import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { UserCog, Plus } from 'lucide-react'
import { usersApi, authApi } from '../api'
import { UserRole } from '../types'
import { useAuthStore } from '../store/authStore'
import { Button, Card, Avatar, Badge, Modal, Input, Select, EmptyState, Spinner } from '../components/ui'
import { fmt, roleConfig, extractApiError } from '../utils'
import toast from 'react-hot-toast'

const EMPTY_FORM = { email:'', password:'', firstName:'', lastName:'', role: UserRole.Sales }

export default function UsersPage() {
  const qc = useQueryClient()
  const currentUser = useAuthStore(s => s.user)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const { data: users, isLoading } = useQuery({ queryKey:['users'], queryFn: usersApi.getAll })

  const createMut = useMutation({
    mutationFn: authApi.register,
    onSuccess: () => { qc.invalidateQueries({ queryKey:['users'] }); toast.success('User created'); setShowModal(false) },
    onError: (e) => setFormError(extractApiError(e)),
  })

  const deactivateMut = useMutation({
    mutationFn: usersApi.deactivate,
    onSuccess: () => { qc.invalidateQueries({ queryKey:['users'] }); toast.success('User deactivated') },
    onError: (e) => toast.error(extractApiError(e)),
  })

  const activateMut = useMutation({
    mutationFn: usersApi.activate,
    onSuccess: () => { qc.invalidateQueries({ queryKey:['users'] }); toast.success('User activated') },
  })

  const roleMut = useMutation({
    mutationFn: ({ id, role }:{id:string;role:UserRole}) => usersApi.changeRole(id, role),
    onSuccess: () => { qc.invalidateQueries({ queryKey:['users'] }); toast.success('Role updated') },
    onError: (e) => toast.error(extractApiError(e)),
  })

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault(); setSaving(true); setFormError('')
    try { await createMut.mutateAsync(form) }
    finally { setSaving(false) }
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <h1 style={{ fontSize:24, fontWeight:700 }}>Team Members</h1>
          <p style={{ color:'var(--ink-600)', fontSize:14 }}>{users?.length ?? 0} users in your workspace</p>
        </div>
        {currentUser?.role === UserRole.Admin && (
          <Button onClick={()=>{ setForm(EMPTY_FORM); setFormError(''); setShowModal(true) }} icon={<Plus size={15} />}>Invite User</Button>
        )}
      </div>

      <Card>
        {isLoading
          ? <div style={{ display:'flex', justifyContent:'center', padding:60 }}><Spinner size={36}/></div>
          : !users?.length
            ? <EmptyState icon={UserCog} title="No users found"/>
            : <table style={{ width:'100%', borderCollapse:'collapse' }}>
                <thead>
                  <tr style={{ borderBottom:'2px solid var(--line)' }}>
                    {['User','Role','Status','Last Login',''].map(h=>(
                      <th key={h} style={{ padding:'12px 16px', textAlign:'left', fontSize:12, fontWeight:600, color:'var(--ink-600)' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id} style={{ borderBottom:'1px solid var(--line)' }}>
                      <td style={{ padding:'14px 16px' }}>
                        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                          <Avatar name={u.fullName} size={38}/>
                          <div>
                            <p style={{ fontSize:14, fontWeight:600 }}>{u.fullName} {u.id===currentUser?.id && <span style={{ fontSize:11, color:'var(--signal-500)' }}>(you)</span>}</p>
                            <p style={{ fontSize:12, color:'var(--ink-600)' }}>{u.email}</p>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding:'14px 16px' }}>
                        {currentUser?.role === UserRole.Admin && u.id !== currentUser.id
                          ? <select value={u.role} onChange={e=>roleMut.mutate({ id:u.id, role:+e.target.value as UserRole })}
                              style={{ padding:'4px 8px', fontSize:13, border:'1px solid var(--line)', borderRadius:6, background:'var(--paper-0)', color:roleConfig[u.role].color, fontWeight:600 }}>
                              {Object.entries(roleConfig).map(([k,v])=><option key={k} value={k}>{v.label}</option>)}
                            </select>
                          : <Badge label={roleConfig[u.role].label} color={roleConfig[u.role].color} bg={roleConfig[u.role].color+'18'}/>
                        }
                      </td>
                      <td style={{ padding:'14px 16px' }}>
                        <Badge label={u.isActive?'Active':'Inactive'} color={u.isActive?'var(--good-500)':'var(--bad-500)'} bg={u.isActive?'var(--good-100)':'var(--bad-100)'}/>
                      </td>
                      <td style={{ padding:'14px 16px', fontSize:13, color:'var(--ink-600)' }}>
                        {u.lastLoginAt ? fmt.relativeTime(u.lastLoginAt) : 'Never'}
                      </td>
                      <td style={{ padding:'14px 16px' }}>
                        {currentUser?.role === UserRole.Admin && u.id !== currentUser.id && (
                          u.isActive
                            ? <Button size="sm" variant="danger" onClick={()=>{ if(confirm(`Deactivate ${u.fullName}?`)) deactivateMut.mutate(u.id) }}>Deactivate</Button>
                            : <Button size="sm" variant="success" onClick={()=>activateMut.mutate(u.id)}>Reactivate</Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
        }
      </Card>

      {/* Invite Modal */}
      <Modal open={showModal} onClose={()=>setShowModal(false)} title="Invite Team Member">
        <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
            <Input label="First Name *" value={form.firstName} onChange={e=>setForm(f=>({...f,firstName:e.target.value}))} required/>
            <Input label="Last Name *" value={form.lastName} onChange={e=>setForm(f=>({...f,lastName:e.target.value}))} required/>
          </div>
          <Input label="Email *" type="email" value={form.email} onChange={e=>setForm(f=>({...f,email:e.target.value}))} required/>
          <Input label="Password *" type="password" value={form.password} onChange={e=>setForm(f=>({...f,password:e.target.value}))} placeholder="Min 8 chars, 1 uppercase, 1 digit" required/>
          <Select label="Role" value={form.role} onChange={e=>setForm(f=>({...f,role:+e.target.value as UserRole}))}>
            <option value={UserRole.Sales}>Sales</option>
            <option value={UserRole.Manager}>Manager</option>
            <option value={UserRole.Admin}>Admin</option>
          </Select>
          {formError && <div style={{ color:'var(--bad-500)', fontSize:13, background:'var(--bad-100)', padding:'8px 12px', borderRadius:8 }}>{formError}</div>}
          <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
            <Button type="button" variant="secondary" onClick={()=>setShowModal(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Create User</Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
