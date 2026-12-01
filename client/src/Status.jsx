// The journey of a booking, in order
const STEPS = [
  ['PLACED', 'Booked'],
  ['COLLECTOR_ASSIGNED', 'Collector assigned'],
  ['ON_THE_WAY', 'On the way'],
  ['SAMPLE_COLLECTED', 'Sample collected'],
  ['IN_LAB', 'In the lab'],
  ['REPORT_READY', 'Report ready'],
]

// A small coloured label, e.g. "On the way"
export function StatusBadge({ status }) {
  const label = status === 'CANCELLED' ? 'Cancelled' : STEPS.find(([key]) => key === status)?.[1] ?? status
  const color =
    status === 'CANCELLED' ? 'bg-slate-100 text-slate-600'
    : status === 'REPORT_READY' ? 'bg-green-100 text-green-800'
    : 'bg-teal-50 text-teal-800'
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${color}`}>{label}</span>
}

// Six dots: filled up to the current step
export function StatusProgress({ status }) {
  if (status === 'CANCELLED') return <p className="text-sm text-slate-500">This booking was cancelled.</p>
  const current = STEPS.findIndex(([key]) => key === status)

  return (
    <ol className="flex items-start" aria-label="Booking progress">
      {STEPS.map(([key, label], index) => {
        const done = index <= current
        return (
          <li key={key} className="relative flex flex-1 flex-col items-center text-center">
            {index > 0 && (
              <span className={`absolute right-1/2 top-2 h-0.5 w-full ${index <= current ? 'bg-teal-600' : 'bg-slate-200'}`} />
            )}
            <span className={`relative z-10 h-4 w-4 rounded-full border-2 ${done ? 'border-teal-600 bg-teal-600' : 'border-slate-300 bg-white'}`} />
            <span className={`mt-1 text-[11px] leading-tight ${index === current ? 'font-semibold text-teal-800' : 'text-slate-500'}`}>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
