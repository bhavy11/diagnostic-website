import { Link } from 'react-router-dom'
import { money } from '../format'
import Icon from '../icons'
import { useCart, useTests } from '../store'

export default function Cart() {
  const cart = useCart()
  const { loading, error, reload } = useTests()

  if (loading || (!cart.ready && !error)) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-8">
        <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-slate-900">We could not load your cart</h1>
        <p className="mt-2 text-slate-600">{error}</p>
        <button onClick={reload} className="mt-5 rounded-full bg-teal-700 px-5 py-2.5 font-semibold text-white hover:bg-teal-800">Try again</button>
      </div>
    )
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-700">
          <Icon name="cart" className="h-8 w-8" />
        </span>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-2 text-slate-600">Add the tests you need and we will take care of the rest.</p>
        <Link to="/tests" className="mt-5 inline-block rounded-full bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">Browse tests</Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-32 md:py-8 md:pb-8">
      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
        Your cart <span className="text-lg font-medium text-slate-500">({cart.items.length} {cart.items.length === 1 ? 'test' : 'tests'})</span>
      </h1>

      <div className="mt-5 grid gap-6 md:grid-cols-3">
        <ul className="space-y-3 md:col-span-2">
          {cart.items.map((t) => (
            <li key={t.id} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="min-w-0 flex-1">
                {t.category && <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-800">{t.category}</span>}
                <h2 className="mt-1 font-semibold leading-snug text-slate-900">
                  <Link to={`/tests/${t.id}`} className="hover:text-teal-700">{t.name}</Link>
                </h2>
                {t.preparation && (
                  <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                    <Icon name="clock" className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t.preparation}
                  </p>
                )}
              </div>
              <div className="flex flex-col items-end gap-2">
                <p className="font-bold text-slate-900">{money(t.price)}</p>
                <button onClick={() => cart.remove(t.id)} aria-label={`Remove ${t.name} from cart`}
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-red-700 hover:bg-red-50">
                  <Icon name="trash" className="h-4 w-4" /> Remove
                </button>
              </div>
            </li>
          ))}
          <li>
            <Link to="/tests" className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 hover:underline">
              <Icon name="plus" className="h-4 w-4" /> Add more tests
            </Link>
          </li>
        </ul>

        <aside className="md:sticky md:top-24 md:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-semibold text-slate-900">Order summary</h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-slate-600">Tests ({cart.items.length})</dt><dd>{money(cart.total)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-600">Home sample collection</dt><dd className="text-teal-700">Included</dd></div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-base font-bold text-slate-900"><dt>Total</dt><dd>{money(cart.total)}</dd></div>
            </dl>
            <Link to="/checkout" className="mt-4 hidden w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 md:flex">
              Proceed to checkout <Icon name="arrowRight" className="h-4 w-4" />
            </Link>
            <p className="mt-3 text-xs text-slate-500">You will choose your address and time slot next.</p>
          </div>
        </aside>
      </div>

      {/* phones: a sticky checkout bar above the tab bar */}
      <div className="fixed inset-x-3 bottom-[4.4rem] z-30 md:hidden">
        <Link to="/checkout" className="flex items-center justify-between rounded-xl bg-teal-700 px-4 py-3 text-white shadow-lg">
          <span><span className="block text-xs text-teal-100">Total</span><strong className="text-lg">{money(cart.total)}</strong></span>
          <span className="inline-flex items-center gap-1 font-semibold">Checkout <Icon name="arrowRight" className="h-4 w-4" /></span>
        </Link>
      </div>
    </div>
  )
}
