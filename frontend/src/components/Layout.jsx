import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { LogOut, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/auth'
import { avatarUrl } from '@/api'
import { organization as org } from '@/config/organization'
import Bell from './Bell'
import EventClock from './EventClock'
import { Button } from './ui'
import Rocket from '@/assets/rocket.svg?react';

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 text-xl text-ink min-w-0">
      <Rocket className="text-primary w-7 h-7 shrink-0" />
      <span className="truncate">{org.name || 'Tickets'}</span>
    </Link>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])

  const items = [
    { to: '/', label: 'Home', end: true },
    { to: '/about', label: 'About' },
    { to: '/checkout', label: 'Buy tickets' },
    user && { to: '/account', label: 'My account' },
    user && { to: '/support', label: 'Support' },
    user?.role === 'admin' && { to: '/admin', label: 'Admin' },
  ].filter(Boolean)
  const link = (h) => ({ isActive }) => `px-3 ${h} inline-flex items-center whitespace-nowrap text-sm border-b-2 ${isActive ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'}`

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-line bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-8 min-w-0">
            <Brand />
            <nav className="hidden sm:flex">
              {items.filter((i) => i.to !== '/admin').map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link('h-16')}>{i.label}</NavLink>)}
            </nav>
          </div>
          <div className="flex items-center gap-1 sm:gap-3 shrink-0">
            {user ? (
              <>
                {user.role === 'admin' && <Link to="/admin" className="hidden sm:inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><ShieldCheck size={16} />Admin</Link>}
                <Bell key={user.id} />
                <Link to="/account"><img src={avatarUrl(user)} alt="Your profile" className="w-9 h-9 object-cover border border-line" /></Link>
                <button onClick={() => { logout(); nav('/') }} className="p-2 text-muted hover:text-ink" title="Sign out" aria-label="Sign out"><LogOut size={18} /></button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-primary px-2 sm:px-3 py-2 hover:bg-primary-soft whitespace-nowrap">Sign in</Link>
                <Link to="/register"><Button className="px-3 sm:px-6 whitespace-nowrap"><span className="sm:hidden">Sign up</span><span className="hidden sm:inline">Create account</span></Button></Link>
              </>
            )}
          </div>
        </div>
        {/* phones: the main navigation used to be hidden entirely, so it lives in a scrollable second row */}
        <nav className="sm:hidden border-t border-line overflow-x-auto" aria-label="Main">
          <div className="flex px-1 w-max min-w-full">
            {items.map((i) => <NavLink key={i.to} to={i.to} end={i.end} className={link('h-11')}>{i.label}</NavLink>)}
          </div>
        </nav>
      </header>
      <main className="flex-1 bg-surface min-w-0"><EventClock /><Outlet /></main>
      <footer className="border-t border-line bg-white text-sm text-muted">
        <div className="max-w-6xl mx-auto px-4 py-6 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
          <div className="min-w-0 break-words">
            {org.legalName || org.name ? <p className="text-ink">{org.legalName || org.name}</p> : null}
            {org.address && <p>{org.address}</p>}
            {org.taxId && <p>Tax ID: {org.taxId}</p>}
          </div>
          <div className="min-w-0 break-words sm:text-right">
            {org.email && <p>{org.email}</p>}
            {org.phone && <p>{org.phone}</p>}
            {org.website && <p>{org.website}</p>}
            {user && <p><Link to="/support" className="text-primary hover:underline">Support</Link></p>}
          </div>
        </div>
        <div className="border-t border-line">
          <div className="max-w-6xl mx-auto px-4 py-4 flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/about" className="hover:text-ink hover:underline">About</Link>
            <Link to="/terms" className="hover:text-ink hover:underline">Terms and conditions</Link>
            <Link to="/data-usage" className="hover:text-ink hover:underline">Data usage policy</Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
