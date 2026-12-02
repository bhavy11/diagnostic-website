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

// "Log in, then take me back to where I was going" needs a safe redirect.
// Only same-site paths are allowed ("/checkout"), never "https://evil.example" or "//evil.example".
export function safeNext(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : null
}
