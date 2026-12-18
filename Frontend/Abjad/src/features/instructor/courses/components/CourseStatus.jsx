import { useTranslation } from 'react-i18next'
import Badge from '../../../../components/common/Badge'

export default function CourseStatus({ status }) {
  const { t } = useTranslation()
  const tones = { draft: 'warning', published: 'success', archived: 'neutral' }
  return <Badge tone={tones[status] ?? 'neutral'}>{t(status)}</Badge>
}
