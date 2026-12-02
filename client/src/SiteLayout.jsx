import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Footer from './components/Footer'
import Header from './components/Header'
import { CartBar, MobileNav } from './components/MobileNav'

// Start every new page at the top (single-page apps keep the old scroll position otherwise)
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

// The shell around every public and patient page: header, content, footer, phone tab bar
export default function SiteLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <ScrollToTop />
      <Header />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartBar />
      <MobileNav />
    </div>
  )
}
