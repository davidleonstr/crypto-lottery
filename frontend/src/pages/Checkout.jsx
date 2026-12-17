import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { api, usd } from '@/api'
import { Alert, Button, Card } from '@/components/ui'

const PRESETS = [1, 5, 10, 25, 50, 100]

export default function Checkout() {
  const [item, setItem] = useState(null)
  const [coins, setCoins] = useState([])
  const [qty, setQty] = useState('10')
  const [method, setMethod] = useState('')
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [halted, setHalted] = useState('')
  const nav = useNavigate()

  useEffect(() => {
    api('/api/catalog').then((d) => { setItem(d.items[0]); setHalted(d.halt_message || ''); setCoins(d.coins); setMethod(d.coins[0]?.id || '') }).catch((e) => setError(e.message))
  }, [])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return coins.filter((c) => !s || `${c.name} ${c.symbol} ${c.network}`.toLowerCase().includes(s))
  }, [coins, q])

  const n = parseInt(qty, 10)
  const max = item?.max_per_order || 1
  const valid = Number.isInteger(n) && n >= 1 && n <= max
  const total = valid && item ? n * Number(item.unit_price_usd) : 0
  const chosen = coins.find((c) => c.id === method)

  const pay = async () => {
    setBusy(true); setError('')
    try {
      const d = await api('/api/orders', { method: 'POST', body: { quantity: n, method } })
      nav(`/orders/${d.order.id}`)
    } catch (e) { setError(e.message); setBusy(false) }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl mb-4 sm:mb-6">Buy tickets</h1>
      {halted && <div className="mb-6"><Alert kind="info">{halted}</Alert></div>}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-start">
        <div className="md:col-span-2 space-y-4 sm:space-y-6 min-w-0">
          <Card className="p-4 sm:p-6">
            <h2 className="text-lg mb-4">1. Quantity</h2>
            <div className="flex flex-wrap gap-2 mb-4">
              {PRESETS.map((p) => (
                <button key={p} onClick={() => setQty(String(p))}
                  className={`px-4 h-9 text-sm border ${n === p ? 'bg-primary-soft border-primary text-primary' : 'border-line hover:bg-surface'}`}>{p}</button>
              ))}
            </div>
            <label className="block text-sm text-muted mb-1" htmlFor="qty">Number of tickets</label>
            <input id="qty" type="number" min="1" max={max} value={qty} onChange={(e) => setQty(e.target.value)}
              className="w-full sm:w-48 h-11 px-3 border border-line focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
            <p className="text-xs text-muted mt-1">Up to {max.toLocaleString()} per purchase.</p>
          </Card>

          <Card className="p-4 sm:p-6">
            <h2 className="text-lg mb-4">2. Cryptocurrency</h2>
            {coins.length === 0 ? (
              <Alert kind="info">No payment methods are available right now.</Alert>
            ) : (
              <>
                <div className="relative mb-3">
                  <Search size={16} className="absolute left-3 top-3.5 text-muted" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search coin, symbol or network"
                    className="w-full h-11 pl-9 pr-3 border border-line focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
                </div>
                <div className="border border-line divide-y divide-line max-h-80 sm:max-h-96 overflow-y-auto overflow-x-hidden">
                  {shown.map((c) => (
                    <label key={c.id} className={`flex items-center gap-3 sm:gap-4 px-3 sm:px-4 py-3 cursor-pointer hover:bg-surface ${method === c.id ? 'bg-primary-soft' : ''}`}>
                      <input type="radio" name="coin" checked={method === c.id} onChange={() => setMethod(c.id)} className="accent-primary shrink-0" />
                      <span className="w-14 h-8 shrink-0 inline-flex items-center justify-center bg-surface border border-line text-xs font-medium">{c.symbol}</span>
                      <span className="flex-1 min-w-0"><span className="block font-medium truncate">{c.name}</span><span className="block text-sm text-muted truncate">{c.network}</span></span>
                    </label>
                  ))}
                  {shown.length === 0 && <p className="p-4 text-sm text-muted">No coin matches “{q}”.</p>}
                </div>
              </>
            )}
          </Card>
        </div>

        <Card className="p-4 sm:p-6 shadow-card md:sticky md:top-24 min-w-0">
          <h2 className="text-lg mb-4">Summary</h2>
          <dl className="text-sm space-y-2 mb-4">
            <div className="flex justify-between"><dt className="text-muted">Tickets</dt><dd>{valid ? n.toLocaleString() : '—'}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Price each</dt><dd>{item ? usd(item.unit_price_usd) : '—'}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted shrink-0">Pay with</dt><dd className="text-right break-words min-w-0">{chosen ? `${chosen.symbol} · ${chosen.network}` : '—'}</dd></div>
            <div className="flex justify-between border-t border-line pt-3 text-base"><dt>Total</dt><dd className="font-medium">{valid ? usd(total) : '—'}</dd></div>
          </dl>
          <div className="mb-4"><Alert>{error}</Alert></div>
          <Button className="w-full" disabled={!!halted || !valid || !method} loading={busy} onClick={pay}>Get payment details</Button>
        </Card>
      </div>
    </div>
  )
}
