import { useTranslation } from 'react-i18next'
import Badge from '../../../components/common/Badge'
import Card from '../../../components/common/Card'
import formatDate from '../../../utils/formatDate'

export default function QuizResult({ attempt }) {
  const { t } = useTranslation()
  let score = '—'
  if (attempt.score != null) score = Number(attempt.score) + '%'

  return (
    <Card className="space-y-3">
      {attempt.attempt_number != null && <h2 className="text-lg font-semibold text-heading">{t('quizAttemptNumber', { number: attempt.attempt_number })}</h2>}
      {!attempt.submitted_at && attempt.score == null && <p>{t('timedQuizClosed')}</p>}
      <p><span className="text-muted">{t('quizScore')} </span><strong className="text-heading">{score}</strong></p>
      {attempt.is_passed === true && <Badge tone="success">{t('quizPassed')}</Badge>}
      {attempt.is_passed === false && <Badge tone="error">{t('quizNotPassed')}</Badge>}
      {attempt.submitted_at && <p className="text-sm text-muted">{t('submittedOn')} <bdi>{formatDate(attempt.submitted_at)}</bdi></p>}
    </Card>
  )
}
