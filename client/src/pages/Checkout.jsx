import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { money } from '../format'
import Icon from '../icons'
import { useCart, useTests } from '../store'
import { inputClass } from '../ui'

// Visit windows. The slot starts at `hour` and lasts two hours.
const SLOTS = [
  { hour: 6, label: '6 - 8 AM' },
  { hour: 8, label: '8 - 10 AM' },
  { hour: 10, label: '10 AM - 12 PM' },
  { hour: 12, label: '12 - 2 PM' },
  { hour: 14, label: '2 - 4 PM' },
  { hour: 16, label: '4 - 6 PM' },
]
const LEAD_TIME_MS = 60 * 60 * 1000 // a slot must start at least one hour from now
const emptyAddress = { label: '', line1: '', city: '', pincode: '', lat: '', lng: '' }

// The next 7 days, starting today at midnight
function buildDays() {
  const base = new Date()
  base.setHours(0, 0, 0, 0)
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(base)
    day.setDate(base.getDate() + i)
    return day
  })
}

function SectionTitle({ number, children }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 text-lg font-semibold text-slate-900">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">{number}</span>
      {children}
    </h2>
  )
}

export default function Checkout() {
  const cart = useCart()
  const { reload } = useTests()
  const navigate = useNavigate()

  const [days] = useState(buildDays)
  const [now] = useState(() => Date.now())
  const slotStart = (dayIndex, hour) => {
    const d = new Date(days[dayIndex])
    d.setHours(hour, 0, 0, 0)
    return d
  }
  const isOpen = (dayIndex, hour) => slotStart(dayIndex, hour).getTime() >= now + LEAD_TIME_MS

  const [addresses, setAddresses] = useState([])
  const [addressesLoading, setAddressesLoading] = useState(true)
  const [addressId, setAddressId] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [newAddress, setNewAddress] = useState(emptyAddress)
  // Start on the first day that still has a bookable slot (late in the evening, "today" has none)
  const [dayIndex, setDayIndex] = useState(() => Math.max(0, days.findIndex((_, i) => SLOTS.some((s) => isOpen(i, s.hour)))))
  const [slotHour, setSlotHour] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api('/addresses')
        if (cancelled) return
        setAddresses(data.addresses)
        if (data.addresses.length > 0) setAddressId(String(data.addresses[0].id))
        else setShowForm(true)
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setAddressesLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  function changeAddress(event) {
    setNewAddress({ ...newAddress, [event.target.name]: event.target.value })
  }

  // Optional: pin the exact spot so the collector's map opens right at the door
  function useMyLocation() {
    if (!navigator.geolocation) return setError('Your browser cannot share its location.')
    navigator.geolocation.getCurrentPosition(
      (pos) => setNewAddress((a) => ({ ...a, lat: pos.coords.latitude.toFixed(6), lng: pos.coords.longitude.toFixed(6) })),
      () => setError('Location permission was denied. You can still type the address.'),
    )
  }

  async function saveAddress() {
    setError('')
    try {
      const data = await api('/addresses', {
        method: 'POST',
        body: {
          label: newAddress.label || undefined,
          line1: newAddress.line1,
          city: newAddress.city,
          pincode: newAddress.pincode,
          lat: newAddress.lat === '' ? undefined : Number(newAddress.lat),
          lng: newAddress.lng === '' ? undefined : Number(newAddress.lng),
        },
      })
      setAddresses((list) => [...list, data.address])
      setAddressId(String(data.address.id))
      setNewAddress(emptyAddress)
      setShowForm(false)
    } catch (err) {
      setError(err.message)
    }
  }

  function pickDay(index) {
    setDayIndex(index)
    setSlotHour(null) // a slot picked for another day may not exist on this one
  }

  async function confirm() {
    setError('')
    setBusy(true)
    try {
      const data = await api('/bookings', {
        method: 'POST',
        // Only ids and the time. The server looks up the prices and works out the total itself.
        body: {
          address_id: Number(addressId),
          slot_start: slotStart(dayIndex, slotHour).toISOString(),
          test_ids: cart.items.map((t) => t.id),
        },
      })
      cart.clear()
      navigate('/dashboard', { replace: true, state: { booked: data.booking.id } })
    } catch (err) {
      setError(err.message)
      reload() // the catalogue may have changed (a test hidden, a price edited)
    } finally {
      setBusy(false)
    }
  }

  if (!cart.ready) {
    return <div className="mx-auto max-w-5xl px-4 py-10"><div className="h-64 animate-pulse rounded-2xl bg-slate-200" /></div>
  }
  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Nothing to check out yet</h1>
        <p className="mt-2 text-slate-600">Add at least one test to your cart first.</p>
        <Link to="/tests" className="mt-5 inline-block rounded-full bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">Browse tests</Link>
      </div>
    )
  }

  const missing = !addressId ? 'Choose or add an address' : slotHour === null ? 'Choose a time slot' : ''

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-28 md:py-8 md:pb-8">
      <Link to="/cart" className="text-sm text-teal-700 hover:underline">← Back to cart</Link>
      <h1 className="mt-2 text-2xl font-bold text-slate-900 md:text-3xl">Checkout</h1>

      {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="mt-5 grid gap-6 md:grid-cols-3">
        {/* min-w-0 lets this grid cell shrink to the screen, so the date chips scroll inside their own row */}
        <div className="min-w-0 space-y-5 md:col-span-2">
          {/* 1. Address */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="addr-title">
            <div id="addr-title"><SectionTitle number="1">Where should we collect the sample?</SectionTitle></div>
            {addressesLoading && <div className="h-16 animate-pulse rounded-xl bg-slate-100" />}

            {addresses.length > 0 && (
              <div className="space-y-2">
                {addresses.map((a) => (
                  <label key={a.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${String(a.id) === addressId ? 'border-teal-600 bg-teal-50' : 'border-slate-200 hover:border-slate-300'}`}>
                    <input type="radio" name="address" className="mt-1 accent-teal-700"
                      checked={String(a.id) === addressId} onChange={() => setAddressId(String(a.id))} />
                    <span className="text-sm">
                      {a.label && <strong className="mr-1">{a.label}:</strong>}{a.line1}, {a.city} {a.pincode}
                      {a.lat && <span className="ml-1 inline-flex items-center gap-0.5 text-xs text-teal-700"><Icon name="pin" className="h-3 w-3" /> pin saved</span>}
                    </span>
                  </label>
                ))}
              </div>
            )}

            {!showForm && !addressesLoading && (
              <button type="button" onClick={() => setShowForm(true)} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
                <Icon name="plus" className="h-4 w-4" /> Add a new address
              </button>
            )}

            {showForm && (
              // Pressing Enter in these boxes must not submit anything by accident
              <div className="mt-3 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4" onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault() }}>
                <div className="grid gap-3 sm:grid-cols-2">
                  <input name="label" placeholder="Label (Home, Office...)" aria-label="Label" className={inputClass} value={newAddress.label} onChange={changeAddress} />
                  <input name="pincode" placeholder="Pincode" aria-label="Pincode" inputMode="numeric" className={inputClass} value={newAddress.pincode} onChange={changeAddress} />
                </div>
                <input name="line1" placeholder="Flat, building, street" aria-label="Address line" autoComplete="street-address" className={inputClass} value={newAddress.line1} onChange={changeAddress} />
                <input name="city" placeholder="City" aria-label="City" autoComplete="address-level2" className={inputClass} value={newAddress.city} onChange={changeAddress} />
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <button type="button" onClick={useMyLocation} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 hover:bg-slate-100">
                    <Icon name="pin" className="h-4 w-4" /> Use my current location
                  </button>
                  {newAddress.lat && <span className="text-teal-700">Pin saved</span>}
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={saveAddress}
                    disabled={!newAddress.line1 || !newAddress.city || !newAddress.pincode}
                    className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
                    Save address
                  </button>
                  {addresses.length > 0 && (
                    <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm">Cancel</button>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* 2. Date and time */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5" aria-labelledby="slot-title">
            <div id="slot-title"><SectionTitle number="2">Choose date and time</SectionTitle></div>

            <div className="scrollbar-none -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="group" aria-label="Date">
              {days.map((day, i) => {
                const hasSlot = SLOTS.some((s) => isOpen(i, s.hour))
                const active = i === dayIndex
                return (
                  <button key={day.toISOString()} type="button" disabled={!hasSlot} onClick={() => pickDay(i)} aria-pressed={active}
                    className={`flex w-20 shrink-0 flex-col items-center rounded-xl border px-2 py-2.5 text-sm ${active ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white hover:border-teal-600'} disabled:cursor-not-allowed disabled:opacity-40`}>
                    <span className="text-xs">{i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : day.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                    <strong>{day.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</strong>
                  </button>
                )
              })}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Time slot">
              {SLOTS.map((s) => {
                const open = isOpen(dayIndex, s.hour)
                const active = slotHour === s.hour
                return (
                  <button key={s.hour} type="button" disabled={!open} onClick={() => setSlotHour(s.hour)} aria-pressed={active}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium ${active ? 'border-teal-700 bg-teal-50 text-teal-900 ring-1 ring-teal-700' : 'border-slate-200 bg-white hover:border-teal-600'} disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400 disabled:line-through`}>
                    {s.label}
                  </button>
                )
              })}
            </div>
            <p className="mt-3 text-xs text-slate-500">Slots start at least one hour from now.</p>
          </section>
        </div>

        {/* Summary */}
        <aside className="md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Order summary</h2>
            <ul className="mt-3 divide-y divide-slate-100 text-sm">
              {cart.items.map((t) => (
                <li key={t.id} className="flex justify-between gap-3 py-2">
                  <span className="text-slate-700">{t.name}</span>
                  <span className="shrink-0">{money(t.price)}</span>
                </li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900">
              <span>Total</span><span>{money(cart.total)}</span>
            </div>
            <p className="mt-2 text-xs text-slate-500">Home sample collection is included. You pay when the sample is collected.</p>

            <button onClick={confirm} disabled={busy || !!missing}
              className="mt-4 w-full rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? 'Booking...' : 'Confirm booking'}
            </button>
            {missing && <p className="mt-2 text-center text-xs text-amber-700">{missing}</p>}
          </div>
        </aside>
      </div>
    </div>
  )
}
