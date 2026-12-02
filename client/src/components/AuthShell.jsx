import { Link } from 'react-router-dom'
import Icon from '../icons'
import Logo from './Logo'

const POINTS = [
  'Book lab tests in minutes',
  'A collector visits your home',
  'Download your reports from your account',
]

// The page frame shared by Login and Register: a brand panel on wide screens, just the form on phones
export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen bg-white md:grid-cols-2">
      <div className="relative hidden flex-col justify-between bg-linear-to-br from-teal-800 to-teal-600 p-10 text-white md:flex">
        <Link to="/" aria-label="HomeLab, go to the home page"><Logo light /></Link>
        <div>
          <h2 className="text-3xl font-extrabold leading-tight">Lab tests at your doorstep</h2>
          <ul className="mt-6 space-y-3">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-3 text-teal-50">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20"><Icon name="check" className="h-4 w-4" strokeWidth={2.5} /></span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-teal-100">Your reports are private to you and the lab team.</p>
      </div>

      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <Link to="/" className="mb-8 inline-block md:hidden" aria-label="HomeLab, go to the home page"><Logo /></Link>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          <p className="mt-1 text-slate-600">{subtitle}</p>
          <div className="mt-6">{children}</div>
          <div className="mt-6 text-center text-sm text-slate-600">{footer}</div>
        </div>
      </div>
    </div>
  )
}
