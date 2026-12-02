import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, downloadFile } from '../api'
import { useAuth } from '../auth'
import { dateTime, money } from '../format'
import Icon from '../icons'
import { StatusBadge, StatusProgress } from '../Status'

export default function Dashboard() {
  const { user } = useAuth()
  const location = useLocation()
  const justBooked = location.state?.booked // set by checkout after a successful booking
  const [bookings, setBookings] = useState(null) // null = still loading
  const [reports, setReports] = useState([])
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0) // changing this number re-fetches the data

  // Fetch my bookings and reports. Runs on first load and whenever reloadKey changes.
  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [b, r] = await Promise.all([api('/bookings'), api('/reports')])
        if (cancelled) return
        setBookings(b.bookings)
        setReports(r.reports)
        setError('')
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => { cancelled = true } // ignore late answers if the page was left
  }, [reloadKey])

  // Refresh every 30 seconds, so progress updates without reloading the page
  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), 30000)
    return () => clearInterval(timer)
  }, [])

  async function cancel(id) {
    if (!window.confirm('Cancel this booking?')) return
    try {
      await api(`/bookings/${id}/cancel`, { method: 'PATCH' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err.message)
    }
  }

  async function download(report) {
    try {
      await downloadFile(`/reports/${report.id}/download`, report.file_name || 'report.pdf')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 pb-28 md:py-8 md:pb-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Hello, {user.name}</h1>
          <p className="text-slate-600">Your bookings and reports</p>
        </div>
        <Link to="/tests" className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
          <Icon name="plus" className="h-4 w-4" /> Book a test
        </Link>
      </div>

      {justBooked && (
        <p role="status" className="mb-4 flex items-start gap-2 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-900">
          <Icon name="checkCircle" className="mt-0.5 h-5 w-5 shrink-0 text-green-700" />
          <span>Booking #{justBooked} is confirmed. A collector will be assigned shortly, and you can follow the progress below.</span>
        </p>
      )}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
      {bookings === null && !error && <div className="h-40 animate-pulse rounded-2xl bg-slate-200" />}

      {bookings && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          You have no bookings yet. <Link to="/tests" className="font-semibold text-teal-700 underline">Book your first test</Link> and a collector will visit your home.
        </div>
      )}

      <div className="space-y-4">
        {bookings?.map((booking) => {
          const bookingReports = reports.filter((r) => r.booking_id === booking.id)
          const canCancel = ['PLACED', 'COLLECTOR_ASSIGNED'].includes(booking.status)
          return (
            <article key={booking.id} className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-slate-900">Booking #{booking.id}</h2>
                  <p className="text-sm text-slate-600">Visit: {dateTime(booking.slot_start)}</p>
                  <p className="text-sm text-slate-600">{booking.line1}, {booking.city} {booking.pincode}</p>
                </div>
                <StatusBadge status={booking.status} />
              </div>

              <StatusProgress status={booking.status} />

              <ul className="mt-4 divide-y divide-slate-100 text-sm">
                {booking.items.map((item) => (
                  <li key={item.test_id} className="flex justify-between py-1.5">
                    <span>{item.name}</span>
                    <span>{money(item.price)}</span>
                  </li>
                ))}
                <li className="flex justify-between py-1.5 font-semibold">
                  <span>Total</span>
                  <span>{money(booking.total_amount)}</span>
                </li>
              </ul>

              {bookingReports.length > 0 && (
                <div className="mt-4 rounded-xl bg-green-50 p-3">
                  <p className="mb-2 text-sm font-medium text-green-900">Your reports</p>
                  {bookingReports.map((report) => (
                    <div key={report.id} className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">
                        {report.file_name} <span className="text-slate-500">({dateTime(report.uploaded_at)})</span>
                      </span>
                      <button onClick={() => download(report)}
                        className="shrink-0 rounded-full bg-green-700 px-4 py-1.5 text-white hover:bg-green-800">
                        Download
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {canCancel && (
                <button onClick={() => cancel(booking.id)}
                  className="mt-4 rounded-full border border-red-300 px-4 py-1.5 text-sm text-red-700 hover:bg-red-50">
                  Cancel booking
                </button>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}
