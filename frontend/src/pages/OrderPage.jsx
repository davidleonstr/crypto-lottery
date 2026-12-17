import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { CheckCircle2, Clock, Copy, Loader2, XCircle } from 'lucide-react'
import { api, usd, when } from '@/api'
import { useAuth } from '@/auth'
import { Alert, Button, Card } from '@/components/ui'

function Copyable({ label, value }) {
  const [ok, setOk] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500) } catch { /* ignore */ } }
  return (
    <div>
      <p className="text-sm text-muted mb-1">{label}</p>
      <div className="flex border border-line">
        <code className="flex-1 min-w-0 px-3 py-2.5 text-sm break-all bg-surface">{value}</code>
        <button onClick={copy} className="shrink-0 px-3 border-l border-line text-primary hover:bg-primary-soft" aria-label={`Copy ${label}`}>
          {ok ? <CheckCircle2 size={18} /> : <Copy size={18} />}
        </button>
      </div>
    </div>
  )
}

export default function OrderPage() {
  const { id } = useParams()
  const { refresh } = useAuth()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(() => api(`/api/orders/${id}`).then((d) => setOrder(d.order)).catch((e) => setError(e.message)), [id])
  useEffect(() => { load() }, [load])
  useEffect(() => {
    if (order?.status !== 'pending') { if (order?.status === 'paid') refresh(); return }
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [order?.status, load, refresh])

  if (error) return <div className="max-w-xl mx-auto p-4 sm:p-10"><Alert>{error}</Alert></div>
  if (!order) return <p className="p-10 text-center text-muted">Loading…</p>

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10">
      <Card className="p-4 sm:p-8">
        {order.status === 'paid' && (
          <div className="text-center py-6">
            <CheckCircle2 size={56} className="text-success mx-auto mb-4" />
            <h1 className="text-2xl mb-2">Payment received</h1>
            <p className="text-muted mb-6">{order.quantity.toLocaleString()} ticket(s) were credited to your account. A receipt is on its way to your inbox.</p>
            <Link to="/account"><Button>Go to my account</Button></Link>
          </div>
        )}
        {order.status === 'expired' && (
          <div className="text-center py-6">
            <XCircle size={56} className="text-danger mx-auto mb-4" />
            <h1 className="text-2xl mb-2">This order expired</h1>
            <p className="text-muted mb-6">No payment arrived before the deadline. Do not send funds to this address. Start a new order instead.</p>
            <Link to="/checkout"><Button>Start a new order</Button></Link>
          </div>
        )}
        {order.status === 'pending' && (
          <>
            <h1 className="text-xl sm:text-2xl mb-1 break-words">Pay with {order.method_name}</h1>
            <p className="text-sm text-muted mb-6 break-words">Order #{order.id} · {order.quantity.toLocaleString()} ticket(s) · {usd(order.amount_usd)}</p>
            <div className="grid grid-cols-1 sm:grid-cols-[auto,minmax(0,1fr)] gap-6">
              <div className="border border-line p-3 self-start justify-self-center sm:justify-self-start"><QRCodeSVG value={order.payment_uri} size={176} /></div>
              <div className="space-y-4 min-w-0">
                <Copyable label={`Amount (${order.symbol})`} value={order.crypto_amount} />
                <Copyable label="Send to this address" value={order.crypto_address} />
              </div>
            </div>
            <div className="mt-6"><Alert kind="info">Send exactly <b>{order.symbol}</b> on the <b>{order.network}</b> network, in a single transaction. Funds sent on another network or in another coin cannot be recovered. This address is unique to this order.</Alert></div>
            <p className="flex items-center gap-2 text-sm text-muted mt-4"><Clock size={16} />Offer valid until {when(order.expires_at)}</p>
            <p className="flex items-center gap-2 text-sm text-muted mt-2"><Loader2 size={16} className="animate-spin" />Waiting for payment. This page updates automatically.</p>
          </>
        )}
      </Card>
    </div>
  )
}
