import { useTranslation } from 'react-i18next'
import { ArrowUp, ArrowDown, Pencil, Trash2 } from 'lucide-react'
import Card from '../../../../components/common/Card'
import Badge from '../../../../components/common/Badge'
import Button from '../../../../components/common/Button'
import EmptyState from '../../../../components/feedback/EmptyState'

export default function QuestionList({ questions, draft, busy, onMove, onEdit, onDelete }) {
  const { t } = useTranslation('exercises')
  if (!questions.length) return <EmptyState title={t('emptyQuestions')} />
  return <div className="space-y-3">
    {questions.map((question, index) => {
      const supported = ['mcq', 'true_false'].includes(question.question_type)
      const answer = question.correct_answer?.value
      const options = question.question_type === 'true_false' ? ['true', 'false'] : question.options
      return <Card key={question.id} className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge>{supported ? t(question.question_type) : t('unsupported')}</Badge>
          <span className="text-sm text-muted">{t('questionNumber', { number: index + 1 })}</span>
        </div>
        <h3 dir="auto" className="text-lg whitespace-pre-wrap">{question.question_text}</h3>
        {Array.isArray(options) && <ul className="grid gap-2 sm:grid-cols-2">
          {options.map((option, i) => <li key={i} dir="auto"
            className={'rounded-sm border p-2 ' + (option === answer ? 'border-success text-success' : 'border-border')}>
            {question.question_type === 'true_false' ? t(option) : option}
            {option === answer && <span className="ms-2 text-sm">✓ {t('correct')}</span>}
          </li>)}
        </ul>}
        {question.explanation && <p className="text-sm text-muted whitespace-pre-wrap" dir="auto">{question.explanation}</p>}
        {draft && <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="icon" aria-label={t('lessons:up')} disabled={busy || index === 0} onClick={() => onMove(index, -1)} startIcon={<ArrowUp size={18} />} />
          <Button variant="outline" size="icon" aria-label={t('lessons:down')} disabled={busy || index === questions.length - 1} onClick={() => onMove(index, 1)} startIcon={<ArrowDown size={18} />} />
          <Button variant="ghost" disabled={busy || !supported} onClick={() => onEdit(question)} startIcon={<Pencil size={18} />}>{t('common:edit')}</Button>
          <Button variant="ghost" className="text-error" disabled={busy} onClick={() => onDelete(question)} startIcon={<Trash2 size={18} />}>{t('common:remove')}</Button>
        </div>}
      </Card>
    })}
  </div>
}
