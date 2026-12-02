// The one place that talks to our backend.
// Vite exposes variables that start with VITE_ as import.meta.env.VITE_...
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000'

// A "not logged in" (401) reply on a page that needs a login means the session ended (it lasts 7 days).
// Tell the rest of the app so it can sign the person out cleanly and send them to the login page.
// Logging in itself and the "am I logged in?" check answer 401 normally, so they are left alone.
function reportIfSessionEnded(path, status) {
  if (status === 401 && !path.startsWith('/auth/login') && !path.startsWith('/auth/me') && !path.startsWith('/auth/logout')) {
    window.dispatchEvent(new Event('auth:expired'))
  }
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(API_URL + path, {
    method,
    credentials: 'include', // send and receive the login cookie
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  let data = null
  try {
    data = await res.json()
  } catch {
    // some replies have no body; that is fine
  }

  if (!res.ok) {
    reportIfSessionEnded(path, res.status)
    const error = new Error(data?.message || 'Something went wrong. Please try again.')
    error.status = res.status
    throw error
  }
  return data
}

// Upload a PDF as raw bytes (the backend reads the request body directly).
// `query` becomes the part after "?", e.g. { filename: 'cbc.pdf', notes: 'normal' }
export async function uploadPdf(path, file, query = {}) {
  const queryString = new URLSearchParams(query).toString()
  const res = await fetch(`${API_URL}${path}${queryString ? `?${queryString}` : ''}`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    // no body
  }
  if (!res.ok) {
    reportIfSessionEnded(path, res.status)
    throw new Error(data?.message || 'Upload failed. Please try again.')
  }
  return data
}

// Download a protected file (like a report PDF). A plain link cannot send our login cookie
// to the backend, so we fetch it ourselves and hand the bytes to the browser as a download.
export async function downloadFile(path, fileName) {
  const res = await fetch(API_URL + path, { credentials: 'include' })
  if (!res.ok) {
    reportIfSessionEnded(path, res.status)
    throw new Error('Could not download the file.')
  }
  const url = URL.createObjectURL(await res.blob())
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
