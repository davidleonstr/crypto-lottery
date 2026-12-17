import { useEffect, useState } from 'react'
import { api, when } from '@/api'
import { Alert, Card } from '@/components/ui'

export default function Notifications() {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  useEffect(() => {
    api('/api/me/notifications').then(async (d) => {
      setList(d.notifications)
      if (d.unread) { await api('/api/me/notifications/read', { method: 'POST' }); window.dispatchEvent(new Event('notifications:read')) }
    }).catch((e) => setError(e.message))
  }, [])
  return (
    <div className="max-w-2xl mx-auto px-4 py-6 sm:py-10 space-y-3">
      <h1 className="text-2xl sm:text-3xl mb-3">Notifications</h1>
      <Alert>{error}</Alert>
      {list?.length === 0 && <p className="text-muted">You have no notifications yet.</p>}
      {list?.map((n) => (
        <Card key={n.id} className={`p-4 ${n.read ? '' : 'border-l-4 border-l-primary'}`}>
          <h2 className="font-medium break-words">{n.title}</h2>
          <p className="text-sm whitespace-pre-wrap break-words my-1">{n.body}</p>
          <p className="text-xs text-muted">{when(n.created_at)}</p>
        </Card>
      ))}
    </div>
  )
}
