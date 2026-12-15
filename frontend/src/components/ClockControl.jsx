import { useEffect, useState } from 'react'
import { api } from '@/api'
import { Alert, Button, Card, Field } from './ui'

// ISO timestamp -> the local value a datetime-local input expects
const toLocal = (iso) => { const d = new Date(iso); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16) }

export default function ClockControl() {
  const [title, setTitle] = useState('')
  const [at, setAt] = useState('')
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    api('/api/public/clock').then(({ clock }) => { if (clock) { setTitle(clock.title); setAt(toLocal(clock.target_at)) } }).catch((e) => setMsg({ error: e.message }))
  }, [])

  const run = async (method, body) => {
    setBusy(true); setMsg({})
    try {
      const d = await api('/api/admin/clock', { method, body })
      setMsg({ ok: d.message })
      if (method === 'DELETE') { setTitle(''); setAt('') }
      window.dispatchEvent(new Event('clock:changed'))
    } catch (e) { setMsg({ error: e.message }) } finally { setBusy(false) }
  }

  return (
    <Card className="p-6">
      <form onSubmit={(e) => { e.preventDefault(); run('PUT', { title, target_at: new Date(at).toISOString() }) }} className="space-y-3">
        <h2 className="text-lg">Event clock</h2>
        <Alert>{msg.error}</Alert><Alert kind="success">{msg.ok}</Alert>
        <Field label="Title" required maxLength={120} value={title} onChange={(e) => setTitle(e.target.value)} />
        <Field label="Date and time" type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} hint="In your local time zone. Visitors see it converted to theirs." />
        <div className="flex gap-3">
          <Button loading={busy}>Save clock</Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => run('DELETE')}>Remove clock</Button>
        </div>
      </form>
    </Card>
  )
}
