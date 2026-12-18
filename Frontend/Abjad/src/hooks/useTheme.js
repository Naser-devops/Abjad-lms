import { useSyncExternalStore } from 'react'

const root = document.documentElement
const system = matchMedia('(prefers-color-scheme: dark)')
const current = () => root.dataset.theme
let override = false

function subscribe(refresh) {
  // Keep every toggle in sync with the pre-paint setting.
  const observer = new MutationObserver(refresh)
  observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] })
  function followSystem() {
    if (override) return
    try {
      if (['light', 'dark'].includes(localStorage.getItem('abjad-theme'))) return
    } catch { /* Storage is optional. */ }
    root.dataset.theme = root.style.colorScheme = system.matches ? 'dark' : 'light'
  }
  system.addEventListener('change', followSystem)
  return () => {
    observer.disconnect()
    system.removeEventListener('change', followSystem)
  }
}

export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, current)
  function toggle() {
    const next = current() === 'dark' ? 'light' : 'dark'
    override = true
    root.dataset.theme = root.style.colorScheme = next
    try { localStorage.setItem('abjad-theme', next) } catch { /* Session only. */ }
  }
  return { theme, toggle }
}
