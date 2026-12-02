import { createContext, useContext } from 'react'

// Two shared "boxes" every page can read (filled by StoreProvider.jsx):
//   TestsContext: the test catalogue from the API
//   CartContext:  the visitor's cart (a list of test ids saved in the browser)
export const TestsContext = createContext(null)
export const CartContext = createContext(null)

export function useTests() {
  return useContext(TestsContext)
}

export function useCart() {
  return useContext(CartContext)
}
