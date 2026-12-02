import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from './auth'
import Logo from './components/Logo'

// Which menu each staff role sees (collectors have just one page, so no menu)
const NAV_LINKS = {
  admin: [['/admin', 'Bookings'], ['/admin/tests', 'Tests'], ['/admin/collectors', 'Collectors']],
}

// The frame for staff screens (admin and collector). Built phone-first, because collectors
// work from their phones: logo and Log out on top, a swipeable pill menu underneath.
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const links = NAV_LINKS[user.role] ?? []

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Logo />
          <div className="flex items-center gap-2 text-sm">
            <span className="hidden text-slate-600 sm:inline">{user.name}</span>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium capitalize text-teal-800">{user.role}</span>
            <button onClick={handleLogout} className="rounded-full border border-slate-300 px-3.5 py-1.5 font-medium hover:bg-slate-100">
              Log out
            </button>
          </div>
        </div>
        {links.length > 0 && (
          <nav aria-label="Staff menu" className="scrollbar-none mx-auto flex max-w-5xl gap-2 overflow-x-auto px-4 pb-3">
            {links.map(([to, label]) => (
              <NavLink key={to} to={to} end
                className={({ isActive }) =>
                  `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${isActive ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 md:py-8">
        <Outlet />
      </main>
    </div>
  )
}
