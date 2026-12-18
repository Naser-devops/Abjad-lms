export default function formatCurrency(value, currency, locale = document.documentElement.lang) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency, numberingSystem: 'latn' }).format(value)
}
