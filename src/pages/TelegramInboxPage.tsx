import { useEffect, useMemo, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Send, Search, Plug } from 'lucide-react'
import { Link } from 'react-router-dom'
import { telegramApi } from '../api'
import { Avatar, Spinner, EmptyState, Button } from '../components/ui'
import { fmt } from '../utils'
import toast from 'react-hot-toast'

export default function TelegramInboxPage() {
  const qc = useQueryClient()
  const [selectedContactId, setSelectedContactId] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [draft, setDraft] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)

  const { data: chats, isLoading } = useQuery({
    queryKey: ['telegram-chats'],
    queryFn: telegramApi.getChats,
    refetchInterval: 15000, // simple polling — good enough without a websocket layer
  })

  const activeChat = useMemo(() => chats?.find(c => c.contactId === selectedContactId), [chats, selectedContactId])

  const { data: messages, isLoading: loadingMessages } = useQuery({
    queryKey: ['telegram-messages', selectedContactId],
    queryFn: () => telegramApi.getMessages(selectedContactId!),
    enabled: !!selectedContactId,
    refetchInterval: 8000,
  })

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages])

  const sendMut = useMutation({
    mutationFn: () => telegramApi.send(selectedContactId!, draft.trim()),
    onSuccess: () => {
      setDraft('')
      qc.invalidateQueries({ queryKey: ['telegram-messages', selectedContactId] })
      qc.invalidateQueries({ queryKey: ['telegram-chats'] })
    },
    onError: () => toast.error('Could not send — is the contact still connected on Telegram?'),
  })

  const linkedChats = (chats ?? []).filter(c => c.contactId)
  const filtered = linkedChats.filter(c => {
    const name = c.contact?.fullName ?? `${c.firstName ?? ''} ${c.lastName ?? ''}`
    return name.toLowerCase().includes(search.toLowerCase())
  })

  if (isLoading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><Spinner size={32} /></div>

  if (linkedChats.length === 0) {
    return (
      <EmptyState
        icon={Send}
        title="No Telegram conversations yet"
        description="Connect your bot in Integrations, then link a contact to Telegram from their contact page to start chatting."
        action={<Link to="/integrations"><Button icon={<Plug size={14} />}>Go to Integrations</Button></Link>}
      />
    )
  }

  return (
    <div className="card" style={{ display: 'grid', gridTemplateColumns: '300px 1fr', height: 'calc(100vh - 130px)', overflow: 'hidden' }}>
      {/* Chat list */}
      <div style={{ borderRight: '1px solid var(--line)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: 14, borderBottom: '1px solid var(--line)' }}>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--ink-300)' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search conversations…"
              className="input" style={{ paddingLeft: 30, background: 'var(--paper-50)' }} />
          </div>
        </div>
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {filtered.map(chat => {
            const name = (chat.contact?.fullName ?? `${chat.firstName ?? ''} ${chat.lastName ?? ''}`.trim()) || 'Unknown'
            const isActive = chat.contactId === selectedContactId
            return (
              <button key={chat.id} onClick={() => setSelectedContactId(chat.contactId)}
                className="row-hover"
                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', border: 'none', background: isActive ? 'var(--signal-100)' : 'transparent', textAlign: 'left' }}>
                <Avatar name={name} size={38} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6 }}>
                    <span style={{ fontSize: 13.5, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                    {chat.lastMessageAt && <span className="text-mono" style={{ fontSize: 10.5, color: 'var(--ink-300)', flexShrink: 0 }}>{fmt.time(chat.lastMessageAt)}</span>}
                  </div>
                  {chat.unreadCount > 0 && (
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#fff', background: 'var(--signal-500)', borderRadius: 20, padding: '1px 7px' }}>{chat.unreadCount} new</span>
                  )}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {/* Thread */}
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {!activeChat ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--ink-300)', fontSize: 13.5 }}>
            Select a conversation
          </div>
        ) : (
          <>
            <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 10 }}>
              <Avatar name={activeChat.contact?.fullName ?? 'Unknown'} size={32} />
              <div>
                <p style={{ fontSize: 14, fontWeight: 700 }}>{activeChat.contact?.fullName}</p>
                <p style={{ fontSize: 11.5, color: 'var(--ink-600)' }}>@{activeChat.username ?? 'telegram user'}</p>
              </div>
            </div>

            <div className="thin-scroll" style={{ flex: 1, overflowY: 'auto', padding: 18, display: 'flex', flexDirection: 'column', gap: 10, background: 'var(--paper-50)' }}>
              {loadingMessages ? <Spinner /> : [...(messages ?? [])].reverse().map(m => (
                <div key={m.id} style={{ display: 'flex', justifyContent: m.isFromContact ? 'flex-start' : 'flex-end' }}>
                  <div style={{
                    maxWidth: '65%', padding: '9px 13px', borderRadius: 14,
                    background: m.isFromContact ? 'var(--paper-0)' : 'var(--signal-500)',
                    color: m.isFromContact ? 'var(--ink-950)' : '#fff',
                    border: m.isFromContact ? '1px solid var(--line)' : 'none',
                    fontSize: 13.5,
                  }}>
                    {m.content}
                    <div className="text-mono" style={{ fontSize: 10, opacity: .65, marginTop: 4, textAlign: 'right' }}>{fmt.time(m.createdAt)}</div>
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>

            <form onSubmit={e => { e.preventDefault(); if (draft.trim()) sendMut.mutate() }}
              style={{ padding: 14, borderTop: '1px solid var(--line)', display: 'flex', gap: 10 }}>
              <input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Type a message…" className="input" style={{ flex: 1 }} />
              <Button type="submit" loading={sendMut.isPending} icon={<Send size={14} />}>Send</Button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
