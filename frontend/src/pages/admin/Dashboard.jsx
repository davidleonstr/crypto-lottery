import ClockControl from '@/components/ClockControl'
import SalesControl from '@/components/SalesControl'
import { useEffect, useState } from 'react'
import { api, num, usd, when } from '@/api'
import { Alert, Card, Status, Table, Td } from '@/components/ui'

const Stat = ({ label, value, sub }) => (
  <Card className="p-4 sm:p-5 min-w-0"><p className="text-sm text-muted">{label}</p><p className="text-2xl sm:text-3xl font-light mt-1 break-words">{value}</p>{sub && <p className="text-xs text-muted mt-1">{sub}</p>}</Card>
)

export default function Dashboard() {
  const [s, setS] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => { api('/api/admin/stats').then(setS).catch((e) => setError(e.message)) }, [])
  if (error) return <Alert>{error}</Alert>
  if (!s) return <p className="text-muted">Loading…</p>
  const peak = Math.max(...s.series.map((d) => d.amount), 1)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Overview</h1>
      <SalesControl />
      <ClockControl />
      <div className="grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Total raised" value={usd(s.total_raised)} />
        <Stat label="Tickets sold" value={num(s.tickets_sold)} />
        <Stat label="Paid orders" value={num(s.orders_paid)} sub={`Average ${usd(s.avg_order_usd)}`} />
        <Stat label="Pending orders" value={num(s.orders_pending)} />
        <Stat label="Registered users" value={num(s.users_total)} sub={`${num(s.users_7d)} in the last 7 days`} />
        <Stat label="Verified users" value={num(s.users_verified)} />
        <Stat label="Paying users" value={num(s.buyers)} />
      </div>

      <Card className="p-4 sm:p-6">
        <h2 className="text-lg mb-4">Funds raised, last 30 days</h2>
        <div className="flex items-end gap-1 h-44 border-b border-line">
          {s.series.map((d) => (
            <div key={d.date} className="flex-1 bg-primary hover:bg-primary-dark" style={{ height: `${Math.max((d.amount / peak) * 100, d.amount ? 2 : 0)}%` }}
              title={`${d.date}: ${usd(d.amount)} (${d.tickets} tickets)`} />
          ))}
        </div>
        <div className="flex justify-between text-xs text-muted mt-2"><span>{s.series[0].date}</span><span>{s.series[29].date}</span></div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="min-w-0">
          <h2 className="text-lg mb-3">By payment method</h2>
          <Table head={['Method', 'Orders', 'Amount']} empty={s.by_method.length ? null : 'No paid orders yet.'}>
            {s.by_method.map((m) => <tr key={m.method}><Td>{m.name}</Td><Td>{num(m.orders)}</Td><Td>{usd(m.amount)}</Td></tr>)}
          </Table>
        </div>
        <div className="lg:col-span-2 min-w-0">
          <h2 className="text-lg mb-3">Recent orders</h2>
          <Table head={['Order', 'User', 'Qty', 'Total', 'Method', 'Status', 'Created']} empty={s.recent_orders.length ? null : 'No orders yet.'}>
            {s.recent_orders.map((o) => (
              <tr key={o.id}><Td>#{o.id}</Td><Td className="max-w-[180px] truncate">{o.user_email}</Td><Td>{num(o.quantity)}</Td><Td>{usd(o.amount_usd)}</Td>
                <Td>{o.method_name}</Td><Td><Status status={o.status} /></Td><Td className="whitespace-nowrap">{when(o.created_at)}</Td></tr>
            ))}
          </Table>
        </div>
      </div>
    </div>
  )
}