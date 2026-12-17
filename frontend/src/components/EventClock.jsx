import { useEffect, useState } from 'react'
import { api } from '@/api'

export default function EventClock() {
  const [data, setData] = useState(null)
  const [time, setTime] = useState(Date.now())
  useEffect(() => {
    // offset corrects for visitors whose device clock is wrong
    const load = () => api('/api/public/clock')
      .then((d) => setData(d.clock && { ...d.clock, offset: Date.parse(d.server_now) - Date.now() }))
      .catch(() => {})
    load()
    const poll = setInterval(load, 60000)
    const tick = setInterval(() => setTime(Date.now()), 1000)
    window.addEventListener('clock:changed', load)
    return () => { clearInterval(poll); clearInterval(tick); window.removeEventListener('clock:changed', load) }
  }, [])
  if (!data) return null

  const target = Date.parse(data.target_at)
  const left = Math.max(0, Math.floor((target - time - data.offset) / 1000))
  const parts = [['Days', Math.floor(left / 86400)], ['Hours', Math.floor(left / 3600) % 24], ['Minutes', Math.floor(left / 60) % 60], ['Seconds', left % 60]]
  return (
    <section className="bg-primary text-white text-center px-3 sm:px-4 py-5 sm:py-6" aria-label={data.title}>
      <h2 className="text-xl sm:text-2xl mb-3 break-words">{data.title}</h2>
      <div className="flex justify-center gap-2 sm:gap-8" role="timer">
        {parts.map(([label, n]) => (
          <div key={label} className="min-w-0 flex-1 sm:flex-none sm:min-w-16">
            <div className="text-3xl min-[400px]:text-4xl sm:text-6xl tabular-nums">{String(n).padStart(2, '0')}</div>
            <div className="text-[10px] min-[400px]:text-xs uppercase tracking-wide opacity-80">{label}</div>
          </div>
        ))}
      </div>
      <p className="text-sm mt-3 opacity-90 break-words">{left ? '' : 'It’s time! '}{new Date(target).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' })}</p>
    </section>
  )
}
