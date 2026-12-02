import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import Layout from './Layout'
import ProtectedRoute from './ProtectedRoute'
import SiteLayout from './SiteLayout'
import StoreProvider from './StoreProvider'
import Account from './pages/Account'
import Admin from './pages/Admin'
import AdminCollectors from './pages/AdminCollectors'
import AdminTests from './pages/AdminTests'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Collector from './pages/Collector'
import Dashboard from './pages/Dashboard'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import TestDetail from './pages/TestDetail'
import TestsPage from './pages/TestsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <StoreProvider>
          <Routes>
            {/* The storefront: public pages, plus the patient's own pages */}
            <Route element={<SiteLayout />}>
              <Route path="/" element={<Landing />} />
              <Route path="/tests" element={<TestsPage />} />
              <Route path="/tests/:id" element={<TestDetail />} />
              <Route path="/cart" element={<Cart />} />
              <Route element={<ProtectedRoute roles={['user']} />}>
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/dashboard" element={<Dashboard />} />
              </Route>
              {/* any logged-in person: who am I + Log out (this is how phone users log out) */}
              <Route element={<ProtectedRoute />}>
                <Route path="/account" element={<Account />} />
              </Route>
              <Route path="/book" element={<Navigate to="/tests" replace />} />
            </Route>

            {/* Login and sign-up have their own full-page design */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Staff areas: no shop, just their tools */}
            <Route element={<ProtectedRoute roles={['admin']} />}>
              <Route element={<Layout />}>
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/tests" element={<AdminTests />} />
                <Route path="/admin/collectors" element={<AdminCollectors />} />
              </Route>
            </Route>
            <Route element={<ProtectedRoute roles={['collector']} />}>
              <Route element={<Layout />}>
                <Route path="/collector" element={<Collector />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </StoreProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
