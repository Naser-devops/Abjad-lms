import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

const siteName = 'Abjad | أبجد'

export default function RoutePageContext() {
  const { pathname, hash } = useLocation()
  const { t, i18n } = useTranslation('navigation')
  const lastFocusedPath = useRef(pathname)

  useEffect(() => {
    const root = document.getElementById('root')
    if (!root) return

    function updatePage() {
      const landmark = root.querySelector('main, [role="main"]')
      const heading = landmark?.querySelector('h1')
      if (!heading) return
      const title = heading.textContent.trim()
      const role = pathname.split('/')[1]
      const roleTitle = ['admin', 'instructor', 'student'].includes(role) ? ' · ' + t(role) : ''
      document.title = title ? title + roleTitle + ' · ' + siteName : siteName

      if (lastFocusedPath.current !== pathname) {
        lastFocusedPath.current = pathname
        if (!hash) landmark.focus({ preventScroll: true })
      }
    }

    // Route chunks and records may render a heading after the first commit.
    const observer = new MutationObserver(updatePage)
    observer.observe(root, { childList: true, characterData: true, subtree: true })
    const frame = requestAnimationFrame(updatePage)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [pathname, hash, t, i18n.language])

  return null
}
