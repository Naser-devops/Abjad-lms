import { useState } from 'react'
import { ImageOff } from 'lucide-react'

export default function ContentImage({ src, alt = '', className = '' }) {
  const [failedSource, setFailedSource] = useState(null)
  return <div className={`relative grid overflow-hidden rounded-sm bg-surface-hover text-muted ${className}`}>
    {src && failedSource !== src ? <img src={src} alt={alt} onError={() => setFailedSource(src)}
      className="absolute inset-0 size-full object-cover" /> : <ImageOff aria-hidden className="m-auto" size={24} />}
  </div>
}
