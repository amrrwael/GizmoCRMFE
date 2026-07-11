import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Mail, RefreshCw, Plug, Send, PenSquare } from 'lucide-react'
import { gmailApi } from '../api'
import { Avatar, Spinner, EmptyState, Button, Modal, Input, Textarea } from '../components/ui'
import { fmt } from '../utils'
import toast from 'react-hot-toast'

export default function GmailInboxPage() {
  const qc = useQueryClient()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [composeOpen, setComposeOpen] = useState(false)
  const [reply, setReply] = useState('')

  const { data: accounts } = useQuery({ queryKey: ['gmail-accounts'], queryFn: gmailApi.getAccounts })
  const primaryAccount = accounts?.[0]

  const { data: messages, isLoading } = useQuery({
    queryKey: ['gmail-messages'],
    queryFn: () => gmailApi.getMessages({ pageSize: 50 }),
    enabled: !!primaryAccount,
  })

  const selected = useMemo(() => messages?.find(m => m.id === selectedId), [messages, selectedId])

  const syncMut = useMutation({
    mutationFn: () => gmailApi.sync(primaryAccount!.id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gmail-messages'] }); toast.success('Inbox refreshed') },
    onError: () => toast.error('Sync failed — try reconnecting Gmail in Integrations'),
  })

  const replyMut = useMutation({
    mutationFn: () => gmailApi.send({
      accountId: primaryAccount!.id,
      to: selected!.fromAddress,
      subject: selected!.subject.startsWith('Re:') ? selected!.subject : `Re: ${selected!.subject}`,
      body: reply,
      contactId: selected!.contactId ?? undefined,
      threadId: selected!.gmailThreadId ?? undefined,
    }),
    onSuccess: () => { setReply(''); toast.success('Reply sent'); qc.invalidateQueries({ queryKey: ['gmail-messages'] }) },
    onError: () => toast.error('Could not send reply'),
  })

  if (!primaryAccount) {
    return (
      <EmptyState icon={Mail} title="No Gmail account connected"
        description="Connect Gmail in Integrations to send and receive email from the CRM."
        action={<Link to="/integrations"><Button icon={<Plug size={14} />}>Go to Integrations</Button></Link>} />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Email</h1>
          <p style={{ fontSize: 13, color: 'var(--ink-600)' }}>{primaryAccount.emailAddress}</p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button variant="secondary" onClick={() => syncMut.mutate()} loading={syncMut.isPending} icon={<RefreshCw size={14} />}>Refresh</Button>
          <Button onClick={() => setComposeOpen(true)} icon={<PenSquare size={14} />}>Compose</Button>
        </div>
      </div>

      <div className="card" style={{ display: 'grid', gridTemplateColumns: '360px 1fr', height: 'calc(100vh - 200px)', overflow: 'hidden' }}>
        <div style={{ borderRight: '1px solid var(--line)', overflowY: 'auto' }}>
          {isLoading ? <div style={{ padding: 40, textAlign: 'center' }}><Spinner /></div> :
            !messages?.length ? <div style={{ padding: 30, fontSize: 13, color: 'var(--ink-600)', textAlign: 'center' }}>No messages yet — click Refresh to sync your inbox.</div> :
            messages.map(m => (
              <button key={m.id} onClick={() => setSelectedId(m.id)} className="row-hover"
                style={{ width: '100%', textAlign: 'left', padding: '13px 16px', border: 'none', borderBottom: '1px solid var(--line)', background: selectedId === m.id ? 'var(--signal-100)' : (m.isRead ? 'transparent' : 'var(--paper-50)') }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  <span style={{ fontSize: 13, fontWeight: m.isRead ? 500 : 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {m.isFromContact ? m.fromAddress : m.toAddress}
                  </span>
                  <span className="text-mono" style={{ fontSize: 10.5, color: 'var(--ink-300)', flexShrink: 0 }}>{fmt.date(m.receivedAt)}</span>
                </div>
                <p style={{ fontSize: 12.5, fontWeight: m.isRead ? 400 : 700, margin: '3px 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.subject}</p>
                <p style={{ fontSize: 12, color: 'var(--ink-600)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.snippet}</p>
              </button>
            ))
          }
        </div>

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {!selected ? (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-300)', fontSize: 13.5 }}>Select a message</div>
          ) : (
            <>
              <div style={{ padding: '18px 22px', borderBottom: '1px solid var(--line)' }}>
                <h2 style={{ fontSize: 17, fontWeight: 700, marginBottom: 10 }}>{selected.subject}</h2>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar name={selected.fromAddress} size={32} />
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{selected.fromAddress}</p>
                    <p className="text-mono" style={{ fontSize: 11, color: 'var(--ink-600)' }}>{fmt.datetime(selected.receivedAt)}</p>
                  </div>
                </div>
              </div>
              <div style={{ flex: 1, overflowY: 'auto', padding: 22, fontSize: 14, whiteSpace: 'pre-wrap', lineHeight: 1.7 }}>
                {selected.bodyText || selected.snippet}
              </div>
              <div style={{ padding: 16, borderTop: '1px solid var(--line)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                <Textarea placeholder={`Reply to ${selected.fromAddress}…`} value={reply} onChange={e => setReply(e.target.value)} rows={3} />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button onClick={() => reply.trim() && replyMut.mutate()} loading={replyMut.isPending} icon={<Send size={14} />}>Send reply</Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <ComposeModal open={composeOpen} onClose={() => setComposeOpen(false)} accountId={primaryAccount.id} />
    </div>
  )
}

function ComposeModal({ open, onClose, accountId }: { open: boolean; onClose: () => void; accountId: string }) {
  const qc = useQueryClient()
  const [to, setTo] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')

  const sendMut = useMutation({
    mutationFn: () => gmailApi.send({ accountId, to, subject, body }),
    onSuccess: () => {
      toast.success('Email sent')
      setTo(''); setSubject(''); setBody('')
      qc.invalidateQueries({ queryKey: ['gmail-messages'] })
      onClose()
    },
    onError: () => toast.error('Could not send email'),
  })

  return (
    <Modal open={open} onClose={onClose} title="New email" width={560}>
      <form onSubmit={e => { e.preventDefault(); sendMut.mutate() }} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <Input label="To" type="email" required value={to} onChange={e => setTo(e.target.value)} placeholder="name@example.com" />
        <Input label="Subject" required value={subject} onChange={e => setSubject(e.target.value)} />
        <Textarea label="Message" required rows={8} value={body} onChange={e => setBody(e.target.value)} />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={sendMut.isPending}>Send</Button>
        </div>
      </form>
    </Modal>
  )
}
