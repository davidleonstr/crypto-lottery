import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Camera, Trash2 } from 'lucide-react'
import { api, avatarUrl, usd, when } from '@/api'
import { useAuth } from '@/auth'
import { Alert, Button, Card, Status, Table, Td } from '@/components/ui'

export default function Account() {
  const { user, setUser, tickets, refresh } = useAuth()
  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const file = useRef()

  useEffect(() => { refresh(); api('/api/me/orders').then((d) => setOrders(d.orders)).catch(() => {}) }, [refresh])

  const upload = async (e) => {
    const f = e.target.files[0]
    if (!f) return
    const form = new FormData(); form.append('photo', f)
    setBusy(true); setError('')
    try { setUser((await api('/api/me/photo', { method: 'POST', form })).user) }
    catch (err) { setError(err.message) } finally { setBusy(false); e.target.value = '' }
  }
  const remove = async () => { try { setUser((await api('/api/me/photo', { method: 'DELETE' })).user) } catch (err) { setError(err.message) } }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <h1 className="text-3xl">My account</h1>
      <div className="grid md:grid-cols-3 gap-6">
        <Card className="p-6 md:col-span-2 flex gap-6 items-center">
          <img src={avatarUrl(user)} alt="Profile" className="w-28 h-28 object-cover border border-line" />
          <div className="min-w-0">
            <p className="text-lg truncate">{user.email}</p>
            <p className="text-sm text-muted mb-4">Member since {new Date(user.created_at).toLocaleDateString()}</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={upload} />
            <div className="flex gap-2 flex-wrap">
              <Button variant="secondary" loading={busy} onClick={() => file.current.click()}><Camera size={16} />Change photo</Button>
              {user.photo_url && <Button variant="danger" onClick={remove}><Trash2 size={16} />Remove</Button>}
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <p className="text-sm text-muted">Tickets in your account</p>
          <p className="text-5xl font-light text-primary my-2">{tickets.toLocaleString()}</p>
          <Link to="/checkout" className="text-sm text-primary hover:underline">Buy more</Link>
        </Card>
      </div>
      <Alert>{error}</Alert>

      <section>
        <h2 className="text-xl mb-3">Purchase history</h2>
        <Table head={['Order', 'Date', 'Tickets', 'Total', 'Method', 'Status']} empty={orders.length ? null : 'No purchases yet.'}>
          {orders.map((o) => (
            <tr key={o.id}>
              <Td>{o.status === 'pending' ? <Link className="text-primary hover:underline" to={`/orders/${o.id}`}>#{o.id}</Link> : `#${o.id}`}</Td>
              <Td>{when(o.created_at)}</Td><Td>{o.quantity.toLocaleString()}</Td><Td>{usd(o.amount_usd)}</Td>
              <Td>{o.method_name}</Td><Td><Status status={o.status} /></Td>
            </tr>
          ))}
        </Table>
      </section>
    </div>
  )
}
