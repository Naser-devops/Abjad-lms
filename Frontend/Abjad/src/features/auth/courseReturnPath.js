export function courseReturnPath(path) {
  return typeof path === 'string' && /^\/courses\/[1-9]\d*$/.test(path) ? path : null
}
