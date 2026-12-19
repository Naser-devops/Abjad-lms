import { useTranslation } from 'react-i18next'
import ProgressBar from '../../../components/common/ProgressBar'

export default function QuizProgress({ currentQuestion, totalQuestions, answeredQuestions, label }) {
  const { t } = useTranslation()
  const percentage = totalQuestions > 0
    ? Math.round(answeredQuestions * 100 / totalQuestions)
    : 0

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap justify-between gap-2 text-sm text-muted">
        <span>{t('placementQuestionOf', { current: currentQuestion, total: totalQuestions })}</span>
        <span>{t('placementAnswered', { answered: answeredQuestions, total: totalQuestions })}</span>
      </div>
      <ProgressBar label={label || t('quizProgress')} value={answeredQuestions} max={totalQuestions} />
      <p className="text-end text-sm text-muted">{percentage}%</p>
    </div>
  )
}
