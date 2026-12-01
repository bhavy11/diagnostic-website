import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Always use port 5173: the backend only accepts requests from http://localhost:5173
  server: { port: 5173, strictPort: true },
})
