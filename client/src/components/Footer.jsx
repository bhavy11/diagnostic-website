import { Link } from 'react-router-dom'
import { homePathFor, useAuth } from '../auth'
import Logo from './Logo'

export default function Footer() {
  const { user } = useAuth()

  return (
    <footer className="mt-12 bg-slate-900 text-slate-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-3 max-w-sm text-sm text-slate-400">
            Book lab tests online and have your sample collected at home. Track every step and download your reports from your account.
          </p>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Explore</h3>
          <ul className="space-y-2 text-sm">
            <li><Link to="/tests" className="hover:text-white">All tests</Link></li>
            <li><Link to="/cart" className="hover:text-white">Cart</Link></li>
            {user?.role === 'user' && <li><Link to="/dashboard" className="hover:text-white">My bookings</Link></li>}
          </ul>
        </div>
        <div>
          <h3 className="mb-3 text-sm font-semibold text-white">Account</h3>
          <ul className="space-y-2 text-sm">
            {user ? (
              <>
                <li><Link to="/account" className="hover:text-white">My account</Link></li>
                {user.role !== 'user' && <li><Link to={homePathFor(user.role)} className="hover:text-white">Staff area</Link></li>}
              </>
            ) : (
              <>
                <li><Link to="/login" className="hover:text-white">Log in</Link></li>
                <li><Link to="/register" className="hover:text-white">Create an account</Link></li>
              </>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <p className="mx-auto max-w-7xl px-4 py-4 pb-24 text-xs text-slate-500 md:pb-4">
          Test results are for information and should be discussed with a doctor. They are not a diagnosis or medical advice.
        </p>
      </div>
    </footer>
  )
}
