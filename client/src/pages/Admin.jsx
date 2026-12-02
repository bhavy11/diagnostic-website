import { useEffect, useState } from 'react'
import { api, uploadPdf } from '../api'
import { dateTime, money } from '../format'
import { StatusBadge } from '../Status'

const FILTERS = [
  ['', 'All'],
  ['PLACED', 'Needs collector'],
  ['COLLECTOR_ASSIGNED', 'Assigned'],
  ['ON_THE_WAY', 'On the way'],
  ['SAMPLE_COLLECTED', 'Collected'],
  ['IN_LAB', 'In lab'],
  ['REPORT_READY', 'Done'],
  ['CANCELLED', 'Cancelled'],
]

const MAX_PDF_BYTES = 5 * 1024 * 1024 // must match the backend limit

export default function Admin() {
  const [bookings, setBookings] = useState(null)
  const [collectors, setCollectors] = useState([])
  const [filter, setFilter] = useState('')
  const [picks, setPicks] = useState({}) // bookingId -> chosen collector id
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busyId, setBusyId] = useState(null) // which booking is being changed right now
  const [reloadKey, setReloadKey] = useState(0)

  // The list of collectors for the dropdown (once)
  useEffect(() => {
    api('/admin/collectors').then((d) => setCollectors(d.collectors)).catch((e) => setError(e.message))
  }, [])

  // The bookings: on load, when the filter changes, and after every action
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await api(`/admin/bookings${filter ? `?status=${filter}` : ''}`)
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
  }, [filter, reloadKey])

  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  // Run one admin action on one booking, then refresh the list
  async function run(bookingId, action, successMessage) {
    setBusyId(bookingId)
    setError('')
    setNotice('')
    try {
      await action()
      setNotice(successMessage)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusyId(null)
    }
  }

  const assign = (booking) =>
    run(
      booking.id,
      () => api(`/admin/bookings/${booking.id}/assign`, { method: 'PATCH', body: { collector_id: Number(picks[booking.id]) } }),
      `Collector assigned to booking #${booking.id}.`,
    )

  const markReceived = (booking) =>
    run(booking.id, () => api(`/admin/bookings/${booking.id}/received`, { method: 'PATCH' }), `Booking #${booking.id} marked as received in the lab.`)

  function uploadReport(booking, event) {
    const file = event.target.files[0]
    event.target.value = '' // lets the same file be chosen again later
    if (!file) return
    if (file.type !== 'application/pdf') return setError('Please choose a PDF file.')
    if (file.size > MAX_PDF_BYTES) return setError('The PDF is larger than 5 MB.')
    return run(
      booking.id,
      () => uploadPdf(`/admin/bookings/${booking.id}/report`, file, { filename: file.name }),
      `Report uploaded. Booking #${booking.id} is now ready for the patient.`,
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold">Bookings</h1>
      <p className="mb-4 text-slate-600">Assign collectors, receive samples and upload reports.</p>

      <div className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <button key={value} onClick={() => setFilter(value)}
            className={`rounded-full border px-3 py-1 text-sm ${filter === value ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-300 bg-white hover:bg-slate-100'}`}>
            {label}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="mb-4 rounded bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="mb-4 rounded bg-green-50 px-3 py-2 text-sm text-green-800">{notice}</p>}
      {bookings === null && !error && <p className="text-slate-500">Loading...</p>}
      {bookings && bookings.length === 0 && <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-center text-slate-500">No bookings here.</p>}

      <div className="space-y-4">
        {bookings?.map((b) => {
          const canAssign = ['PLACED', 'COLLECTOR_ASSIGNED'].includes(b.status)
          const canUpload = ['IN_LAB', 'REPORT_READY'].includes(b.status)
          const busy = busyId === b.id
          return (
            <article key={b.id} className="rounded-lg border border-slate-200 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">Booking #{b.id} — {b.patient_name}</h2>
                  <p className="text-sm text-slate-600">Phone: {b.patient_phone || 'not given'}</p>
                  <p className="text-sm text-slate-600">Visit: {dateTime(b.slot_start)}</p>
                  <p className="text-sm text-slate-600">{b.line1}, {b.city} {b.pincode}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>

              <p className="text-sm">
                {b.items.map((i) => i.name).join(', ')} <span className="text-slate-500">· {money(b.total_amount)}</span>
              </p>
              <p className="mt-1 text-sm text-slate-600">Collector: {b.collector_name || 'not assigned yet'}</p>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                {canAssign && (
                  <>
                    <select value={picks[b.id] ?? ''} onChange={(e) => setPicks({ ...picks, [b.id]: e.target.value })}
                      className="rounded-md border border-slate-300 px-2 py-1.5 text-sm">
                      <option value="">Choose collector...</option>
                      {collectors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <button onClick={() => assign(b)} disabled={!picks[b.id] || busy}
                      className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50">
                      {b.collector_id ? 'Reassign' : 'Assign'}
                    </button>
                  </>
                )}

                {b.status === 'SAMPLE_COLLECTED' && (
                  <button onClick={() => markReceived(b)} disabled={busy}
                    className="rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50">
                    Mark received in lab
                  </button>
                )}

                {canUpload && (
                  <label className={`cursor-pointer rounded-md border border-teal-700 px-3 py-1.5 text-sm font-medium text-teal-700 hover:bg-teal-50 ${busy ? 'opacity-50' : ''}`}>
                    {busy ? 'Uploading...' : b.status === 'REPORT_READY' ? 'Upload another report (PDF)' : 'Upload report (PDF)'}
                    <input type="file" accept="application/pdf" className="hidden" disabled={busy}
                      onChange={(e) => uploadReport(b, e)} />
                  </label>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
