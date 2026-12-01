import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import { homePathFor, useAuth } from './auth'
import Layout from './Layout'
import ProtectedRoute from './ProtectedRoute'
import Admin from './pages/Admin'
import AdminCollectors from './pages/AdminCollectors'
import AdminTests from './pages/AdminTests'
import BookTest from './pages/BookTest'
import Collector from './pages/Collector'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import Register from './pages/Register'

// "/" sends each person to their own home page
function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={homePathFor(user.role)} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Everything below needs a login, and shows the top bar */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/" element={<HomeRedirect />} />

              {/* ...and each group also needs the right role */}
              <Route element={<ProtectedRoute roles={['user']} />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/book" element={<BookTest />} />
              </Route>
              <Route element={<ProtectedRoute roles={['admin']} />}>
                <Route path="/admin" element={<Admin />} />
                <Route path="/admin/tests" element={<AdminTests />} />
                <Route path="/admin/collectors" element={<AdminCollectors />} />
              </Route>
              <Route element={<ProtectedRoute roles={['collector']} />}>
                <Route path="/collector" element={<Collector />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
