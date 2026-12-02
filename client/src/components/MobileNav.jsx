import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import Icon from '../icons'
import { useCart } from '../store'
import { money } from '../format'

// The app-style tab bar at the bottom of phone screens.
// Guests see: Home, Tests, Cart, Log in. Patients also get Bookings and an Account tab (where Log out lives).
export function MobileNav() {
  const { user } = useAuth()
  const { count } = useCart()

  const tabs = [
    { to: '/', label: 'Home', icon: 'home', end: true },
    { to: '/tests', label: 'Tests', icon: 'beaker' },
    { to: '/cart', label: 'Cart', icon: 'cart', badge: count },
    ...(user?.role === 'user' ? [{ to: '/dashboard', label: 'Bookings', icon: 'document' }] : []),
    user ? { to: '/account', label: 'Account', icon: 'user' } : { to: '/login', label: 'Log in', icon: 'user' },
  ]

  return (
    <nav aria-label="Quick navigation" className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white md:hidden">
      <ul className="grid" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
        {tabs.map((tab) => (
          <li key={tab.label}>
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                `relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? 'text-teal-700' : 'text-slate-500'}`
              }
            >
              <span className="relative">
                <Icon name={tab.icon} className="h-6 w-6" />
                {tab.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-white">
                    {tab.badge}
                  </span>
                )}
              </span>
              {tab.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// A floating "View cart" bar above the tab bar (phones only), shown while the cart has items
export function CartBar() {
  const { count, total, ready } = useCart()
  const { pathname } = useLocation()
  const hidden = pathname.startsWith('/cart') || pathname.startsWith('/checkout')
  if (count === 0 || hidden) return null

  return (
    <NavLink
      to="/cart"
      className="fixed inset-x-3 bottom-[4.4rem] z-30 flex items-center justify-between rounded-xl bg-teal-700 px-4 py-3 text-white shadow-lg md:hidden"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <span className="text-sm">
        <strong>{count}</strong> {count === 1 ? 'test' : 'tests'} added{ready ? <> · <strong>{money(total)}</strong></> : null}
      </span>
      <span className="inline-flex items-center gap-1 text-sm font-semibold">
        View cart <Icon name="arrowRight" className="h-4 w-4" />
      </span>
    </NavLink>
  )
}
