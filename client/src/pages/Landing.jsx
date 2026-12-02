import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { homePathFor, useAuth } from '../auth'
import { compareCategories } from '../categories'
import HeroArt from '../components/HeroArt'
import TestCard, { TestCardSkeleton } from '../components/TestCard'
import Icon from '../icons'
import { useTests } from '../store'

// Everything written here describes what the system really does. Add real claims
// (accreditation, ratings, service areas) only once they are true for your lab.
const FEATURES = [
  { icon: 'home', title: 'Sample collection at home', text: 'A collector visits at the time you choose. No travelling and no waiting rooms.' },
  { icon: 'document', title: 'Reports in your account', text: 'When your report is ready, download the PDF from My bookings.' },
  { icon: 'shield', title: 'Clear prices', text: 'You see the total before you confirm your booking.' },
  { icon: 'clock', title: 'Track every step', text: 'Follow your booking from booked to report ready.' },
]

const STEPS = [
  { title: 'Choose your tests', text: 'Search or browse by category and add tests to your cart.' },
  { title: 'Pick address and time', text: 'Select where we should come and a time slot that suits you.' },
  { title: 'Collector visits', text: 'A collector arrives, takes the sample, and updates your booking.' },
  { title: 'Download your report', text: 'Your report appears in your account as soon as it is ready.' },
]

const FAQS = [
  { q: 'Do I need to fast before a test?', a: 'It depends on the test. Every test shows its preparation, such as "Fast for 8-10 hours", on its page and in your booking.' },
  { q: 'How do I get my report?', a: 'When the lab uploads it, your booking shows "Report ready". Open My bookings and tap Download to get the PDF.' },
  { q: 'Can I cancel a booking?', a: 'Yes, as long as the sample has not been collected yet. Open My bookings and choose Cancel booking.' },
  { q: 'When do I pay?', a: 'Online payment is not part of this version. You see the total at checkout, and payment is made when the sample is collected.' },
  { q: 'Who can see my reports?', a: 'Only you and the lab team who prepare them. Your password is stored in scrambled form, and nobody can read it.' },
]

// Featured on the home page, in this order (matched by name; any that do not exist are skipped)
const POPULAR_NAMES = [
  'Full Body Checkup',
  'Complete Blood Count (CBC)',
  'HbA1c (Glycated Hemoglobin)',
  'Lipid Profile',
  'Thyroid Profile (T3, T4, TSH)',
  'Liver Function Test (LFT)',
  'Kidney Function Test (KFT)',
  'Vitamin D (25-OH)',
]

// Soft background colours for the category icons (full class names so Tailwind includes them)
const TINTS = [
  'bg-rose-50 text-rose-600',
  'bg-sky-50 text-sky-600',
  'bg-amber-50 text-amber-600',
  'bg-violet-50 text-violet-600',
  'bg-emerald-50 text-emerald-600',
  'bg-cyan-50 text-cyan-600',
]

