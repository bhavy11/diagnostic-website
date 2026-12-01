import { useEffect, useState } from 'react'
import { api } from '../api'
import { inputClass } from '../ui'

const emptyForm = { name: '', email: '', phone: '', password: '' }

// A random 14-character password from the browser's secure random generator.
// Look-alike characters (0/O, 1/l/I) are left out so it is easy to read out loud.
function generatePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = new Uint8Array(14)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

export default function AdminCollectors() {
  const [collectors, setCollectors] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api('/admin/collectors')
        if (!cancelled) setCollectors(data.collectors)
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => { cancelled = true }
  }, [reloadKey])

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy(true)
    try {
      const data = await api('/admin/collectors', {
        method: 'POST',
        body: { name: form.name, email: form.email, phone: form.phone || undefined, password: form.password },
      })
      setNotice(
        `Account created for ${data.collector.name}. Give them the email and password you just entered. ` +
        'For safety the password is not shown again.',
      )
      setForm(emptyForm)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Collectors</h1>
        <p className="text-slate-600">The people who visit patients' homes to collect samples.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Add a collector</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input name="name" required placeholder="Full name" autoComplete="off" className={inputClass} value={form.name} onChange={handleChange} />
          <input name="phone" type="tel" placeholder="Phone (optional)" autoComplete="off" className={inputClass} value={form.phone} onChange={handleChange} />
        </div>
        <input name="email" type="email" required placeholder="Email (this is their login)" autoComplete="off" className={inputClass} value={form.email} onChange={handleChange} />
        <div className="flex gap-2">
          <input name="password" type="text" required minLength={10} placeholder="Password (at least 10 characters)" autoComplete="off"
            className={inputClass} value={form.password} onChange={handleChange} />
          <button type="button" onClick={() => setForm({ ...form, password: generatePassword() })}
            className="shrink-0 rounded-md border border-slate-300 px-3 text-sm hover:bg-slate-100">
            Generate
          </button>
        </div>
        <p className="text-xs text-slate-500">
          Write the password down or send it securely now. It is stored scrambled and cannot be looked up later.
        </p>

        {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        {notice && <p role="status" className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

        <button type="submit" disabled={busy}
          className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-60">
          {busy ? 'Creating...' : 'Create collector'}
        </button>
      </form>

      <section>
        <h2 className="mb-2 font-semibold">Current collectors</h2>
        {collectors === null && !error && <p className="text-slate-500">Loading...</p>}
        {collectors && collectors.length === 0 && (
          <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">
            No collectors yet. Add the first one above.
          </p>
        )}
        {collectors && collectors.length > 0 && (
          <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
            {collectors.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-slate-600">{c.email}</span>
                <span className="text-slate-500">{c.phone || 'no phone'}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
