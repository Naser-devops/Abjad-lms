import { Outlet } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Logo from '../components/common/Logo'
import ThemeToggle from '../components/common/ThemeToggle'
import LanguageSwitcher from '../components/common/LanguageSwitcher'

function Arch() {
  return <svg viewBox="0 0 520 460" className="max-h-96 w-full" aria-hidden="true" direction="ltr">
    <defs>
      <pattern id="tile" width="82" height="82" patternUnits="userSpaceOnUse">
        <path d="M0 0H82V82H0Z M0 41L41 0 82 41 41 82Z M12 12H70V70H12Z"
          stroke="var(--mint)" fill="none" opacity=".25" />
      </pattern>
      <linearGradient id="sky" x2="1" y2="1">
        <stop stopColor="var(--mint)" /><stop offset="1" stopColor="var(--sea)" />
      </linearGradient>
    </defs>
    <circle cx="260" cy="238" r="218" fill="url(#tile)" />
    {[1, .92, .84].map(scale => <path key={scale} transform={`translate(260 420) scale(${scale})`}
      d="M-188 0V-175Q-188 -300 0 -410Q188 -300 188 -175V0Z"
      fill={scale === .84 ? 'url(#sky)' : 'none'} stroke="var(--mint)" />)}
    <path d="M282 180a34 34 0 1 1-44-49 31 31 0 0 0 44 49" fill="var(--soft)" />
    <path fill="var(--teal)" d="M0 420Q120 258 267 356T520 329V420Z" />
    <path fill="var(--deep)" d="M0 395Q152 457 316 347T520 391V420H0Z" />
    <text x="260" y="285" fontSize="60" textAnchor="middle" lang="ar"
      fontWeight="700" fill="var(--deep)">أهلًا وسهلًا</text>
    {[[104,103],[432,82],[457,273],[45,307]].map(([x,y]) =>
      <path key={x} fill="var(--mint)" transform={`translate(${x} ${y})`}
        d="M0 -19Q1 -1 16 0Q1 1 0 19Q-1 1 -16 0Q-1 -1 0 -19" />)}
  </svg>
}

export default function AuthLayout() {
  const { t } = useTranslation()
  return <main tabIndex={-1} className="grid min-h-dvh bg-surface desk:grid-cols-2">
    <div className="ink hidden content-center justify-items-center gap-6 p-8 desk:grid">
      <Logo /><Arch /><p className="text-xl font-semibold">{t('motto')}</p>
    </div>
    <div className="grid min-w-0 justify-items-center p-4 sm:p-8 desk:items-center">
      <div className="reveal grid w-full min-w-0 max-w-[420px] content-start gap-6">
        <div className="flex flex-wrap items-center justify-between">
          <Logo className="desk:hidden" />
          <div className="ms-auto flex"><LanguageSwitcher /><ThemeToggle /></div>
        </div>
        <Outlet />
      </div>
    </div>
  </main>
}
