// Only known YouTube hosts and valid video IDs can become iframe sources.
export function youtubeEmbed(value) {
  try {
    const url = new URL(value)
    if (!['http:', 'https:'].includes(url.protocol)) return null
    const host = url.hostname.toLowerCase()
    let id
    if (host === 'youtu.be') id = url.pathname.split('/')[1]
    else if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'www.youtube-nocookie.com'].includes(host)) {
      if (url.pathname === '/watch') id = url.searchParams.get('v')
      else if (/^\/(embed|shorts|live)\//.test(url.pathname)) id = url.pathname.split('/')[2]
    }
    return /^[A-Za-z0-9_-]{11}$/.test(id ?? '') ? 'https://www.youtube-nocookie.com/embed/' + id : null
  } catch {
    return null
  }
}
