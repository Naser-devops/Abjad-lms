export default function Logo({ compact, className = '', ...props }) {
  return (
    <span dir="ltr" className={`inline-flex shrink-0 items-center gap-2 font-sans text-primary ${className}`}
      role="img" aria-label="Abjad | أبجد" {...props}>
      <svg width="38" height="40" viewBox="0 0 40 40" fill="currentColor" aria-hidden>
        <path d="M2 10q9 0 16 6v20Q12 31 2 30zM38 10q-9 0-16 6v20q6-5 16-6z" />
        <path fill="var(--sea)" d="M20 0l6 6-6 6-6-6z" />
      </svg>
      {!compact && <>
        <span lang="en" className="text-3xl font-bold tracking-tight">Abjad</span>
        <span lang="ar" className="hidden border-s ps-3 text-xl font-semibold sm:block">أبجد</span>
      </>}
    </span>
  )
}
