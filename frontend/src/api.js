const TOKEN_KEY = 'tickets_token'
export const getToken = () => localStorage.getItem(TOKEN_KEY)
export const setToken = (t) => localStorage.setItem(TOKEN_KEY, t)
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) })
  let data = {}
  try { data = await res.json() } catch { /* empty body */ }
  if (!res.ok) {
    if (res.status === 401 && token) { clearToken(); window.dispatchEvent(new Event('auth:expired')) }
    const e = new Error(data.error || 'Something went wrong. Please try again.')
    e.status = res.status; e.data = data
    throw e
  }
  return data
}

export const usd = (v) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(v))
export const num = (v) => new Intl.NumberFormat('en-US').format(Number(v))
export const when = (iso) => (iso ? new Date(iso).toLocaleString() : '—')
export const avatarUrl = (u) => u?.photo_url || '/assets/person.png'
