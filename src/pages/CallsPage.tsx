import { useEffect, useRef, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { PhoneCall, PhoneOff, Plug, Delete } from 'lucide-react'
import { callsApi } from '../api'
import { Card, Button, Input, EmptyState, Badge } from '../components/ui'
import { CallStatus, CallDirection } from '../types'
import { fmt } from '../utils'
import toast from 'react-hot-toast'

// Twilio's Voice JS SDK is loaded globally via <script> in index.html (see the
// design skill's guidance to keep third-party SDKs out of the bundler when
// they're only needed on one page). `Twilio` is attached to window.
declare global {
  interface Window { Twilio: any }
}

const statusMeta: Record<CallStatus, { label: string; color: string }> = {
  [CallStatus.Queued]: { label: 'Queued', color: 'var(--ink-600)' },
  [CallStatus.Ringing]: { label: 'Ringing', color: 'var(--warn-500)' },
  [CallStatus.InProgress]: { label: 'In progress', color: 'var(--signal-500)' },
  [CallStatus.Completed]: { label: 'Completed', color: 'var(--good-500)' },
  [CallStatus.Busy]: { label: 'Busy', color: 'var(--bad-500)' },
  [CallStatus.Failed]: { label: 'Failed', color: 'var(--bad-500)' },
  [CallStatus.NoAnswer]: { label: 'No answer', color: 'var(--bad-500)' },
  [CallStatus.Canceled]: { label: 'Canceled', color: 'var(--ink-600)' },
}

export default function CallsPage() {
  const qc = useQueryClient()
  const [toNumber, setToNumber] = useState('')
  const [agentNumber, setAgentNumber] = useState('')
  const [deviceReady, setDeviceReady] = useState(false)
  const [inCall, setInCall] = useState(false)
  const deviceRef = useRef<any>(null)
  const activeCallRef = useRef<any>(null)

  const { data: configured } = useQuery({ queryKey: ['calls-configured'], queryFn: callsApi.isConfigured })
  const { data: history } = useQuery({ queryKey: ['call-history'], queryFn: () => callsApi.getHistory({ pageSize: 30 }) })

  useEffect(() => {
    if (!configured?.configured || !window.Twilio) return
    let cancelled = false
    ;(async () => {
      try {
        const { token } = await callsApi.getVoiceToken()
        if (cancelled) return
        const device = new window.Twilio.Device(token, { logLevel: 'error' })
        device.on('registered', () => setDeviceReady(true))
        device.on('error', (e: any) => toast.error(`Calling error: ${e.message}`))
        device.register()
        deviceRef.current = device
      } catch {
        toast.error('Could not initialize the browser dialer')
      }
    })()
    return () => { cancelled = true; deviceRef.current?.destroy() }
  }, [configured?.configured])

  const browserCall = async () => {
    if (!deviceRef.current || !toNumber.trim()) return
    try {
      const call = await deviceRef.current.connect({ params: { To: toNumber.trim() } })
      activeCallRef.current = call
      setInCall(true)
      call.on('disconnect', () => { setInCall(false); qc.invalidateQueries({ queryKey: ['call-history'] }) })
    } catch {
      toast.error('Could not place the call')
    }
  }

  const hangUp = () => { activeCallRef.current?.disconnect(); setInCall(false) }

  const clickToCallMut = useMutation({
    mutationFn: () => callsApi.clickToCall({ toNumber: toNumber.trim(), agentPhoneNumber: agentNumber.trim() }),
    onSuccess: () => { toast.success('Ringing your phone now — pick up to connect'); qc.invalidateQueries({ queryKey: ['call-history'] }) },
    onError: () => toast.error('Could not start the call'),
  })

  if (!configured?.configured) {
    return (
      <EmptyState icon={PhoneCall} title="Calling isn't set up yet"
        description="Add your Twilio credentials in Integrations to start making and receiving calls."
        action={<Link to="/integrations"><Button icon={<Plug size={14} />}>Go to Integrations</Button></Link>} />
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <h1 style={{ fontSize: 22, fontWeight: 700 }}>Calls</h1>
        <p style={{ fontSize: 13.5, color: 'var(--ink-600)' }}>
          Call from your browser, or have Twilio ring your phone and bridge the call.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>
        <Card style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input label="Number to call" placeholder="+15551234567" value={toNumber} onChange={e => setToNumber(e.target.value)} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-600)' }}>Call from your browser</span>
            {!inCall ? (
              <Button onClick={browserCall} disabled={!deviceReady || !toNumber.trim()} icon={<PhoneCall size={15} />}>
                {deviceReady ? 'Call in browser' : 'Connecting…'}
              </Button>
            ) : (
              <Button variant="danger" onClick={hangUp} icon={<PhoneOff size={15} />}>Hang up</Button>
            )}
          </div>

          <div style={{ height: 1, background: 'var(--line)' }} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-600)' }}>Or ring my phone instead</span>
            <Input placeholder="Your phone number, e.g. +15559876543" value={agentNumber} onChange={e => setAgentNumber(e.target.value)} />
            <Button variant="secondary" onClick={() => clickToCallMut.mutate()} loading={clickToCallMut.isPending}
              disabled={!toNumber.trim() || !agentNumber.trim()} icon={<Delete size={15} style={{ transform: 'rotate(135deg)' }} />}>
              Call my phone, then connect
            </Button>
          </div>
        </Card>

        <Card style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
            <h2 style={{ fontSize: 14, fontWeight: 700 }}>Recent calls</h2>
          </div>
          {!history?.length ? (
            <div style={{ padding: 30, textAlign: 'center', fontSize: 13, color: 'var(--ink-600)' }}>No calls yet</div>
          ) : (
            <div>
              {history.map(call => (
                <div key={call.id} className="row-hover" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderBottom: '1px solid var(--line)' }}>
                  <div style={{ width: 32, height: 32, borderRadius: '50%', background: call.direction === CallDirection.Outbound ? 'var(--signal-100)' : 'var(--good-100)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <PhoneCall size={14} color={call.direction === CallDirection.Outbound ? 'var(--signal-500)' : 'var(--good-500)'} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <p className="text-mono" style={{ fontSize: 13.5, fontWeight: 600 }}>{call.toNumber}</p>
                    <p style={{ fontSize: 11.5, color: 'var(--ink-600)' }}>{fmt.datetime(call.createdAt)} · {fmt.duration(call.durationSeconds)}</p>
                  </div>
                  <Badge label={statusMeta[call.status].label} color={statusMeta[call.status].color} bg={statusMeta[call.status].color + '16'} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
