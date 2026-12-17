import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Home from './pages/Home'
import { Login, Register, Verify, Forgot, Reset } from './pages/Auth'
import Checkout from './pages/Checkout'
import OrderPage from './pages/OrderPage'
import Notifications from './pages/Notifications'
import Notify from './pages/admin/Notify'
import Support from './pages/Support'
import Account from './pages/Account'
import About from './pages/About'
import Terms from './pages/Terms'
import Privacy from './pages/Privacy'
import AdminLayout from './pages/admin/AdminLayout'
import Dashboard from './pages/admin/Dashboard'
import { UsersPage, OrdersPage } from './pages/admin/Lists'
import Compose from './pages/admin/Compose'
import Admins from './pages/admin/Admins'

function Guard({ admin, children }) {
  const { user, loading } = useAuth()
  const loc = useLocation()
  if (loading) return <p className="p-10 text-center text-muted">Loading…</p>
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="terms" element={<Terms />} />
        <Route path="data-usage" element={<Privacy />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="verify" element={<Verify />} />
        <Route path="forgot" element={<Forgot />} />
        <Route path="reset" element={<Reset />} />
        <Route path="checkout" element={<Guard><Checkout /></Guard>} />
        <Route path="orders/:id" element={<Guard><OrderPage /></Guard>} />
        <Route path="account" element={<Guard><Account /></Guard>} />
        <Route path="notifications" element={<Guard><Notifications /></Guard>} />
        <Route path="support" element={<Guard><Support key="user" /></Guard>} />
        <Route path="admin" element={<Guard admin><AdminLayout /></Guard>}>
          <Route index element={<Dashboard />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="orders" element={<OrdersPage />} />
          <Route path="email" element={<Compose />} />
          <Route path="notifications" element={<Notify />} />
          <Route path="issues" element={<Support key="admin" admin />} />
          <Route path="admins" element={<Admins />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}