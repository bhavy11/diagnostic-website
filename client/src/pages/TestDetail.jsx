import { Link, useNavigate, useParams } from 'react-router-dom'
import TestCard from '../components/TestCard'
import { money } from '../format'
import Icon from '../icons'
import { useCart, useTests } from '../store'

const NEXT_STEPS = [
  'Add the test to your cart and choose an address and time.',
  'A collector visits and takes your sample.',
  'Your report appears in your account when it is ready.',
]

export default function TestDetail() {
  const { id } = useParams()
  const { tests, loading, error } = useTests()
  const cart = useCart()
  const navigate = useNavigate()

  if (loading) {
    return <div className="mx-auto max-w-5xl px-4 py-10"><div className="h-64 animate-pulse rounded-2xl bg-slate-200" /></div>
  }
  const test = tests.find((t) => String(t.id) === id)

  if (error || !test) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{error ? 'We could not load this test' : 'Test not found'}</h1>
        <p className="mt-2 text-slate-600">{error || 'It may have been removed, or the link is wrong.'}</p>
        <Link to="/tests" className="mt-5 inline-block rounded-full bg-teal-700 px-5 py-2.5 font-semibold text-white hover:bg-teal-800">Browse all tests</Link>
      </div>
    )
  }

  const inCart = cart.has(test.id)
  const related = tests.filter((t) => t.id !== test.id && test.category && t.category === test.category).slice(0, 3)

  function bookNow() {
    cart.add(test.id)
    navigate('/cart')
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:py-8">
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-1 text-sm text-slate-500">
        <Link to="/tests" className="hover:text-teal-700">All tests</Link>
        {test.category && (
          <>
            <Icon name="chevronRight" className="h-3.5 w-3.5" />
            <Link to={`/tests?category=${encodeURIComponent(test.category)}`} className="hover:text-teal-700">{test.category}</Link>
          </>
        )}
      </nav>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-5 md:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            {test.category && <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">{test.category}</span>}
            <h1 className="mt-3 text-2xl font-bold text-slate-900 md:text-3xl">{test.name}</h1>
            {test.description && <p className="mt-3 text-slate-600">{test.description}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="flex items-center gap-2 font-semibold text-slate-900">
              <Icon name="clock" className="h-5 w-5 text-teal-700" /> Preparation
            </h2>
            <p className="mt-2 text-slate-700">{test.preparation || 'No special preparation is listed for this test.'}</p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 md:p-6">
            <h2 className="font-semibold text-slate-900">What happens next</h2>
            <ol className="mt-3 space-y-3">
              {NEXT_STEPS.map((step, i) => (
                <li key={step} className="flex gap-3 text-slate-700">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-700 text-xs font-bold text-white">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <aside className="md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <p className="text-sm text-slate-500">Price</p>
            <p className="text-3xl font-extrabold text-slate-900">{money(test.price)}</p>
            <p className="mt-1 text-xs text-slate-500">Home sample collection included in this price.</p>

            {inCart ? (
              <div className="mt-4 space-y-2">
                <Link to="/cart" className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800">
                  Go to cart <Icon name="arrowRight" className="h-4 w-4" />
                </Link>
                <button onClick={() => cart.remove(test.id)} className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50">
                  Remove from cart
                </button>
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                <button onClick={bookNow} className="w-full rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800">Book now</button>
                <button onClick={() => cart.add(test.id)} className="w-full rounded-xl border border-teal-700 px-4 py-2.5 text-sm font-semibold text-teal-800 hover:bg-teal-50">
                  Add to cart
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="mt-10" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-3 text-xl font-bold text-slate-900">More in {test.category}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((t) => <TestCard key={t.id} test={t} />)}
          </div>
        </section>
      )}
    </div>
  )
}
