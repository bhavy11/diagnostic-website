import { useEffect, useState } from 'react'
import { api } from '../api'
import { dateTime } from '../format'
import { StatusBadge } from '../Status'

export default function Collector() {
  const [bookings, setBookings] = useState(null)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api('/collector/bookings')
        if (!cancelled) {
          setBookings(data.bookings)
          setError('')
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => { cancelled = true }
  }, [reloadKey])

  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  async function setStatus(booking, status) {
    setBusyId(booking.id)
    setError('')
    try {
      await api(`/collector/bookings/${booking.id}/status`, { method: 'PATCH', body: { status } })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">My pickups</h1>
      <p className="mb-4 text-slate-600">Home visits assigned to you.</p>

      {error && <p role="alert" className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {bookings === null && !error && <p className="text-slate-500">Loading...</p>}
      {bookings && bookings.length === 0 && (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
          No pickups assigned right now.
        </p>
      )}

      <div className="space-y-4">
        {bookings?.map((b) => (
          <article key={b.id} className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold">{dateTime(b.slot_start)}</h2>
                <p className="text-sm">{b.patient_name}</p>
                {b.patient_phone && (
                  <a href={`tel:${b.patient_phone}`} className="text-sm text-teal-700 underline">Call {b.patient_phone}</a>
                )}
              </div>
              <StatusBadge status={b.status} />
            </div>

            <p className="text-sm text-slate-700">{b.line1}, {b.city} {b.pincode}</p>
            <a href={b.maps_url} target="_blank" rel="noreferrer"
              className="mt-2 inline-block rounded-md border border-teal-700 px-3 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50">
              Open in Maps
            </a>

            <ul className="mt-4 space-y-1 text-sm">
              {b.items.map((item) => (
                <li key={item.name}>
                  <span className="font-medium">{item.name}</span>
                  {item.preparation && <span className="text-slate-500"> — {item.preparation}</span>}
                </li>
              ))}
            </ul>

            <div className="mt-4">
              {b.status === 'COLLECTOR_ASSIGNED' && (
                <button onClick={() => setStatus(b, 'ON_THE_WAY')} disabled={busyId === b.id}
                  className="w-full rounded-md bg-teal-700 px-4 py-3 font-medium text-white hover:bg-teal-800 disabled:opacity-60 sm:w-auto">
                  I'm on my way
                </button>
              )}
              {b.status === 'ON_THE_WAY' && (
                <button onClick={() => setStatus(b, 'SAMPLE_COLLECTED')} disabled={busyId === b.id}
                  className="w-full rounded-md bg-green-700 px-4 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-60 sm:w-auto">
                  Sample collected
                </button>
              )}
              {b.status === 'SAMPLE_COLLECTED' && (
                <p className="text-sm text-slate-500">Sample collected. Waiting for the lab to receive it.</p>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
