import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/** Starts each page at the top, so a company opens on its header. */
export default function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}
