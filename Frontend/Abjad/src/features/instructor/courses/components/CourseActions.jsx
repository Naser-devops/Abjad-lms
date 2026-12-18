import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Dropdown from '../../../../components/common/Dropdown'

export default function CourseActions({ course, onAction, busy, details = false }) {
  const { t } = useTranslation('courses')
  const navigate = useNavigate()
  const path = '/instructor/courses/' + course.id
  const actions = []
  if (!details) actions.push({ label: t('details'), onSelect: () => navigate(path) })
  if (!details) actions.push({ label: t('common:edit'), onSelect: () => navigate(path + '/edit') })
  if (course.status === 'published') {
    actions.push({ label: t('archive'), onSelect: () => onAction('archive') })
  } else {
    actions.push({ label: t(course.status === 'archived' ? 'republish' : 'publish'), onSelect: () => onAction('publish') })
  }
  actions.push({ label: t('common:remove'), disabled: course.enrollments_count > 0, onSelect: () => onAction('delete') })
  return <Dropdown trigger={t('common:actions')} items={actions} disabled={busy} />
}
