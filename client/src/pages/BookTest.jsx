import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { money, toLocalInput } from '../format'
import { buttonClass, inputClass } from '../ui'

const emptyAddress = { label: '', line1: '', city: '', pincode: '', lat: '', lng: '' }

export default function BookTest() {
  const navigate = useNavigate()
  const [tests, setTests] = useState([])
  const [addresses, setAddresses] = useState([])
  const [loading, setLoading] = useState(true)

  const [selected, setSelected] = useState([]) // ids of the ticked tests
  const [addressId, setAddressId] = useState('')
  const [slot, setSlot] = useState('')
  const [showAddressForm, setShowAddressForm] = useState(false)
  const [newAddress, setNewAddress] = useState(emptyAddress)

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  // Earliest time the user may pick: one hour from when the page opened
  const [minSlot] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)))

  // Load the test catalog and my saved addresses once
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [t, a] = await Promise.all([api('/tests'), api('/addresses')])
        if (cancelled) return
        setTests(t.tests)
        setAddresses(a.addresses)
        if (a.addresses.length > 0) setAddressId(String(a.addresses[0].id))
        else setShowAddressForm(true) // nothing saved yet: show the form straight away
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  function toggleTest(id) {
    setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))
  }

  // Display only. The server works out the real total again from its own prices.
  const estimatedTotal = tests.filter((t) => selected.includes(t.id)).reduce((sum, t) => sum + Number(t.price), 0)

  function handleAddressChange(event) {
    setNewAddress({ ...newAddress, [event.target.name]: event.target.value })
  }

  // Ask the browser for the current location, so the collector gets an exact map pin
  function useMyLocation() {
    if (!navigator.geolocation) return setError('Your browser cannot share its location.')
    navigator.geolocation.getCurrentPosition(
      (pos) => setNewAddress((a) => ({ ...a, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) })),
      () => setError('Location permission was denied. You can still type the address.'),
    )
  }

  async function saveAddress(event) {
    event.preventDefault()
    setError('')
    try {
      const body = {
        label: newAddress.label || undefined,
        line1: newAddress.line1,
        city: newAddress.city,
        pincode: newAddress.pincode,
        lat: newAddress.lat === '' ? undefined : Number(newAddress.lat),
        lng: newAddress.lng === '' ? undefined : Number(newAddress.lng),
      }
      const data = await api('/addresses', { method: 'POST', body })
      setAddresses([...addresses, data.address])
      setAddressId(String(data.address.id))
      setNewAddress(emptyAddress)
      setShowAddressForm(false)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    if (selected.length === 0) return setError('Please choose at least one test.')
    if (!addressId) return setError('Please choose or add an address.')
    if (!slot) return setError('Please choose a date and time for the visit.')

    setBusy(true)
    try {
      await api('/bookings', {
        method: 'POST',
        // Only IDs and the time: no prices. The server decides the price.
        body: { address_id: Number(addressId), slot_start: new Date(slot).toISOString(), test_ids: selected },
      })
      navigate('/dashboard')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <p className="text-slate-500">Loading...</p>

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      <div>
        <Link to="/dashboard" className="text-sm text-teal-700 underline">← Back to my bookings</Link>
        <h1 className="mt-2 text-2xl font-semibold">Book a home blood test</h1>
        <p className="text-slate-600">Choose your tests, tell us where to come, and pick a time.</p>
      </div>

      {/* 1. Tests */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">1. Choose tests</h2>
        {tests.length === 0 && <p className="text-slate-500">No tests are available right now.</p>}
        <div className="grid gap-3 sm:grid-cols-2">
          {tests.map((test) => (
            <label key={test.id}
              className={`flex cursor-pointer gap-3 rounded-lg border p-4 ${selected.includes(test.id) ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white'}`}>
              <input type="checkbox" className="mt-1 h-4 w-4 accent-teal-600"
                checked={selected.includes(test.id)} onChange={() => toggleTest(test.id)} />
              <span className="flex-1">
                <span className="flex justify-between gap-2 font-medium">
                  <span>{test.name}</span><span>{money(test.price)}</span>
                </span>
                {test.description && <span className="block text-sm text-slate-600">{test.description}</span>}
                {test.preparation && <span className="block text-xs text-slate-500">Preparation: {test.preparation}</span>}
              </span>
            </label>
          ))}
        </div>
      </section>

      {/* 2. Address */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">2. Where should the collector come?</h2>
        {addresses.length > 0 && (
          <div className="mb-3 space-y-2">
            {addresses.map((a) => (
              <label key={a.id}
                className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${String(a.id) === addressId ? 'border-teal-600 bg-teal-50' : 'border-slate-200 bg-white'}`}>
                <input type="radio" name="address" className="mt-1 accent-teal-600"
                  checked={String(a.id) === addressId} onChange={() => setAddressId(String(a.id))} />
                <span className="text-sm">
                  {a.label && <strong>{a.label}: </strong>}{a.line1}, {a.city} {a.pincode}
                  {a.lat && <span className="ml-1 text-xs text-teal-700">(map pin saved)</span>}
                </span>
              </label>
            ))}
          </div>
        )}

        {!showAddressForm && (
          <button type="button" onClick={() => setShowAddressForm(true)} className="text-sm text-teal-700 underline">
            + Add a new address
          </button>
        )}

        {showAddressForm && (
          // Enter inside this box must not submit the whole booking form by accident
          <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4"
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="label" placeholder="Label (Home, Office...)" className={inputClass} value={newAddress.label} onChange={handleAddressChange} />
              <input name="pincode" placeholder="Pincode" className={inputClass} value={newAddress.pincode} onChange={handleAddressChange} />
            </div>
            <input name="line1" placeholder="Flat, building, street" className={inputClass} value={newAddress.line1} onChange={handleAddressChange} />
            <input name="city" placeholder="City" className={inputClass} value={newAddress.city} onChange={handleAddressChange} />
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <button type="button" onClick={useMyLocation} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-100">
                Use my current location
              </button>
              {newAddress.lat && <span className="text-teal-700">Pin saved: {newAddress.lat}, {newAddress.lng}</span>}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={saveAddress}
                disabled={!newAddress.line1 || !newAddress.city || !newAddress.pincode}
                className="rounded-md bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 disabled:opacity-50">
                Save address
              </button>
              {addresses.length > 0 && (
                <button type="button" onClick={() => setShowAddressForm(false)} className="rounded-md border border-slate-300 px-4 py-2 text-sm">
                  Cancel
                </button>
              )}
            </div>
          </div>
        )}
      </section>

      {/* 3. Time */}
      <section>
        <h2 className="mb-3 text-lg font-semibold">3. Pick a date and time</h2>
        <input type="datetime-local" min={minSlot} value={slot} onChange={(e) => setSlot(e.target.value)} className={`${inputClass} max-w-xs`} />
      </section>

      {error && <p role="alert" className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="sticky bottom-0 -mx-4 flex items-center justify-between gap-4 border-t border-slate-200 bg-white px-4 py-3">
        <div>
          <p className="text-xs text-slate-500">Estimated total</p>
          <p className="text-lg font-semibold">{money(estimatedTotal)}</p>
        </div>
        <button type="submit" disabled={busy} className={`${buttonClass} max-w-xs`}>
          {busy ? 'Booking...' : 'Confirm booking'}
        </button>
      </div>
    </form>
  )
}