export default function Landing() {
  const { user } = useAuth()
  const { tests, loading, error, reload } = useTests()
  const navigate = useNavigate()
  const [query, setQuery] = useState('')

  // Staff have no shopping to do: send them to their own page
  if (user && user.role !== 'user') return <Navigate to={homePathFor(user.role)} replace />

  const categoryCounts = new Map()
  tests.forEach((t) => {
    if (t.category) categoryCounts.set(t.category, (categoryCounts.get(t.category) || 0) + 1)
  })
  const categories = [...categoryCounts.entries()].sort((a, b) => compareCategories(a[0], b[0]))
  const byName = new Map(tests.map((t) => [t.name, t]))
  const curated = POPULAR_NAMES.map((name) => byName.get(name)).filter(Boolean)
  const popular = curated.length >= 4 ? curated : tests.slice(0, 8) // fall back to the first few if the usual ones are not in the catalogue

  function search(event) {
    event.preventDefault()
    const term = query.trim()
    navigate(term ? `/tests?q=${encodeURIComponent(term)}` : '/tests')
  }

  return (
    <div>
      {/* ---------- Hero ---------- */}
      <section className="bg-linear-to-b from-teal-50 via-white to-slate-50">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-800 shadow-xs ring-1 ring-teal-100">
              <Icon name="home" className="h-4 w-4" /> Home sample collection
            </span>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-slate-900 md:text-5xl">
              Lab tests at your <span className="text-teal-700">doorstep</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg text-slate-600">
              Book a test in minutes. A collector visits your home, and your report waits in your account.
            </p>

            <form onSubmit={search} role="search" className="mt-6 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-2 shadow-lg ring-1 ring-slate-200">
              <Icon name="search" className="ml-2 h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for a test"
                aria-label="Search tests"
                className="min-w-0 flex-1 bg-transparent py-2 text-base outline-none placeholder:text-slate-400"
              />
              <button type="submit" className="rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800">
                Search
              </button>
            </form>

            {categories.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-slate-500">Popular:</span>
                {categories.slice(0, 4).map(([name]) => (
                  <Link key={name} to={`/tests?category=${encodeURIComponent(name)}`}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 hover:border-teal-600 hover:text-teal-800">
                    {name}
                  </Link>
                ))}
              </div>
            )}
          </div>
          <div className="hidden md:block">
            <HeroArt />
          </div>
        </div>
      </section>

      {/* ---------- Why us ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-8 md:py-12" aria-labelledby="why-heading">
        <h2 id="why-heading" className="sr-only">Why book with HomeLab</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {FEATURES.map((f) => (
            <div key={f.title} className="rounded-2xl border border-slate-200 bg-white p-4 md:p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <Icon name={f.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-semibold text-slate-900">{f.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ---------- Categories ---------- */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-6 md:py-8" aria-labelledby="cat-heading">
          <div className="mb-4 flex items-end justify-between">
            <h2 id="cat-heading" className="text-2xl font-bold text-slate-900">Browse by category</h2>
            <Link to="/tests" className="text-sm font-semibold text-teal-700 hover:underline">View all tests</Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.map(([name, count], index) => (
              <Link key={name} to={`/tests?category=${encodeURIComponent(name)}`}
                className="group flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-4 text-center transition hover:border-teal-600 hover:shadow-md">
                <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${TINTS[index % TINTS.length]}`}>
                  <Icon name={name.toLowerCase() === 'heart' ? 'heart' : 'beaker'} className="h-6 w-6" />
                </span>
                <span className="mt-3 font-semibold text-slate-900">{name}</span>
                <span className="text-xs text-slate-500">{count} {count === 1 ? 'test' : 'tests'}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ---------- Popular tests ---------- */}
      <section className="mx-auto max-w-7xl px-4 py-8" aria-labelledby="popular-heading">
        <div className="mb-4 flex items-end justify-between">
          <h2 id="popular-heading" className="text-2xl font-bold text-slate-900">Popular tests</h2>
          <Link to="/tests" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
            See all <Icon name="arrowRight" className="h-4 w-4" />
          </Link>
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
            <p className="text-red-800">We could not load the tests. {error}</p>
            <button onClick={reload} className="mt-3 rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">Try again</button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading
              ? Array.from({ length: 4 }, (_, i) => <TestCardSkeleton key={i} />)
              : popular.map((t) => <TestCard key={t.id} test={t} />)}
          </div>
        )}
        {!loading && !error && popular.length === 0 && (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-500">
            No tests are available yet. Please check back soon.
          </p>
        )}
      </section>

      {/* ---------- How it works ---------- */}
      <section className="bg-white py-10 md:py-14" aria-labelledby="how-heading">
        <div className="mx-auto max-w-7xl px-4">
          <h2 id="how-heading" className="text-center text-2xl font-bold text-slate-900">How it works</h2>
          <ol className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl bg-slate-50 p-5">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-700 text-sm font-bold text-white">{i + 1}</span>
                <h3 className="mt-3 font-semibold text-slate-900">{s.title}</h3>
                <p className="mt-1 text-sm text-slate-600">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- FAQ ---------- */}
      <section className="mx-auto max-w-3xl px-4 py-10 md:py-14" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-center text-2xl font-bold text-slate-900">Questions people ask</h2>
        <div className="mt-6 space-y-3">
          {FAQS.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-slate-200 bg-white px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-semibold text-slate-900">
                {f.q}
                <Icon name="chevronDown" className="h-5 w-5 shrink-0 text-slate-400 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-slate-600">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* ---------- Call to action ---------- */}
      <section className="mx-auto max-w-7xl px-4 pb-6">
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-linear-to-r from-teal-800 to-teal-600 px-6 py-10 text-center text-white md:flex-row md:justify-between md:text-left">
          <div>
            <h2 className="text-2xl font-bold">Ready to book your test?</h2>
            <p className="mt-1 text-teal-50">It takes about two minutes.</p>
          </div>
          <Link to="/tests" className="rounded-full bg-white px-6 py-3 font-semibold text-teal-800 hover:bg-teal-50">Browse tests</Link>
        </div>
      </section>
    </div>
  )
}
