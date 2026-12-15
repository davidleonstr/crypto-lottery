import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell as BellIcon } from 'lucide-react'
import { api } from '@/api'

export default function Bell() {
  const [unread, setUnread] = useState(0)
  useEffect(() => {
    const load = () => api('/api/me/notifications').then((d) => setUnread(d.unread)).catch(() => {})
    load()
    const t = setInterval(load, 30000)
    window.addEventListener('notifications:read', load)
    return () => { clearInterval(t); window.removeEventListener('notifications:read', load) }
  }, [])
  return (
    <Link to="/notifications" className="relative p-2 text-muted hover:text-ink" aria-label={`Notifications, ${unread} unread`}>
      <BellIcon size={18} />
      {unread > 0 && <span className="absolute top-0 right-0 min-w-4 px-1 text-[10px] leading-4 text-center rounded-full bg-primary text-white">{unread > 99 ? '99+' : unread}</span>}
    </Link>
  )
}
