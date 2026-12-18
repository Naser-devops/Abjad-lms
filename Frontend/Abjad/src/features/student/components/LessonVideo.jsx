import { useEffect, useRef, useState } from 'react'
import api from '../../../api/axios'
import { useTranslation } from 'react-i18next'
import { ExternalLink } from 'lucide-react'
import { getLesson } from '../api/coursePlayer'
import getYouTubeId from '../utils/getYouTubeId'
import Button from '../../../components/common/Button'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'

// Playback still works through the iframe if the optional analytics API is blocked.
function usePlaybackTime(frame, videoId, enrollmentId, lessonId) {
  useEffect(() => {
    if (!videoId || !enrollmentId || !frame.current) return
    const iframe = frame.current
    const src = 'https://www.youtube.com/iframe_api'
    if (!window.YT?.Player && !document.querySelector('script[src="' + src + '"]')) {
      const script = document.createElement('script')
      script.src = src
      script.async = true
      document.head.appendChild(script)
    }

    let player
    let ticks = 0
    let playingSince = null
    let pending = 0
    const url = '/api/student/enrollments/' + enrollmentId + '/lessons/' + lessonId + '/watch'
    function flush() {
      const seconds = Math.min(30, Math.floor(pending / 1000))
      if (seconds < 1) return
      pending -= seconds * 1000
      // A missing sample must never block playback or mark the lesson complete.
      api.post(url, { seconds }).catch(() => {})
    }
    function sample(playing) {
      const now = performance.now()
      if (playingSince !== null) pending += Math.min(2000, now - playingSince)
      playingSince = playing ? now : null
      if (!playing || pending >= 15000) flush()
    }
    const timer = setInterval(() => {
      if (!player && window.YT?.Player) {
        player = new window.YT.Player(iframe, {
          events: { onStateChange: event => sample(event.data === 1) },
        })
      }
      if (!player && ++ticks >= 30) clearInterval(timer)
      if (player?.getPlayerState) sample(player.getPlayerState() === 1)
    }, 1000)
    return () => {
      clearInterval(timer)
      sample(false)
      player?.destroy?.()
    }
  }, [frame, videoId, enrollmentId, lessonId])
}

export default function LessonVideo({ courseId, enrollmentId, lesson, children }) {
  const frame = useRef(null)
  const { t } = useTranslation()
  const [videoId, setVideoId] = useState('')
  const [errorKey, setErrorKey] = useState('')
  const [attempt, setAttempt] = useState(0)
  usePlaybackTime(frame, videoId, enrollmentId, lesson.id)

  useEffect(() => {
    const controller = new AbortController()

    async function loadVideo() {
      try {
        const details = await getLesson(courseId, lesson.id, controller.signal)

        if (controller.signal.aborted) return

        const id = getYouTubeId(details.video_url)

        if (id) {
          setVideoId(id)
        } else {
          setErrorKey('validation:invalidLessonVideo')
        }
      } catch (error) {
        if (controller.signal.aborted) return

        const status = error.response?.status

        if (status === 401 || status === 419) {
          setErrorKey('validation:myCoursesSignIn')
        } else if (status === 403) {
          setErrorKey('validation:lessonAccess')
        } else if (status === 404) {
          setErrorKey('validation:lessonNotFound')
        } else {
          setErrorKey('validation:videoLoadFailed')
        }
      }
    }

    loadVideo()

    return () => {
      controller.abort()
    }
  }, [courseId, lesson.id, attempt])

  function retry() {
    setErrorKey('')
    setAttempt(attempt + 1)
  }

  if (errorKey) {
    return (
      <div className="grid min-h-48 place-content-center justify-items-center gap-3 rounded-md bg-background p-4 text-center">
        <ErrorMessage>{t(errorKey)}</ErrorMessage>
        <Button variant="outline" onClick={retry}>{t('retry')}</Button>
      </div>
    )
  }

  if (!videoId) {
    return <Loader label={t('loadingLessonVideo')} className="aspect-video w-full rounded-md bg-background" />
  }

  return (
    <div className="space-y-3">
      <iframe
        className="block aspect-video min-h-[200px] w-full rounded-md border-0 bg-sidebar"
        title={lesson.title}
        ref={frame}
        src={'https://www.youtube.com/embed/' + videoId + '?enablejsapi=1&origin=' + encodeURIComponent(window.location.origin)}
        referrerPolicy="strict-origin-when-cross-origin"
        allow="encrypted-media; picture-in-picture"
        allowFullScreen
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <a
          href={'https://www.youtube.com/watch?v=' + videoId}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline underline-offset-4"
        >
          {t('watchOnYouTube')}
          <ExternalLink size={16} aria-hidden="true" />
        </a>
        {children}
      </div>
    </div>
  )
}
