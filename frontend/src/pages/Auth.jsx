import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { api } from '@/api'
import { useAuth } from '@/auth'
import { Alert, AuthShell, Button, Field } from '@/components/ui'

function useForm(initial) {
  const [v, setV] = useState(initial)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setV({ ...v, [k]: e.target.value })
  const run = async (fn) => {
    setBusy(true); setError(''); setInfo('')
    try { await fn() } catch (e) { setError(e.message); return e } finally { setBusy(false) }
  }
  return { v, set, error, info, setInfo, busy, run }
}

export function Login() {
  const f = useForm({ email: '', password: '' })
  const { login } = useAuth()
  const nav = useNavigate()
  const loc = useLocation()
  const submit = (e) => {
    e.preventDefault()
    f.run(async () => {
      try {
        const u = await login(f.v.email, f.v.password)
        nav(loc.state?.from || (u.role === 'admin' ? '/admin' : '/account'), { replace: true })
      } catch (err) {
        if (err.data?.code === 'not_verified') nav(`/verify?email=${encodeURIComponent(f.v.email)}`)
        else throw err
      }
    })
  }
  return (
    <AuthShell title="Sign in" subtitle="Use your email address and password.">
      <form onSubmit={submit} className="space-y-4">
        <Alert>{f.error}</Alert>
        <Field label="Email" type="email" required autoComplete="email" value={f.v.email} onChange={f.set('email')} />
        <Field label="Password" type="password" required autoComplete="current-password" value={f.v.password} onChange={f.set('password')} />
        <Link to="/forgot" className="text-sm text-primary hover:underline">Forgot password?</Link>
        <div className="flex items-center justify-between pt-2">
          <Link to="/register" className="text-sm text-primary hover:underline">Create account</Link>
          <Button loading={f.busy}>Sign in</Button>
        </div>
      </form>
    </AuthShell>
  )
}

export function Register() {
  const f = useForm({ email: '', password: '', confirm: '' })
  const [agree, setAgree] = useState(false)
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    if (f.v.password !== f.v.confirm) return f.run(async () => { throw new Error('Passwords do not match.') })
    f.run(async () => {
      await api('/api/auth/register', { method: 'POST', body: { email: f.v.email, password: f.v.password } })
      nav(`/verify?email=${encodeURIComponent(f.v.email)}`)
    })
  }
  return (
    <AuthShell title="Create your account" subtitle="Your tickets are credited to this account.">
      <form onSubmit={submit} className="space-y-4">
        <Alert>{f.error}</Alert>
        <Field label="Email" type="email" required autoComplete="email" value={f.v.email} onChange={f.set('email')} />
        <Field label="Password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={f.v.password} onChange={f.set('password')} />
        <Field label="Confirm password" type="password" required autoComplete="new-password" value={f.v.confirm} onChange={f.set('confirm')} />
        <label className="flex items-start gap-3 text-sm text-muted">
          <input type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="accent-primary mt-1 shrink-0" />
          <span>I am at least 18 and I accept the <Link to="/terms" target="_blank" className="text-primary hover:underline">Terms and conditions</Link> and the <Link to="/data-usage" target="_blank" className="text-primary hover:underline">Data usage policy</Link>.</span>
        </label>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <Link to="/login" className="text-sm text-primary hover:underline">Sign in instead</Link>
          <Button loading={f.busy}>Create account</Button>
        </div>
      </form>
    </AuthShell>
  )
}

export function Verify() {
  const [sp] = useSearchParams()
  const email = sp.get('email') || ''
  const f = useForm({ email, code: '' })
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    f.run(async () => {
      await api('/api/auth/verify', { method: 'POST', body: f.v })
      nav('/login', { replace: true })
    })
  }
  const resend = () => f.run(async () => {
    await api('/api/auth/resend', { method: 'POST', body: { email: f.v.email } })
    f.setInfo('A new code is on its way.')
  })
  return (
    <AuthShell title="Verify your email" subtitle={`Enter the 6-digit code we sent to ${email || 'your email address'}.`}>
      <form onSubmit={submit} className="space-y-4">
        <Alert>{f.error}</Alert><Alert kind="success">{f.info}</Alert>
        {!email && <Field label="Email" type="email" required value={f.v.email} onChange={f.set('email')} />}
        <Field label="Verification code" inputMode="numeric" maxLength={6} required autoComplete="one-time-code" value={f.v.code} onChange={f.set('code')} />
        <div className="flex items-center justify-between pt-2">
          <button type="button" onClick={resend} className="text-sm text-primary hover:underline">Send a new code</button>
          <Button loading={f.busy}>Verify email</Button>
        </div>
      </form>
    </AuthShell>
  )
}

export function Forgot() {
  const f = useForm({ email: '' })
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    f.run(async () => {
      await api('/api/auth/forgot', { method: 'POST', body: f.v })
      nav(`/reset?email=${encodeURIComponent(f.v.email)}`)
    })
  }
  return (
    <AuthShell title="Reset your password" subtitle="We will email you a code to set a new password.">
      <form onSubmit={submit} className="space-y-4">
        <Alert>{f.error}</Alert>
        <Field label="Email" type="email" required value={f.v.email} onChange={f.set('email')} />
        <div className="flex items-center justify-between pt-2">
          <Link to="/login" className="text-sm text-primary hover:underline">Back to sign in</Link>
          <Button loading={f.busy}>Send code</Button>
        </div>
      </form>
    </AuthShell>
  )
}

export function Reset() {
  const [sp] = useSearchParams()
  const f = useForm({ email: sp.get('email') || '', code: '', password: '' })
  const nav = useNavigate()
  const submit = (e) => {
    e.preventDefault()
    f.run(async () => {
      await api('/api/auth/reset', { method: 'POST', body: f.v })
      nav('/login', { replace: true })
    })
  }
  return (
    <AuthShell title="Choose a new password" subtitle="Enter the code from your email and your new password.">
      <form onSubmit={submit} className="space-y-4">
        <Alert>{f.error}</Alert>
        <Field label="Email" type="email" required value={f.v.email} onChange={f.set('email')} />
        <Field label="Code" inputMode="numeric" maxLength={6} required value={f.v.code} onChange={f.set('code')} />
        <Field label="New password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters" value={f.v.password} onChange={f.set('password')} />
        <div className="flex justify-end pt-2"><Button loading={f.busy}>Update password</Button></div>
      </form>
    </AuthShell>
  )
}
