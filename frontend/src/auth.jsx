import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, clearToken, getToken, setToken } from './api'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [tickets, setTickets] = useState(0)
  const [loading, setLoading] = useState(!!getToken())

  const refresh = useCallback(async () => {
    try {
      const d = await api('/api/me')
      setUser(d.user); setTickets(d.tickets)
    } catch { setUser(null) } finally { setLoading(false) }
  }, [])

  useEffect(() => {
    if (getToken()) refresh()
    const expired = () => setUser(null)
    window.addEventListener('auth:expired', expired)
    return () => window.removeEventListener('auth:expired', expired)
  }, [refresh])

  const login = async (email, password) => {
    const d = await api('/api/auth/login', { method: 'POST', body: { email, password } })
    setToken(d.token); await refresh()
    return d.user
  }
  const logout = () => { clearToken(); setUser(null) }

  return <Ctx.Provider value={{ user, setUser, tickets, loading, login, logout, refresh }}>{children}</Ctx.Provider>
}
