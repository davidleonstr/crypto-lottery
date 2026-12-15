import { useEffect, useState } from 'react'
import { api } from '@/api'
import { Alert, Button, Card, Field } from './ui'

export default function SalesControl() {
  const [state, setState] = useState(null)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { api('/api/admin/purchases').then(setState).catch((e) => setError(e.message)) }, [])

  const toggle = async () => {
    const action = state.purchases_halted ? 'resume' : 'halt'
    if (!window.confirm(`Are you sure you want to ${action} ticket purchases?`)) return
    setBusy(true); setError('')
    try { setState(await api(`/api/admin/purchases/${action}`, { method: 'POST', body: { message } })); setMessage('') }
    catch (e) { setError(e.message) } finally { setBusy(false) }
  }

  return (
    <Card className="p-6 space-y-3">
      <Alert>{error}</Alert>
      {state && <>
        <h2 className="text-lg">{state.purchases_halted ? 'Purchases are halted' : 'Purchases are open'}</h2>
        {state.purchases_halted
          ? <p className="text-sm text-muted">Buyers see: {state.halt_message}</p>
          : <Field label="Message for buyers (optional)" maxLength={255} value={message} onChange={(e) => setMessage(e.target.value)} />}
        <Button variant={state.purchases_halted ? 'primary' : 'danger'} loading={busy} onClick={toggle}>
          {state.purchases_halted ? 'Resume purchases' : 'Halt purchases'}
        </Button>
      </>}
    </Card>
  )
}
