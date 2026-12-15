import { NavLink, Outlet } from 'react-router-dom'
import { LifeBuoy, Bell, LayoutDashboard, Mail, ReceiptText, ShieldCheck, Users } from 'lucide-react'

const items = [
  { to: '/admin', label: 'Overview', Icon: LayoutDashboard, end: true },
  { to: '/admin/orders', label: 'Orders', Icon: ReceiptText },
  { to: '/admin/users', label: 'Users', Icon: Users },
  { to: '/admin/email', label: 'Email', Icon: Mail },
  { to: '/admin/notifications', label: 'Notifications', Icon: Bell },
  { to: '/admin/issues', label: 'Issues', Icon: LifeBuoy },
  { to: '/admin/admins', label: 'Administrators', Icon: ShieldCheck },
]

export default function AdminLayout() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 grid md:grid-cols-[220px,1fr] gap-8">
      <nav className="md:sticky md:top-24 self-start bg-white border border-line">
        {items.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `flex items-center gap-3 px-4 h-11 text-sm border-l-4 ${isActive ? 'border-primary bg-primary-soft text-primary font-medium' : 'border-transparent text-ink hover:bg-surface'}`}>
            <Icon size={18} />{label}
          </NavLink>
        ))}
      </nav>
      <div className="min-w-0"><Outlet /></div>
    </div>
  )
}