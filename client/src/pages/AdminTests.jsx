import { useEffect, useState } from 'react'
import { api } from '../api'
import { money } from '../format'
import { inputClass } from '../ui'

const emptyTest = { name: '', price: '', category: '', description: '', preparation: '' }

export default function AdminTests() {
  const [tests, setTests] = useState(null)
  const [prices, setPrices] = useState({}) // testId -> price being typed
  const [form, setForm] = useState(emptyTest)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [importing, setImporting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api('/tests')
        if (!cancelled) setTests(data.tests)
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => { cancelled = true }
  }, [reloadKey])

  async function run(action, message) {
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(message)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value })
  }

  // Adds about 90 common tests in one go. Tests that already exist are never changed.
  async function importStandard() {
    if (!window.confirm('Add about 90 common lab tests with placeholder prices? Tests you already have are not changed, and you can edit every price afterwards.')) return
    setError('')
    setNotice('')
    setImporting(true)
    try {
      const result = await api('/admin/tests/standard-catalogue', { method: 'POST' })
      setNotice(`Added ${result.added} new tests (${result.alreadyThere} were already in your catalogue). Please review the prices: they are placeholders.`)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setImporting(false)
    }
  }

  async function addTest(event) {
    event.preventDefault()
    await run(async () => {
      await api('/tests', {
        method: 'POST',
        body: {
          name: form.name,
          price: Number(form.price),
          category: form.category || undefined,
          description: form.description || undefined,
          preparation: form.preparation || undefined,
        },
      })
      setForm(emptyTest)
    }, 'Test added.')
  }

  const savePrice = (test) =>
    run(async () => {
      await api(`/tests/${test.id}`, { method: 'PUT', body: { price: Number(prices[test.id]) } })
      setPrices((p) => ({ ...p, [test.id]: undefined }))
    }, `Price of "${test.name}" updated.`)

  const hide = (test) => {
    if (!window.confirm(`Hide "${test.name}" from patients? Past bookings keep it.`)) return
    return run(() => api(`/tests/${test.id}`, { method: 'DELETE' }), `"${test.name}" is now hidden.`)
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold">Tests and prices</h1>
        <p className="text-slate-600">What patients can book.</p>
      </div>

      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}

      <section className="rounded-lg border border-teal-200 bg-teal-50 p-5">
        <h2 className="font-semibold text-teal-900">Standard test catalogue</h2>
        <p className="mt-1 text-sm text-teal-900">
          Add about 90 common lab tests: blood studies, diabetes, heart, thyroid, liver, kidney, vitamins, infections, hormones, health packages and more.
          Tests you already have are never changed. <strong>The prices are placeholders, so please set your own.</strong>
        </p>
        <button onClick={importStandard} disabled={importing}
          className="mt-3 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60">
          {importing ? 'Adding tests...' : 'Add standard catalogue'}
        </button>
      </section>

      <form onSubmit={addTest} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
        <h2 className="font-semibold">Add a test</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <input name="name" required placeholder="Test name" className={`${inputClass} sm:col-span-2`} value={form.name} onChange={handleChange} />
          <input name="price" required type="number" min="0" step="0.01" placeholder="Price (₹)" className={inputClass} value={form.price} onChange={handleChange} />
        </div>
        <input name="category" maxLength={60} placeholder="Category, e.g. Diabetes, Heart, Thyroid (optional)" className={inputClass} value={form.category} onChange={handleChange} />
        <input name="description" placeholder="Short description (optional)" className={inputClass} value={form.description} onChange={handleChange} />
        <input name="preparation" placeholder="Preparation, e.g. Fast for 8 hours (optional)" className={inputClass} value={form.preparation} onChange={handleChange} />
        <button type="submit" className="rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800">Add test</button>
      </form>

      {tests === null && !error && <p className="text-slate-500">Loading...</p>}
      <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
        {tests?.map((test) => (
          <div key={test.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-medium">{test.name}</p>
              <p className="text-sm text-slate-500">
                Current price: {money(test.price)}{test.category ? ` · ${test.category}` : ' · no category'}
              </p>
            </div>
            <input type="number" min="0" step="0.01" aria-label={`New price for ${test.name}`} placeholder="New price"
              className="w-28 rounded-md border border-slate-300 px-2 py-1.5 text-sm"
              value={prices[test.id] ?? ''} onChange={(e) => setPrices({ ...prices, [test.id]: e.target.value })} />
            <button onClick={() => savePrice(test)} disabled={!prices[test.id]}
              className="rounded-md border border-teal-700 px-3 py-1.5 text-sm text-teal-700 hover:bg-teal-50 disabled:opacity-40">
              Save price
            </button>
            <button onClick={() => hide(test)} className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
              Hide
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
