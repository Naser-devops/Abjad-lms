// Match the exact hosts, paths and video ID accepted by LessonRequest.
export function lessonVideoId(value) {
  try {
    const authority = /^https?:\/\/([^/?#]+)/i.exec(value)?.[1]
    if (!authority || /[:@]/.test(authority)) return null
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port) return null
    let id
    if (['youtu.be', 'www.youtu.be'].includes(url.hostname)) {
      id = url.pathname.slice(1)
    } else if (['youtube.com', 'www.youtube.com', 'm.youtube.com'].includes(url.hostname)) {
      if (url.pathname === '/watch') id = url.searchParams.has('v[]') ? null : url.searchParams.getAll('v').at(-1)
      else id = url.pathname.match(/^\/(embed|shorts)\/([^/]+)$/)?.[2]
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id ?? '') ? id : null
  } catch {
    return null
  }
}

export function savedVideoId(lesson) {
  return /^[A-Za-z0-9_-]{11}$/.test(lesson.video_id ?? '') ? lesson.video_id : lessonVideoId(lesson.video_url)
}

let apiPromise
export function loadYouTubeApi() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (apiPromise) return apiPromise

  // Share one script and preserve an existing readiness callback.
  apiPromise = new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady
    let script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]')
    const timeout = setTimeout(() => reject(new Error('YouTube timeout')), 15000)
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timeout)
      resolve(window.YT)
      previous?.()
    }
    if (!script) {
      script = document.createElement('script')
      script.src = 'https://www.youtube.com/iframe_api'
      script.async = true
      document.head.appendChild(script)
    }
    script.addEventListener('error', () => {
      clearTimeout(timeout)
      reject(new Error('YouTube unavailable'))
    }, { once: true })
  })
  return apiPromise
}
