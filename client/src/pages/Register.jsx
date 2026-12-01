import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { homePathFor, useAuth } from '../auth'
import { buttonClass, inputClass } from '../ui'

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (user) return <Navigate to={homePathFor(user.role)} replace />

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
      navigate(homePathFor(created.role))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto mt-12 max-w-sm px-4">
      <h1 className="mb-1 text-2xl font-semibold text-teal-700">Create your account</h1>
      <p className="mb-6 text-slate-500">It takes less than a minute.</p>

      <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-slate-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="name">Full name</label>
          <input id="name" name="name" required autoComplete="name" className={inputClass}
            value={form.name} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="email">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={inputClass}
            value={form.email} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" className={inputClass}
            value={form.phone} onChange={handleChange} />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password"
            className={inputClass} value={form.password} onChange={handleChange} />
          <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
        </div>

        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

        <button type="submit" disabled={busy} className={buttonClass}>
          {busy ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="mt-4 text-center text-sm text-slate-600">
        Already registered? <Link to="/login" className="text-teal-700 underline">Log in</Link>
      </p>
    </div>
  )
}
