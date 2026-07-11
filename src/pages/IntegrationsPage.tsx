import React, { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Send, Mail, PhoneCall, ExternalLink, CheckCircle2 } from 'lucide-react'
import { Card, Button, Input, LiveDot } from '../components/ui'
import { settingsApi, gmailApi, telegramApi } from '../api'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import toast from 'react-hot-toast'

export default function IntegrationsPage() {
  const qc = useQueryClient()
  const [params, setParams] = useSearchParams()

  const { data: status } = useQuery({ queryKey: ['integration-status'], queryFn: settingsApi.getStatus })

  useEffect(() => {
    const gmailResult = params.get('gmail')
    if (gmailResult === 'connected') {
      toast.success('Gmail connected')
      qc.invalidateQueries({ queryKey: ['integration-status'] })
      qc.invalidateQueries({ queryKey: ['gmail-accounts'] })
      setParams({}, { replace: true })
    } else if (gmailResult === 'error') {
      toast.error(`Gmail connection failed: ${params.get('reason') ?? 'unknown error'}`)
      setParams({}, { replace: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Integrations</h1>
        <p style={{ color: 'var(--ink-600)', fontSize: 13.5, marginTop: 2 }}>
          Connect Telegram, Gmail, and calling — all from here, no code or config files needed.
        </p>
      </div>

      <TelegramSetup connected={status?.telegram ?? false} />
      <GmailSetup connected={status?.gmail ?? false} />
      <CallsSetup connected={status?.calls ?? false} />
    </div>
  )
}

function SectionHeader({ icon: Icon, color, name, description, connected }: {
  icon: typeof Send; color: string; name: string; description: string; connected: boolean
}) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '18px 22px', borderBottom: '1px solid var(--line)' }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: color + '16', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={20} color={color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <h2 style={{ fontSize: 15.5, fontWeight: 700 }}>{name}</h2>
        </div>
        <p style={{ fontSize: 12.5, color: 'var(--ink-600)', marginTop: 2 }}>{description}</p>
      </div>
      <LiveDot connected={connected} />
    </div>
  )
}

// ── Telegram ────────────────────────────────────────────────────────────────

function TelegramSetup({ connected }: { connected: boolean }) {
  const qc = useQueryClient()
  const [botToken, setBotToken] = useState('')
  const [saving, setSaving] = useState(false)
  const [activating, setActivating] = useState(false)

  const { data: existing } = useQuery({
    queryKey: ['telegram-settings'], queryFn: () => settingsApi.getCategory('Telegram'),
  })

  const handleSave = async () => {
    if (!botToken.trim()) { toast.error('Paste your bot token first'); return }
    setSaving(true)
    try {
      await settingsApi.save('Telegram', { BotToken: botToken.trim() })
      toast.success('Telegram bot token saved')
      setBotToken('')
      qc.invalidateQueries({ queryKey: ['integration-status'] })
      qc.invalidateQueries({ queryKey: ['telegram-settings'] })
    } catch {
      toast.error('Could not save — check the token and try again')
    } finally { setSaving(false) }
  }

  const handleActivateWebhook = async () => {
    setActivating(true)
    try {
      const webhookUrl = `${window.location.origin}/api/telegram-webhook`
      await telegramApi.setWebhook(webhookUrl)
      toast.success('Telegram webhook activated — your bot can now receive messages')
    } catch {
      toast.error('Could not activate the webhook. Make sure your site is reachable from the internet (Telegram cannot call localhost).')
    } finally { setActivating(false) }
  }

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <SectionHeader icon={Send} color="#0088CC" name="Telegram" connected={connected}
        description="Chat with contacts on Telegram straight from the Telegram inbox." />
      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <Input
              label={existing?.BotToken ? `Bot token (currently ${existing.BotToken})` : 'Bot token'}
              type="password"
              placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
              value={botToken}
              onChange={e => setBotToken(e.target.value)}
            />
          </div>
          <Button onClick={handleSave} loading={saving}>Save token</Button>
          {connected && <Button variant="secondary" onClick={handleActivateWebhook} loading={activating}>Activate webhook</Button>}
        </div>

        <ol style={{ fontSize: 12.5, color: 'var(--ink-600)', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Open Telegram and message <strong>@BotFather</strong></li>
          <li>Send <code style={{ background: 'var(--paper-50)', padding: '1px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)' }}>/newbot</code> and follow the prompts to create your bot</li>
          <li>Copy the token BotFather gives you and paste it above, then click <strong>Save token</strong></li>
          <li>Click <strong>Activate webhook</strong> so incoming messages reach the CRM automatically (your site needs a public HTTPS address for this step)</li>
          <li>Open the <strong>Telegram</strong> tab in the sidebar to start chatting with contacts</li>
        </ol>
      </div>
    </Card>
  )
}

// ── Gmail ───────────────────────────────────────────────────────────────────

function GmailSetup({ connected }: { connected: boolean }) {
  const qc = useQueryClient()
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [saving, setSaving] = useState(false)
  const [connecting, setConnecting] = useState(false)

  const { data: existing } = useQuery({ queryKey: ['gmail-settings'], queryFn: () => settingsApi.getCategory('Gmail') })
  const { data: accounts } = useQuery({ queryKey: ['gmail-accounts'], queryFn: gmailApi.getAccounts, enabled: connected })

  const redirectUri = `${window.location.origin}/api/gmail/callback`

  const handleSave = async () => {
    if (!clientId.trim() || !clientSecret.trim()) { toast.error('Enter both the Client ID and Client Secret'); return }
    setSaving(true)
    try {
      await settingsApi.save('Gmail', { ClientId: clientId.trim(), ClientSecret: clientSecret.trim() })
      toast.success('Gmail OAuth credentials saved')
      setClientId(''); setClientSecret('')
      qc.invalidateQueries({ queryKey: ['integration-status'] })
      qc.invalidateQueries({ queryKey: ['gmail-settings'] })
    } catch {
      toast.error('Could not save credentials')
    } finally { setSaving(false) }
  }

  const handleConnect = async () => {
    setConnecting(true)
    try {
      const { url } = await gmailApi.getConnectUrl()
      window.location.href = url
    } catch {
      toast.error('Save your Google OAuth credentials first')
      setConnecting(false)
    }
  }

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <SectionHeader icon={Mail} color="#EA4335" name="Gmail" connected={connected}
        description="Send and receive email with contacts without leaving the CRM." />
      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(260px,1fr))', gap: 14 }}>
          <Input label={existing?.ClientId ? `Client ID (currently ${existing.ClientId})` : 'Google OAuth Client ID'}
            placeholder="xxxxxxxx.apps.googleusercontent.com" value={clientId} onChange={e => setClientId(e.target.value)} />
          <Input label={existing?.ClientSecret ? `Client secret (currently ${existing.ClientSecret})` : 'Google OAuth Client secret'}
            type="password" placeholder="GOCSPX-…" value={clientSecret} onChange={e => setClientSecret(e.target.value)} />
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button onClick={handleSave} loading={saving}>Save credentials</Button>
          <Button variant="secondary" onClick={handleConnect} loading={connecting} icon={<ExternalLink size={14} />}>
            Connect a Gmail account
          </Button>
        </div>

        {accounts && accounts.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {accounts.map(a => (
              <div key={a.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, padding: '8px 12px', background: 'var(--paper-50)', borderRadius: 8 }}>
                <CheckCircle2 size={15} color="var(--good-500)" /> {a.emailAddress}
              </div>
            ))}
          </div>
        )}

        <ol style={{ fontSize: 12.5, color: 'var(--ink-600)', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Go to <strong>Google Cloud Console</strong> → APIs &amp; Services → Credentials</li>
          <li>Create an <strong>OAuth Client ID</strong> (type: Web application)</li>
          <li>Add this exact redirect URI: <code style={{ background: 'var(--paper-50)', padding: '1px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{redirectUri}</code></li>
          <li>Copy the Client ID and Client secret and paste them above, then click <strong>Save credentials</strong></li>
          <li>Click <strong>Connect a Gmail account</strong> and sign in with the mailbox you want to use</li>
        </ol>
      </div>
    </Card>
  )
}

// ── Calls (Twilio) ──────────────────────────────────────────────────────────

function CallsSetup({ connected }: { connected: boolean }) {
  const qc = useQueryClient()
  const [form, setForm] = useState({ AccountSid: '', AuthToken: '', ApiKeySid: '', ApiKeySecret: '', TwimlAppSid: '', FromNumber: '' })
  const [saving, setSaving] = useState(false)

  const { data: existing } = useQuery({ queryKey: ['twilio-settings'], queryFn: () => settingsApi.getCategory('Twilio') })

  const handleSave = async () => {
    const values = Object.fromEntries(Object.entries(form).filter(([, v]) => v.trim()))
    if (Object.keys(values).length === 0) { toast.error('Fill in at least one field'); return }
    setSaving(true)
    try {
      await settingsApi.save('Twilio', values)
      toast.success('Calling credentials saved')
      setForm({ AccountSid: '', AuthToken: '', ApiKeySid: '', ApiKeySecret: '', TwimlAppSid: '', FromNumber: '' })
      qc.invalidateQueries({ queryKey: ['integration-status'] })
      qc.invalidateQueries({ queryKey: ['twilio-settings'] })
    } catch {
      toast.error('Could not save credentials')
    } finally { setSaving(false) }
  }

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm(f => ({ ...f, [key]: e.target.value }))

  const voiceUrl = `${window.location.origin}/api/calls/twiml`
  const statusUrl = `${window.location.origin}/api/calls/status-callback`

  return (
    <Card style={{ padding: 0, overflow: 'hidden' }}>
      <SectionHeader icon={PhoneCall} color="#F22F46" name="Calls" connected={connected}
        description="Make and receive calls straight from the browser, powered by Twilio." />
      <div style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))', gap: 14 }}>
          <Input label={existing?.AccountSid ? `Account SID (currently ${existing.AccountSid})` : 'Account SID'} value={form.AccountSid} onChange={set('AccountSid')} placeholder="ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" />
          <Input label={existing?.AuthToken ? `Auth token (currently ${existing.AuthToken})` : 'Auth token'} type="password" value={form.AuthToken} onChange={set('AuthToken')} />
          <Input label={existing?.ApiKeySid ? `API key SID (currently ${existing.ApiKeySid})` : 'API key SID'} value={form.ApiKeySid} onChange={set('ApiKeySid')} placeholder="SKxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" />
          <Input label={existing?.ApiKeySecret ? `API key secret (currently ${existing.ApiKeySecret})` : 'API key secret'} type="password" value={form.ApiKeySecret} onChange={set('ApiKeySecret')} />
          <Input label={existing?.TwimlAppSid ? `TwiML App SID (currently ${existing.TwimlAppSid})` : 'TwiML App SID'} value={form.TwimlAppSid} onChange={set('TwimlAppSid')} placeholder="APxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" />
          <Input label={existing?.FromNumber ? `Caller ID number (currently ${existing.FromNumber})` : 'Caller ID phone number'} value={form.FromNumber} onChange={set('FromNumber')} placeholder="+15551234567" />
        </div>
        <div>
          <Button onClick={handleSave} loading={saving}>Save calling credentials</Button>
        </div>

        <ol style={{ fontSize: 12.5, color: 'var(--ink-600)', paddingLeft: 18, lineHeight: 1.9 }}>
          <li>Create a free <strong>Twilio</strong> account and buy a phone number (this is the only paid part — Twilio bills per minute/SMS)</li>
          <li>Copy your <strong>Account SID</strong> and <strong>Auth Token</strong> from the Twilio Console dashboard</li>
          <li>Under Account → API keys &amp; tokens, create a <strong>Standard API key</strong> — copy its SID and secret</li>
          <li>Under Voice → TwiML Apps, create an app with Voice request URL set to: <code style={{ background: 'var(--paper-50)', padding: '1px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{voiceUrl}</code></li>
          <li>Set its status callback to: <code style={{ background: 'var(--paper-50)', padding: '1px 6px', borderRadius: 4, fontFamily: 'var(--font-mono)', wordBreak: 'break-all' }}>{statusUrl}</code></li>
          <li>Paste all six values above and save — then open the <strong>Calls</strong> tab to start dialing</li>
        </ol>
      </div>
    </Card>
  )
}
