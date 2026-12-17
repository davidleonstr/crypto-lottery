import { useCallback, useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { api, num, usd, when } from '@/api'
import { Alert, Button, Pager, Status, Table, Td } from '@/components/ui'

const Select = ({ value, onChange, children }) => (
  <select value={value} onChange={(e) => onChange(e.target.value)} className="h-10 px-3 border border-line bg-white text-sm max-w-full min-w-0">{children}</select>
)
const SearchBox = ({ value, onChange }) => (
  <div className="relative w-full sm:w-auto">
    <Search size={16} className="absolute left-3 top-3 text-muted" />
    <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="Search by email"
      className="h-10 pl-9 pr-3 border border-line text-sm w-full sm:w-64 focus:border-primary focus:outline-none" />
  </div>
)

function useList(path, filters) {
  const [data, setData] = useState({ items: [], page: 1, pages: 1, total: 0 })
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const key = JSON.stringify(filters)
  const load = useCallback(() => {
    const qs = new URLSearchParams({ ...filters, page })
    api(`${path}?${qs}`).then(setData).catch((e) => setError(e.message))
  }, [path, key, page]) // eslint-disable-line
  useEffect(() => { setPage(1) }, [key])
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t) }, [load])
  return { data, page, setPage, error, setError, load }
}

export function UsersPage() {
  const [search, setSearch] = useState('')
  const { data, page, setPage, error, setError, load } = useList('/api/admin/users', { search })
  const toggle = async (u) => {
    try { await api(`/api/admin/users/${u.id}`, { method: 'PATCH', body: { is_active: !u.is_active } }); load() } catch (e) { setError(e.message) }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3"><h1 className="text-2xl">Users <span className="text-muted text-base">({num(data.total)})</span></h1><SearchBox value={search} onChange={setSearch} /></div>
      <Alert>{error}</Alert>
      <Table head={['Email', 'Role', 'Verified', 'Tickets', 'Joined', 'Last sign-in', 'Status', '']} empty={data.users?.length ? null : 'No users found.'}>
        {(data.users || []).map((u) => (
          <tr key={u.id}>
            <Td>{u.email}</Td><Td>{u.role}</Td><Td>{u.is_verified ? 'Yes' : 'No'}</Td><Td>{num(u.tickets)}</Td>
            <Td className="whitespace-nowrap">{when(u.created_at)}</Td><Td className="whitespace-nowrap">{when(u.last_login_at)}</Td>
            <Td>{u.is_active ? 'Active' : 'Suspended'}</Td>
            <Td><Button variant={u.is_active ? 'danger' : 'secondary'} className="h-8 px-3" onClick={() => toggle(u)}>{u.is_active ? 'Suspend' : 'Reactivate'}</Button></Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={data.pages} onPage={setPage} />
    </div>
  )
}

export function OrdersPage() {
  const [f, setF] = useState({ search: '', status: '', method: '' })
  const { data, page, setPage, error, setError, load } = useList('/api/admin/orders', f)
  const set = (k) => (v) => setF({ ...f, [k]: v })
  const [coins, setCoins] = useState([])
  useEffect(() => { api('/api/catalog').then((d) => setCoins(d.coins)).catch(() => {}) }, [])
  const markPaid = async (o) => {
    if (!window.confirm(`Mark order #${o.id} as paid and credit ${o.quantity} ticket(s) to ${o.user_email}?`)) return
    try { await api(`/api/admin/orders/${o.id}/mark-paid`, { method: 'POST' }); load() } catch (e) { setError(e.message) }
  }
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl">Orders <span className="text-muted text-base">({num(data.total)})</span></h1>
        <div className="flex gap-2 flex-wrap w-full sm:w-auto">
          <Select value={f.status} onChange={set('status')}><option value="">All statuses</option><option value="paid">Paid</option><option value="pending">Pending</option><option value="expired">Expired</option></Select>
          <Select value={f.method} onChange={set('method')}><option value="">All methods</option>{coins.map((c) => <option key={c.id} value={c.id}>{c.name} {c.network !== c.name ? `(${c.symbol}, ${c.network})` : `(${c.symbol})`}</option>)}</Select>
          <SearchBox value={f.search} onChange={set('search')} />
        </div>
      </div>
      <Alert>{error}</Alert>
      <Table head={['Order', 'User', 'Tickets', 'Total', 'Method', 'Status', 'Created', 'Paid', '']} empty={data.orders?.length ? null : 'No orders found.'}>
        {(data.orders || []).map((o) => (
          <tr key={o.id}>
            <Td>#{o.id}</Td><Td>{o.user_email}</Td><Td>{num(o.quantity)}</Td><Td>{usd(o.amount_usd)}</Td><Td>{o.method_name}</Td>
            <Td><Status status={o.status} /></Td><Td className="whitespace-nowrap">{when(o.created_at)}</Td><Td className="whitespace-nowrap">{when(o.paid_at)}</Td>
            <Td>{o.status !== 'paid' && <Button variant="secondary" className="h-8 px-3" onClick={() => markPaid(o)}>Mark paid</Button>}</Td>
          </tr>
        ))}
      </Table>
      <Pager page={page} pages={data.pages} onPage={setPage} />
    </div>
  )
}
