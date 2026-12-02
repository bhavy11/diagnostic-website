import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api'
import { CartContext, TestsContext, useTests } from './store'

const CART_KEY = 'homelab-cart'

// Read the saved cart. Browsers can block storage (private mode), so never let this throw.
function readStoredCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY))
    return Array.isArray(saved) ? saved.filter((id) => Number.isInteger(id)) : []
  } catch {
    return []
  }
}

// Loads the catalogue once for the whole site
function TestsProvider({ children }) {
  const [state, setState] = useState({ tests: [], loading: true, error: '' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    api('/tests')
      .then((data) => {
        if (!cancelled) setState({ tests: data.tests, loading: false, error: '' })
      })
      .catch((err) => {
        if (!cancelled) setState((s) => ({ ...s, loading: false, error: err.message }))
      })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])
  const value = useMemo(() => ({ ...state, reload }), [state, reload])
  return <TestsContext.Provider value={value}>{children}</TestsContext.Provider>
}

// The cart stores ONLY test ids. Names and prices are always read live from the catalogue,
// so a price change shows up immediately, and a test the admin has hidden drops out by itself.
function CartProvider({ children }) {
  const { tests, loading, error } = useTests()
  const [ids, setIds] = useState(readStoredCart)

  // Save every change
  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(ids))
    } catch {
      // storage unavailable: the cart still works for this visit
    }
  }, [ids])

  // Keep two open tabs in step with each other
  useEffect(() => {
    function onStorage(event) {
      if (event.key === CART_KEY) setIds(readStoredCart())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const value = useMemo(() => {
    const ready = !loading && !error
    const byId = new Map(tests.map((t) => [t.id, t]))
    // Only trust the catalogue once it has loaded; until then keep every saved id
    const items = ready ? ids.filter((id) => byId.has(id)).map((id) => byId.get(id)) : []
    const totalPaise = items.reduce((sum, t) => sum + Math.round(Number(t.price) * 100), 0)
    return {
      ids,
      items,
      ready,
      count: ready ? items.length : ids.length,
      total: totalPaise / 100, // for display only: the server recalculates the real total
      has: (id) => ids.includes(id),
      add: (id) => setIds((current) => (current.includes(id) ? current : [...current, id])),
      remove: (id) => setIds((current) => current.filter((x) => x !== id)),
      clear: () => setIds([]),
    }
  }, [ids, tests, loading, error])

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default function StoreProvider({ children }) {
  return (
    <TestsProvider>
      <CartProvider>{children}</CartProvider>
    </TestsProvider>
  )
}
