import { useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { homePathFor, safeNext, useAuth } from '../auth'
import AuthShell from '../components/AuthShell'
import { buttonClass, inputClass } from '../ui'

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={next || homePathFor(user.role)} replace />

  // One handler for every field: the input's name tells us which part of the form to change
  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      const created = await register({ ...form, phone: form.phone || undefined })
      navigate(next || homePathFor(created.role), { replace: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="It takes less than a minute."
      footer={<>Already registered? <Link to={next ? `/login?next=${encodeURIComponent(next)}` : '/login'} className="font-semibold text-teal-700 hover:underline">Log in</Link></>}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="name">Full name</label>
          <input id="name" name="name" required autoComplete="name" className={inputClass} value={form.name} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} value={form.email} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass} value={form.phone} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={inputClass} value={form.password} onChange={handleChange} />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
        </div>

        {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Creating account...' : 'Create account'}</button>
      </form>
    </AuthShell>
  )
}
