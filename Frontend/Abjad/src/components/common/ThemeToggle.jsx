import { Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import useTheme from '../../hooks/useTheme'
import Button from './Button'

export default function ThemeToggle(props) {
  const { theme, toggle } = useTheme()
  const { t } = useTranslation()
  const Icon = theme === 'dark' ? Sun : Moon
  return <Button variant="ghost" size="icon" onClick={toggle} aria-label={t(theme === 'dark' ? 'light' : 'dark')}
    startIcon={<Icon size={20} />} {...props} />
}
