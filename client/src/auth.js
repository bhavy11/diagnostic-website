import { createContext, useContext } from 'react'

// The shared "who is logged in" box. AuthProvider (AuthContext.jsx) fills it.
export const AuthContext = createContext(null)

export function useAuth() {
  return useContext(AuthContext)
}

// Where each role lands after logging in
export function homePathFor(role) {
  if (role === 'admin') return '/admin'
  if (role === 'collector') return '/collector'
  return '/dashboard'
}
