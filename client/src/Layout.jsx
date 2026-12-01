import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from './auth'

// Which links each role sees in the top bar (collectors only have one page)
const NAV_LINKS = {
  user: [['/dashboard', 'My bookings'], ['/book', 'Book a test']],
  admin: [['/admin', 'Bookings'], ['/admin/tests', 'Tests'], ['/admin/collectors', 'Collectors']],
}

// The top bar shown on every page after login
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-semibold text-teal-700">HomeLab Diagnostics</span>
            {NAV_LINKS[user.role] && (
              <nav className="flex gap-4 text-sm">
                {NAV_LINKS[user.role].map(([to, label]) => (
                  <NavLink key={to} to={to}
                    className={({ isActive }) => (isActive ? 'font-semibold text-teal-700' : 'text-slate-600 hover:text-slate-900')}>
                    {label}
                  </NavLink>
                ))}
              </nav>
            )}
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {user.name} <span className="rounded bg-teal-50 px-2 py-0.5 text-teal-700">{user.role}</span>
            </span>
            <button
              onClick={handleLogout}
              className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  )
}
