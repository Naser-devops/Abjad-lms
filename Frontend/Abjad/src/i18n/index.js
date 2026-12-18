import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import encommon from '../locales/en/common.json'
import ennavigation from '../locales/en/navigation.json'
import envalidation from '../locales/en/validation.json'
import arcommon from '../locales/ar/common.json'
import arnavigation from '../locales/ar/navigation.json'
import arvalidation from '../locales/ar/validation.json'

const root = document.documentElement
// Update language and reading direction together for portals and native controls.
i18n.on('languageChanged', language => {
  root.lang = language
  root.dir = i18n.dir(language)
  try { localStorage.setItem('abjad-language', language) } catch { /* Session only. */ }
})

i18n.use(initReactI18next).init({
  resources: {
    en: { common: encommon, navigation: ennavigation, validation: envalidation },
    ar: { common: arcommon, navigation: arnavigation, validation: arvalidation },
  },
  supportedLngs: ['en', 'ar'],
  lng: root.lang,
  fallbackLng: 'en',
  defaultNS: 'common',
  interpolation: { escapeValue: false },
})

export default i18n
