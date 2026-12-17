import { useEffect, useState } from 'react'
import { api, when } from '@/api'
import { Alert, Button, Card, Field, Table, Td } from '@/components/ui'

export default function Notify() {
  const empty = { scope: 'all', emails: '', title: '', body: '' }
  const [f, setF] = useState(empty)
  const [msg, setMsg] = useState({})
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState([])
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const load = () => api('/api/admin/notifications').then((d) => setLog(d.notifications)).catch((e) => setMsg({ error: e.message }))
  useEffect(() => { load() }, [])

  const send = async (e) => {
    e.preventDefault(); setBusy(true); setMsg({})
    try {
      const d = await api('/api/admin/notifications', { method: 'POST', body: { ...f, emails: f.emails.split(/[\s,;]+/).filter(Boolean) } })
      setMsg({ ok: d.message }); setF(empty); load()
    } catch (err) { setMsg({ error: err.message }) } finally { setBusy(false) }
  }
  const area = 'w-full p-3 border border-line focus:border-primary focus:outline-none'

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Send notification</h1>
      <Card className="p-4 sm:p-6">
        <form onSubmit={send} className="space-y-4">
          <Alert>{msg.error}</Alert><Alert kind="success">{msg.ok}</Alert>
          <select value={f.scope} onChange={set('scope')} aria-label="Audience" className="h-11 px-3 border border-line bg-white max-w-full">
            <option value="all">All verified users</option><option value="selected">Specific accounts</option>
          </select>
          {f.scope === 'selected' && <textarea required rows={2} value={f.emails} onChange={set('emails')} placeholder="one@example.com, two@example.com" aria-label="Recipients" className={area} />}
          <Field label="Title" required maxLength={120} value={f.title} onChange={set('title')} />
          <label className="block"><span className="block text-sm text-muted mb-1">Message</span>
            <textarea required rows={5} maxLength={2000} value={f.body} onChange={set('body')} className={area} /></label>
          <Button loading={busy}>Send notification</Button>
        </form>
      </Card>
      <Table head={['Date', 'Title', 'Recipients', 'Read']} empty={log.length ? null : 'Nothing sent yet.'}>
        {log.map((n) => <tr key={n.id}><Td>{when(n.created_at)}</Td><Td>{n.title}</Td><Td>{n.recipients}</Td><Td>{n.read}</Td></tr>)}
      </Table>
    </div>
  )
}
