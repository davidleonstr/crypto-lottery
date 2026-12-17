import { useEffect, useState } from 'react'
import { Send } from 'lucide-react'
import { api, when } from '@/api'
import { Alert, Button, Card, Field, Table, Td } from '@/components/ui'

export default function Compose() {
  const [scope, setScope] = useState('all')
  const [emails, setEmails] = useState('')
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState([])
  const loadLog = () => api('/api/admin/emails').then((d) => setLog(d.emails)).catch(() => {})
  useEffect(() => { loadLog() }, [])

  const send = async (e) => {
    e.preventDefault()
    const who = scope === 'all' ? 'ALL verified users' : 'the listed addresses'
    if (!window.confirm(`Send this email to ${who}?`)) return
    setBusy(true); setError(''); setOk('')
    try {
      const list = emails.split(/[\s,;]+/).filter(Boolean)
      const d = await api('/api/admin/email', { method: 'POST', body: { scope, emails: list, subject, body } })
      setOk(d.message); setSubject(''); setBody(''); setTimeout(loadLog, 3000); loadLog()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Send email</h1>
      <Card className="p-4 sm:p-6">
        <form onSubmit={send} className="space-y-4">
          <Alert>{error}</Alert><Alert kind="success">{ok}</Alert>
          <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <label className="flex items-center gap-2"><input type="radio" className="accent-primary" checked={scope === 'all'} onChange={() => setScope('all')} />All verified users</label>
            <label className="flex items-center gap-2"><input type="radio" className="accent-primary" checked={scope === 'selected'} onChange={() => setScope('selected')} />Specific accounts</label>
          </fieldset>
          {scope === 'selected' && (
            <label className="block">
              <span className="block text-sm text-muted mb-1">Recipients</span>
              <textarea value={emails} onChange={(e) => setEmails(e.target.value)} required rows={3} placeholder="one@example.com, two@example.com"
                className="w-full p-3 border border-line focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
              <span className="text-xs text-muted">Separate addresses with commas, spaces or new lines.</span>
            </label>
          )}
          <Field label="Subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
          <label className="block">
            <span className="block text-sm text-muted mb-1">Message</span>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} required rows={8}
              className="w-full p-3 border border-line focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
          </label>
          <p className="text-xs text-muted">Each recipient gets an individual email. Gmail limits sending to about 500 messages per day on a free account.</p>
          <Button loading={busy}><Send size={16} />Send email</Button>
        </form>
      </Card>
      <div>
        <h2 className="text-lg mb-3">Sent messages</h2>
        <Table head={['Date', 'Subject', 'Audience', 'Recipients', 'Delivered', 'Failed']} empty={log.length ? null : 'Nothing sent yet.'}>
          {log.map((l) => <tr key={l.id}><Td className="whitespace-nowrap">{when(l.created_at)}</Td><Td>{l.subject}</Td><Td>{l.scope === 'all' ? 'All users' : 'Selected'}</Td><Td>{l.recipients}</Td><Td>{l.delivered}</Td><Td>{l.failed}</Td></tr>)}
        </Table>
      </div>
    </div>
  )
}
