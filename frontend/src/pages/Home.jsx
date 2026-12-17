import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Coins, ShieldCheck } from 'lucide-react'
import { api, num, usd } from '@/api'
import { organization as org } from '@/config/organization'
import { Alert, Button, Card, Table, Td } from '@/components/ui'

export default function Home() {
  const [stats, setStats] = useState(null)
  const [items, setItems] = useState([])
  const [halted, setHalted] = useState('')

  useEffect(() => {
    const load = () => api('/api/public/stats').then(setStats).catch(() => {})
    load()
    api('/api/catalog').then((d) => { setItems(d.items); setHalted(d.halt_message || '') }).catch(() => {})
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [])

  return (
    <>
      <section className="bg-white border-b border-line">
        <div className="max-w-6xl mx-auto px-4 py-10 sm:py-16 grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-center">
          <div className="min-w-0">
            <h1 className="text-3xl sm:text-4xl md:text-5xl leading-tight mb-4 break-words">{org.tagline || 'Support the cause with a ticket'}</h1>
            <p className="text-base sm:text-lg text-muted max-w-prose mb-8 break-words">
              {org.mission || 'Every ticket is a $1 contribution, recorded individually and credited to your account.'}
            </p>
            <Link to="/checkout"><Button className="h-12 px-8 text-base">Buy tickets</Button></Link>
          </div>
          <Card className="p-5 sm:p-8 shadow-card min-w-0">
            <p className="text-sm text-muted">Total funds raised</p>
            <p className="text-4xl sm:text-5xl md:text-6xl font-light text-primary my-2 break-words">{stats ? usd(stats.total_raised) : '—'}</p>
            <p className="text-sm text-muted">{stats ? `${num(stats.tickets_sold)} tickets given` : ' '}</p>
          </Card>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-8 sm:py-12">
        <h2 className="text-2xl mb-4">Available items</h2>
        <div className="mb-4"><Alert kind="info">{halted}</Alert></div>
        <Table head={['Item', 'Description', 'Price', '']}>
          {items.map((i) => (
            <tr key={i.sku}>
              <Td className="font-medium">{i.name}</Td>
              <Td className="text-muted">{i.description}</Td>
              <Td>{usd(i.unit_price_usd)} each</Td>
              <Td className="text-right"><Link to="/checkout"><Button>Buy</Button></Link></Td>
            </tr>
          ))}
        </Table>
        <p className="text-sm text-muted mt-3">Buy one or many. An account is required so your tickets can be credited to you.</p>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-12 sm:pb-16 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5 sm:p-6 flex gap-4"><Coins className="text-primary shrink-0" /><div className="min-w-0"><h3 className="font-medium mb-1">Pay with crypto</h3><p className="text-sm text-muted">Bitcoin, Monero, Ethereum, Litecoin, USDT, USDC and many more.</p></div></Card>
        <Card className="p-5 sm:p-6 flex gap-4"><ShieldCheck className="text-primary shrink-0" /><div className="min-w-0"><h3 className="font-medium mb-1">Confirmed by email</h3><p className="text-sm text-muted">Every purchase sends a receipt to the address on your account.</p></div></Card>
      </section>
    </>
  )
}
