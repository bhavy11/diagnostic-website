import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { homePathFor, useAuth } from '../auth'
import Avatar from '../components/Avatar'
import Icon from '../icons'

// "My account": who is logged in, quick links, and the Log out button (the only place phones can log out)
export default function Account() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const isPatient = user.role === 'user'

  async function handleLogout() {
    setBusy(true)
    await logout()
    navigate('/', { replace: true })
  }

  const links = isPatient
    ? [['/dashboard', 'My bookings', 'document'], ['/tests', 'Book a test', 'beaker'], ['/cart', 'My cart', 'cart']]
    : [[homePathFor(user.role), 'Go to the staff area', 'home'], ['/tests', 'Browse tests', 'beaker']]

  return (
    <div className="mx-auto max-w-lg px-4 py-6 pb-28 md:py-10 md:pb-10">
      <h1 className="text-2xl font-bold text-slate-900">My account</h1>

      <div className="mt-5 flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Avatar name={user.name} size="h-14 w-14 text-xl" />
        <div className="min-w-0">
          <p className="truncate text-lg font-semibold text-slate-900">{user.name}</p>
          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium capitalize text-teal-800">
            {isPatient ? 'patient' : user.role}
          </span>
        </div>
      </div>

      <dl className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white text-sm">
        <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-slate-500">Email</dt><dd className="truncate font-medium text-slate-800">{user.email}</dd></div>
        <div className="flex justify-between gap-4 px-5 py-3"><dt className="text-slate-500">Phone</dt><dd className="font-medium text-slate-800">{user.phone || 'Not given'}</dd></div>
      </dl>

      <ul className="mt-4 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {links.map(([to, label, icon]) => (
          <li key={to}>
            <Link to={to} className="flex items-center justify-between gap-3 px-5 py-3.5 text-slate-800 hover:bg-slate-50">
              <span className="flex items-center gap-3"><Icon name={icon} className="h-5 w-5 text-teal-700" />{label}</span>
              <Icon name="chevronRight" className="h-4 w-4 text-slate-400" />
            </Link>
          </li>
        ))}
      </ul>

      <button onClick={handleLogout} disabled={busy}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl border border-red-300 bg-white px-4 py-3 font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60">
        <Icon name="logout" className="h-5 w-5" /> {busy ? 'Logging out...' : 'Log out'}
      </button>
    </div>
  )
}
