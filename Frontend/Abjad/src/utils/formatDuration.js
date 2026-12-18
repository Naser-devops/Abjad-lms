export default function formatDuration(seconds, locale = document.documentElement.lang) {
  const format = new Intl.NumberFormat(locale, {
    minimumIntegerDigits: 2, numberingSystem: 'latn', useGrouping: false,
  })
  return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, Math.floor(seconds % 60)]
    .map(number => format.format(number)).join(':')
}
