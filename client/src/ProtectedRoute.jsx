import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './auth'

// A gate. Use it around pages that need a login, and optionally a specific role.
//   <Route element={<ProtectedRoute roles={['admin']} />}> ...admin pages... </Route>
export default function ProtectedRoute({ roles }) {
  const { user, loading, loggedOut } = useAuth()
  const location = useLocation()

  if (loading) return <p className="p-8 text-center text-slate-500">Loading...</p>

  if (!user) {
    // The person just chose to log out: send them home, not back to a login form
    if (loggedOut) return <Navigate to="/" replace />
    // Otherwise they need to log in first, and we bring them back here afterwards (e.g. checkout)
    return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  }
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />

  return <Outlet /> // allowed: show the page inside
}
