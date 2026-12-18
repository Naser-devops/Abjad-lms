export default function getYouTubeId(videoUrl) {
  let url

  try {
    url = new URL(videoUrl)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null
  if (url.username || url.password || url.port) return null

  const host = url.hostname
  let id = ''

  if (host === 'youtu.be' || host === 'www.youtu.be') {
    id = url.pathname.slice(1)
  } else if (host === 'youtube.com' || host === 'www.youtube.com' || host === 'm.youtube.com') {
    if (url.pathname === '/watch') {
      id = url.searchParams.get('v')
    } else if (url.pathname.startsWith('/embed/')) {
      id = url.pathname.slice('/embed/'.length)
    } else if (url.pathname.startsWith('/shorts/')) {
      id = url.pathname.slice('/shorts/'.length)
    }
  }

  // Build the player URL only from a valid 11-character YouTube ID.
  if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null

  return id
}
