import { CircleUserRound } from 'lucide-react'

export default function Avatar({ src, name, size = 40, className = '', ...props }) {
  return <span className={`inline-grid shrink-0 place-items-center overflow-hidden rounded-full bg-surface-hover text-primary ${className}`}
    style={{ width: size, height: size }} {...props}>
    {src ? <img src={src} alt={name || ''} className="size-full object-cover" /> :
      <CircleUserRound role={name ? 'img' : undefined} aria-label={name} aria-hidden={!name} />}
  </span>
}
