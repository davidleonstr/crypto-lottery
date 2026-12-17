import { useCallback, useEffect, useState } from 'react'
import { api, when } from '@/api'
import { useAuth } from '@/auth'
import { Alert, Button, Card, Field, Table, Td } from '@/components/ui'

export default function Admins() {
  const { user } = useAuth()
  const [list, setList] = useState([])
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const load = useCallback(() => api('/api/admin/admins').then((d) => setList(d.admins)).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load])

  const create = async (e) => {
    e.preventDefault(); setError(''); setOk('')
    try { await api('/api/admin/admins', { method: 'POST', body: form }); setOk(`${form.email} is now an administrator.`); setForm({ email: '', password: '' }); load() }
    catch (err) { setError(err.message) }
  }
  const remove = async (a) => {
    if (!window.confirm(`Remove administrator access for ${a.email}?`)) return
    try { await api(`/api/admin/admins/${a.id}`, { method: 'DELETE' }); load() } catch (err) { setError(err.message) }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl">Administrators</h1>
      <Alert>{error}</Alert><Alert kind="success">{ok}</Alert>
      <Table head={['Email', 'Created', 'Last sign-in', '']}>
        {list.map((a) => (
          <tr key={a.id}><Td>{a.email}{a.id === user.id && <span className="text-muted"> (you)</span>}</Td><Td>{when(a.created_at)}</Td><Td>{when(a.last_login_at)}</Td>
            <Td>{a.id !== user.id && <Button variant="danger" className="h-8 px-3" onClick={() => remove(a)}>Remove access</Button>}</Td></tr>
        ))}
      </Table>
      <Card className="p-4 sm:p-6 max-w-lg">
        <h2 className="text-lg mb-1">Add an administrator</h2>
        <p className="text-sm text-muted mb-4">If the email already has an account, it is promoted and its password is left unchanged.</p>
        <form onSubmit={create} className="space-y-4">
          <Field label="Email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <Field label="Temporary password" type="password" required minLength={8} autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <Button>Add administrator</Button>
        </form>
      </Card>
    </div>
  )
}
