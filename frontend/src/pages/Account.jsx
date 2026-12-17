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
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      <h1 className="text-2xl sm:text-3xl">My account</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
        <Card className="p-4 sm:p-6 md:col-span-2 min-w-0 flex flex-col min-[480px]:flex-row gap-4 sm:gap-6 items-center min-[480px]:items-center text-center min-[480px]:text-left">
          <img src={avatarUrl(user)} alt="Profile" className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 object-cover border border-line" />
          <div className="min-w-0 max-w-full">
            <p className="text-lg break-all">{user.email}</p>
            <p className="text-sm text-muted mb-4">Member since {new Date(user.created_at).toLocaleDateString()}</p>
            <input ref={file} type="file" accept="image/*" hidden onChange={upload} />
            <div className="flex gap-2 flex-wrap justify-center min-[480px]:justify-start">
              <Button variant="secondary" loading={busy} onClick={() => file.current.click()}><Camera size={16} />Change photo</Button>
              {user.photo_url && <Button variant="danger" onClick={remove}><Trash2 size={16} />Remove</Button>}
            </div>
          </div>
        </Card>
        <Card className="p-4 sm:p-6 min-w-0">
          <p className="text-sm text-muted">Tickets in your account</p>
          <p className="text-4xl sm:text-5xl break-words font-light text-primary my-2">{tickets.toLocaleString()}</p>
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
