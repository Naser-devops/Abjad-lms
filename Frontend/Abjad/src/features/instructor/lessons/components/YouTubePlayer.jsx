import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import { loadYouTubeApi } from '../youtube'

export default function YouTubePlayer({ videoId, onDuration }) {
  const { t } = useTranslation('lessons')
  const container = useRef(null)
  const durationCallback = useRef(onDuration)
  const [failure, setFailure] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => { durationCallback.current = onDuration }, [onDuration])
  useEffect(() => {
    let active = true
    let player
    let timer
    let reported = false
    let playerReady = false
    const host = container.current
    const target = document.createElement('div')
    host.appendChild(target)

    function readDuration(instance) {
      const seconds = instance.getDuration?.()
      if (active && !reported && Number.isFinite(seconds) && seconds > 0) {
        reported = true
        clearInterval(timer)
        durationCallback.current?.(Math.ceil(seconds))
      }
    }

    loadYouTubeApi().then(YT => {
      if (!active) return
      player = new YT.Player(target, {
        videoId, width: '100%', height: '100%',
        playerVars: { playsinline: 1, origin: window.location.origin },
        events: {
          onReady: event => {
            if (!active) return
            playerReady = true
            setReady(true)
            // Duration metadata may arrive after the first playback.
            timer = setInterval(() => readDuration(event.target), 1000)
            readDuration(event.target)
          },
          onStateChange: event => readDuration(event.target),
          onError: () => { if (active) { clearInterval(timer); setFailure(true) } },
        },
      })
    }).catch(() => { if (active) setFailure(true) })
    const timeout = setTimeout(() => {
      if (active && !playerReady) setFailure(true)
    }, 20000)

    return () => {
      active = false
      clearInterval(timer)
      clearTimeout(timeout)
      player?.destroy()
      host.replaceChildren()
    }
  }, [videoId])

  return <div className="space-y-2">
    <div ref={container} className="aspect-video min-h-[200px] w-full overflow-hidden rounded-sm bg-sidebar [&>iframe]:size-full" />
    {!ready && !failure && <p className="text-sm text-muted">{t('playerLoading')}</p>}
    {failure && <ErrorMessage>{t('playerError')}</ErrorMessage>}
  </div>
}
