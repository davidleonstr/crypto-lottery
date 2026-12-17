import { Link } from 'react-router-dom'
import { organization as org } from '@/config/organization'

/** Shared shell for text pages (terms, data policy, about): readable measure, wraps long words, phone friendly. */
export function DocPage({ title, intro, updated, children }) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-10">
      <article className="bg-white border border-line p-5 sm:p-10 break-words">
        <h1 className="text-2xl sm:text-4xl leading-tight mb-2">{title}</h1>
        {updated && <p className="text-sm text-muted mb-4">Last updated: {updated}</p>}
        {intro && <p className="text-base sm:text-lg text-muted mb-6">{intro}</p>}
        <div className="space-y-4 text-[15px] leading-relaxed text-ink">{children}</div>
      </article>
    </div>
  )
}

export const H = ({ children }) => <h2 className="text-xl sm:text-2xl pt-4 mt-2 border-t border-line first:border-0">{children}</h2>
export const UL = ({ children }) => <ul className="list-disc pl-5 space-y-1.5">{children}</ul>
export const A = ({ to, children }) => <Link to={to} className="text-primary hover:underline">{children}</Link>

/** Operator name and contact line, falling back to the in-app Support page while org details are blank. */
export const operator = org.legalName || org.name || 'the operator'
export const Contact = () => org.email
  ? <>by email at <a className="text-primary hover:underline" href={`mailto:${org.email}`}>{org.email}</a> or through the <A to="/support">Support</A> page</>
  : <>through the <A to="/support">Support</A> page</>
