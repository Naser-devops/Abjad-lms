export default function formatDate(value, options = {}, locale = document.documentElement.lang) {
  return new Intl.DateTimeFormat(locale, {
    timeZone: 'Asia/Amman', numberingSystem: 'latn', ...options,
  }).format(new Date(value))
}
