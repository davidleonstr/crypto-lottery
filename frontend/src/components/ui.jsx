import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'

export function Button({ variant = 'primary', loading, className = '', children, ...p }) {
  const v = {
    primary: 'bg-primary text-white hover:bg-primary-dark hover:shadow-card',
    secondary: 'bg-white text-primary border border-line hover:bg-primary-soft',
    danger: 'bg-white text-danger border border-line hover:bg-red-50',
    ghost: 'text-primary hover:bg-primary-soft',
  }[variant]
  return (
    <button {...p} disabled={loading || p.disabled}
      className={`inline-flex items-center justify-center gap-2 px-6 h-10 text-sm font-medium transition disabled:opacity-50 disabled:cursor-not-allowed ${v} ${className}`}>
      {loading && <Loader2 size={16} className="animate-spin" />}{children}
    </button>
  )
}

export function Field({ label, hint, className = '', ...p }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-sm text-muted mb-1">{label}</span>
      <input {...p} className="w-full h-11 px-3 border border-line bg-white text-ink placeholder-gray-400 hover:border-gray-400 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary" />
      {hint && <span className="block text-xs text-muted mt-1">{hint}</span>}
    </label>
  )
}

export function Alert({ kind = 'error', children }) {
  if (!children) return null
  const s = {
    error: ['bg-red-50 text-danger border-red-200', AlertCircle],
    success: ['bg-green-50 text-success border-green-200', CheckCircle2],
    info: ['bg-primary-soft text-primary-dark border-blue-200', Info],
  }[kind]
  const Icon = s[1]
  return <div role="alert" className={`flex gap-2 items-start border px-3 py-2.5 text-sm ${s[0]}`}><Icon size={18} className="shrink-0 mt-px" /><div className="min-w-0 break-words">{children}</div></div>
}

export const Card = ({ className = '', children }) => <div className={`bg-white border border-line ${className}`}>{children}</div>

export function AuthShell({ title, subtitle, children }) {
  return (
    <div className="max-w-md mx-auto px-4 py-8 sm:py-12">
      <Card className="p-5 sm:p-8">
        <h1 className="text-2xl mb-1">{title}</h1>
        {subtitle && <p className="text-sm text-muted mb-6">{subtitle}</p>}
        {children}
      </Card>
    </div>
  )
}

export function Table({ head, children, empty }) {
  return (
    <div className="overflow-x-auto max-w-full border border-line bg-white">
      <table className="w-full text-sm">
        <thead className="bg-surface text-muted text-left">
          <tr>{head.map((h, i) => <th key={i} className="px-4 py-3 font-medium border-b border-line whitespace-nowrap">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-8 text-center text-muted">{empty}</p>}
    </div>
  )
}
export const Td = ({ className = '', ...p }) => <td {...p} className={`px-4 py-3 ${className}`} />

export function Status({ status }) {
  const c = { paid: 'text-success bg-green-50', pending: 'text-warn bg-orange-50', expired: 'text-muted bg-surface' }[status] || 'text-muted bg-surface'
  return <span className={`px-2 py-0.5 text-xs font-medium ${c}`}>{status[0].toUpperCase() + status.slice(1)}</span>
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null
  return (
    <div className="flex flex-wrap items-center justify-end gap-3 mt-3 text-sm text-muted">
      <button className="px-3 h-8 border border-line disabled:opacity-40" disabled={page <= 1} onClick={() => onPage(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button className="px-3 h-8 border border-line disabled:opacity-40" disabled={page >= pages} onClick={() => onPage(page + 1)}>Next</button>
    </div>
  )
}
