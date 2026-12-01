import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from './auth'

// A gate. Use it around pages that need a login, and optionally a specific role.
//   <Route element={<ProtectedRoute roles={['admin']} />}> ...admin pages... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()

  if (loading) return <p className="p-8 text-center text-slate-500">Loading...</p>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />

  return <Outlet /> // allowed: show the page inside
}
