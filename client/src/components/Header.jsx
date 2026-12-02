import { useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { homePathFor, useAuth } from '../auth'
import Icon from '../icons'
import { useCart } from '../store'
import Avatar from './Avatar'
import Logo from './Logo'

// The search box used in the header (desktop and mobile)
function SearchBox({ className = '' }) {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  function submit(event) {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/tests?q=${encodeURIComponent(term)}` : '/tests')
  }

  return (
    <form onSubmit={submit} role="search" className={className}>
      <div className="relative">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search tests, e.g. thyroid or sugar"
          aria-label="Search tests"
          className="w-full rounded-full border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-100"
        />
      </div>
    </form>
  )
}

const linkClass = ({ isActive }) =>
  `hidden rounded-full px-3 py-2 text-sm font-medium md:inline-block ${isActive ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`

export default function Header() {
  const { user, logout } = useAuth()
  const { count } = useCart()
  const navigate = useNavigate()
  const onHome = useLocation().pathname === '/' // the landing page already has a big search box
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    await logout()
    setLoggingOut(false)
    navigate('/')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-6">
        <Link to="/" aria-label="HomeLab, go to the home page">
          <Logo />
        </Link>
        <SearchBox className="hidden flex-1 md:block md:max-w-xl" />

        <nav className="ml-auto flex items-center gap-1" aria-label="Main">
          <NavLink to="/tests" className={linkClass}>All tests</NavLink>
          {user?.role === 'user' && <NavLink to="/dashboard" className={linkClass}>My bookings</NavLink>}
          {user && user.role !== 'user' && (
            <Link to={homePathFor(user.role)} className="hidden rounded-full bg-teal-50 px-3 py-2 text-sm font-medium text-teal-800 md:inline-block">
              Staff area
            </Link>
          )}

          {user ? (
            <>
              {/* desktop: who is logged in + Log out */}
              <Link to="/account" className="hidden items-center gap-2 rounded-full py-1 pl-1 pr-3 text-sm font-medium text-slate-700 hover:bg-slate-100 md:inline-flex" title="My account">
                <Avatar name={user.name} />
                <span className="max-w-[8rem] truncate">{user.name.split(' ')[0]}</span>
              </Link>
              <button onClick={handleLogout} disabled={loggingOut}
                className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-60 md:inline-block">
                {loggingOut ? 'Logging out...' : 'Log out'}
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden rounded-full px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 md:inline-block">
                Log in
              </Link>
              <Link to="/register" className="hidden rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 md:inline-block">
                Sign up
              </Link>
            </>
          )}

          <Link to="/cart" aria-label={`Cart, ${count} ${count === 1 ? 'test' : 'tests'}`} className="relative ml-1 rounded-full p-2 text-slate-700 hover:bg-slate-100">
            <Icon name="cart" className="h-6 w-6" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-500 px-1 text-[11px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {/* phone: tap the avatar to reach the account page and Log out */}
          {user && (
            <Link to="/account" aria-label="My account" className="ml-1 md:hidden">
              <Avatar name={user.name} size="h-9 w-9 text-sm" />
            </Link>
          )}
        </nav>
      </div>
      {!onHome && (
        <div className="px-4 pb-3 md:hidden">
          <SearchBox />
        </div>
      )}
    </header>
  )
}
