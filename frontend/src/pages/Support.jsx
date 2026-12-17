import { useEffect, useState } from 'react'
import { api, when } from '../api'
import { Alert, Button, Card, Field } from '../components/ui'

export default function Support({ admin = false }) {
  const base = admin ? '/api/admin/issues' : '/api/issues'
  const [list, setList] = useState([])
  const [open, setOpen] = useState(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = () => api(base).then((d) => setList(d.issues))
  const show = (id) => api(`${base}/${id}`).then(setOpen)
  const run = async (fn) => {
    setBusy(true); setError('')
    try { await fn() } catch (e) { setError(e.message) } finally { setBusy(false) }
  }
  useEffect(() => { setOpen(null); setBody(''); run(load) }, [base])

  const submit = (e) => {
    e.preventDefault()
    run(async () => {
      let id = open?.issue.id
      if (id) await api(`${base}/${id}/reply`, { method: 'POST', body: { body } })
      else id = (await api(base, { method: 'POST', body: { subject, body } })).id
      setSubject(''); setBody(''); await show(id); await load()
    })
  }
  const close = () => run(async () => { const id = open.issue.id; await api(`${base}/${id}/close`, { method: 'POST' }); await show(id); await load() })

  return (
    <div className={admin ? 'space-y-4' : 'max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-4'}>
      <h1 className="text-2xl">{admin ? 'Issues' : 'Support'}</h1>
      <Alert>{error}</Alert>
      {open && (
        <div className="space-y-2">
          <button className="text-sm text-primary hover:underline" onClick={() => { setOpen(null); setBody('') }}>← {admin ? 'All issues' : 'New issue'}</button>
          <h2 className="text-lg break-words">#{open.issue.id} {open.issue.subject} ({open.issue.status})</h2>
          {open.messages.map((m) => (
            <Card key={m.id} className={`p-4 ${m.from_admin ? 'border-l-4 border-l-primary' : ''}`}>
              <p className="text-xs text-muted">{m.from_admin ? 'Support' : admin ? 'User' : 'You'} · {when(m.created_at)}</p>
              <p className="text-sm whitespace-pre-wrap break-words">{m.body}</p>
            </Card>
          ))}
        </div>
      )}
      {(open || !admin) && (
        <form onSubmit={submit} className="space-y-3">
          {!open && <Field label="Subject" required maxLength={120} value={subject} onChange={(e) => setSubject(e.target.value)} />}
          <textarea required rows={4} maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" placeholder={open ? 'Write a reply' : 'Describe the problem'} className="w-full p-3 border border-line focus:border-primary focus:outline-none" />
          <div className="flex gap-3">
            <Button loading={busy}>{open ? 'Send reply' : 'Submit issue'}</Button>
            {admin && open.issue.status !== 'closed' && <Button type="button" variant="secondary" disabled={busy} onClick={close}>Close issue</Button>}
          </div>
        </form>
      )}
      <h2 className="text-lg pt-2">{admin ? 'All issues' : 'Your issues'}</h2>
      {!list.length && <p className="text-muted text-sm">No issues yet.</p>}
      {list.map((i) => (
        <button key={i.id} onClick={() => { setBody(''); run(() => show(i.id)) }} className="block w-full text-left">
          <Card className="p-3 hover:border-primary">
            <p className="break-words">#{i.id} {i.subject}</p>
            <p className="text-xs text-muted">{i.status} · {when(i.updated_at)}{admin && ` · ${i.email}`}</p>
          </Card>
        </button>
      ))}
    </div>
  )
}
