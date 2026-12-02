import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { compareCategories } from '../categories'
import TestCard, { TestCardSkeleton } from '../components/TestCard'
import Icon from '../icons'
import { useTests } from '../store'

const SORTS = [
  ['name', 'Name (A to Z)'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
]

export default function TestsPage() {
  const { tests, loading, error, reload } = useTests()
  const [params, setParams] = useSearchParams()

  // The filters live in the web address (?q=...&category=...), so a filtered page can be shared or bookmarked
  const q = params.get('q') ?? ''
  const category = params.get('category') ?? ''
  const sort = params.get('sort') ?? 'name'

  function update(changes) {
    const next = new URLSearchParams(params)
    Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)))
    setParams(next, { replace: true })
  }

  const categories = useMemo(() => [...new Set(tests.map((t) => t.category).filter(Boolean))].sort(compareCategories), [tests])

  const results = useMemo(() => {
    const term = q.trim().toLowerCase()
    const filtered = tests.filter((t) => {
      if (category && t.category !== category) return false
      if (!term) return true
      return [t.name, t.description, t.category].some((field) => field && field.toLowerCase().includes(term))
    })
    const sorted = [...filtered]
    if (sort === 'price-asc') sorted.sort((a, b) => Number(a.price) - Number(b.price))
    else if (sort === 'price-desc') sorted.sort((a, b) => Number(b.price) - Number(a.price))
    else sorted.sort((a, b) => a.name.localeCompare(b.name))
    return sorted
  }, [tests, q, category, sort])

  const chip = (active) =>
    `shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${active ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-teal-600'}`

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-8">
      <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">Lab tests</h1>
      <p className="mt-1 text-slate-600">Choose one or more tests. You pick the address and time at checkout.</p>

      <div className="relative mt-5 max-w-xl">
        <Icon name="search" className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => update({ q: e.target.value })}
          placeholder="Search by test name or category"
          aria-label="Search tests"
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
        />
      </div>

      {categories.length > 0 && (
        <div className="scrollbar-none -mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filter by category">
          <button onClick={() => update({ category: '' })} className={chip(!category)} aria-pressed={!category}>All</button>
          {categories.map((c) => (
            <button key={c} onClick={() => update({ category: c })} className={chip(category === c)} aria-pressed={category === c}>{c}</button>
          ))}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-600" aria-live="polite">
          {loading ? 'Loading tests...' : `${results.length} ${results.length === 1 ? 'test' : 'tests'}`}
        </p>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Sort
          <select value={sort} onChange={(e) => update({ sort: e.target.value === 'name' ? '' : e.target.value })}
            className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm">
            {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>

      {error ? (
        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
          <p className="text-red-800">We could not load the tests. {error}</p>
          <button onClick={reload} className="mt-3 rounded-full bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800">Try again</button>
        </div>
      ) : (
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {loading
            ? Array.from({ length: 8 }, (_, i) => <TestCardSkeleton key={i} />)
            : results.map((t) => <TestCard key={t.id} test={t} />)}
        </div>
      )}

      {!loading && !error && results.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="font-semibold text-slate-800">No tests match your search</p>
          <p className="mt-1 text-sm text-slate-500">Try a different word, or clear the filters.</p>
          <button onClick={() => setParams({}, { replace: true })} className="mt-4 rounded-full bg-teal-700 px-5 py-2 text-sm font-semibold text-white hover:bg-teal-800">
            Clear filters
          </button>
        </div>
      )}
    </div>
  )
}
