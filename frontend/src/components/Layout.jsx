import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { LogOut, ShieldCheck, Coins } from 'lucide-react'
import { useAuth } from '@/auth'
import { avatarUrl } from '@/api'
import { organization as org } from '@/config/organization'
import Bell from './Bell'
import EventClock from './EventClock'
import { Button } from './ui'
import Rocket from '@/assets/rocket.svg?react';

export function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2 text-xl text-ink">
      <Rocket className="text-primary w-7 h-7" />
      <span>{org.name || 'Tickets'}</span>
    </Link>
  )
}

export default function Layout() {
  const { user, logout } = useAuth()
  const nav = useNavigate()
  const link = ({ isActive }) => `px-3 h-16 inline-flex items-center text-sm border-b-2 ${isActive ? 'border-primary text-primary' : 'border-transparent text-muted hover:text-ink'}`
  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-line bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-8">
            <Brand />
            <nav className="hidden sm:flex">
              <NavLink to="/" end className={link}>Home</NavLink>
              <NavLink to="/checkout" className={link}>Buy tickets</NavLink>
              {user && <NavLink to="/account" className={link}>My account</NavLink>}
              {user && <NavLink to="/support" className={link}>Support</NavLink>}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {user ? (
              <>
                {user.role === 'admin' && <Link to="/admin" className="hidden sm:inline-flex items-center gap-1.5 text-sm text-primary hover:underline"><ShieldCheck size={16} />Admin</Link>}
                <Bell key={user.id} />
                <Link to="/account"><img src={avatarUrl(user)} alt="Your profile" className="w-9 h-9 object-cover border border-line" /></Link>
                <button onClick={() => { logout(); nav('/') }} className="p-2 text-muted hover:text-ink" title="Sign out" aria-label="Sign out"><LogOut size={18} /></button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm text-primary px-3 py-2 hover:bg-primary-soft">Sign in</Link>
                <Link to="/register"><Button>Create account</Button></Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1 bg-surface"><EventClock /><Outlet /></main>
      <footer className="border-t border-line bg-white text-sm text-muted">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-wrap gap-x-8 gap-y-2 justify-between">
          <div>
            {org.legalName || org.name ? <p className="text-ink">{org.legalName || org.name}</p> : null}
            {org.address && <p>{org.address}</p>}
            {org.taxId && <p>Tax ID: {org.taxId}</p>}
          </div>
          <div className="sm:text-right">
            {org.email && <p>{org.email}</p>}
            {org.phone && <p>{org.phone}</p>}
            {org.website && <p>{org.website}</p>}
            {user && <p><Link to="/support" className="text-primary hover:underline">Support</Link></p>}
          </div>
        </div>
      </footer>
    </div>
  )
}