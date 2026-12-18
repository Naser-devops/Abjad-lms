import { useTranslation } from 'react-i18next'
import Button from './Button'

export default function LanguageSwitcher(props) {
  const { t, i18n } = useTranslation()
  const next = i18n.language === 'ar' ? 'en' : 'ar'
  return <Button variant="ghost" size="sm" lang={next} onClick={() => i18n.changeLanguage(next)} {...props}>
    {t('language')}
  </Button>
}
