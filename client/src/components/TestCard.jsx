import { Link } from 'react-router-dom'
import { money } from '../format'
import Icon from '../icons'
import { useCart } from '../store'

// One test in a grid: name, short description, preparation, price and Add to cart
export default function TestCard({ test }) {
  const cart = useCart()
  const inCart = cart.has(test.id)

  return (
    <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md">
      {test.category && (
        <span className="mb-2 w-fit rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">{test.category}</span>
      )}
      <h3 className="font-semibold leading-snug text-slate-900">
        <Link to={`/tests/${test.id}`} className="hover:text-teal-700">{test.name}</Link>
      </h3>
      {test.description && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{test.description}</p>}
      {test.preparation && (
        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500">
          <Icon name="clock" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{test.preparation}</span>
        </p>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <p className="text-lg font-bold text-slate-900">{money(test.price)}</p>
        {inCart ? (
          <button
            onClick={() => cart.remove(test.id)}
            aria-label={`Remove ${test.name} from cart`}
            className="inline-flex items-center gap-1.5 rounded-full border border-teal-700 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800 hover:bg-teal-100"
          >
            <Icon name="check" className="h-4 w-4" strokeWidth={2.5} /> Added
          </button>
        ) : (
          <button
            onClick={() => cart.add(test.id)}
            aria-label={`Add ${test.name} to cart`}
            className="rounded-full bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
          >
            Add to cart
          </button>
        )}
      </div>
    </article>
  )
}

// A grey placeholder shown while tests are loading
export function TestCardSkeleton() {
  return (
    <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4" aria-hidden="true">
      <div className="mb-3 h-4 w-20 rounded-full bg-slate-200" />
      <div className="mb-2 h-5 w-3/4 rounded bg-slate-200" />
      <div className="mb-1 h-3 w-full rounded bg-slate-100" />
      <div className="mb-6 h-3 w-2/3 rounded bg-slate-100" />
      <div className="flex items-center justify-between">
        <div className="h-6 w-16 rounded bg-slate-200" />
        <div className="h-9 w-28 rounded-full bg-slate-200" />
      </div>
    </div>
  )
}
