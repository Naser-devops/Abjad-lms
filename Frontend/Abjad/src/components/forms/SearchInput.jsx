import { useTranslation } from 'react-i18next'
import Input from './Input'

export default function SearchInput(props) {
  const { t } = useTranslation()
  return <Input type="search" label={t('search')} {...props} />
}
