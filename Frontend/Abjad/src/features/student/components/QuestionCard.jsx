import { useTranslation } from 'react-i18next'
import api from '../../../api/axios'
import Card from '../../../components/common/Card'
import Radio from '../../../components/forms/Radio'

function supportedMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return ''

  try {
    const path = value.trim()
    if (path.startsWith('//') || path.includes('\\')) return ''
    if (/^[a-z][a-z\d+.-]*:/i.test(path) && !/^https?:\/\//i.test(path)) return ''
    const origin = new URL(api.getUri({ url: '/' }), window.location.origin).origin
    let url
    if (/^https?:\/\//i.test(path)) {
      url = new URL(path)
    } else if (path.startsWith('/') || path.startsWith('storage/')) {
      url = new URL(path, origin + '/')
    } else {
      url = new URL('/storage/' + path, origin)
    }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return ''
    return url.href
  } catch {
    return ''
  }
}

export default function QuestionCard({ question, selectedAnswer, onAnswerChange, disabled = false }) {
  const { t } = useTranslation()
  let options = []

  if (question.question_type === 'mcq' && Array.isArray(question.options)) {
    options = question.options
  } else if (question.question_type === 'true_false') {
    options = ['true', 'false']
  }

  const imageUrl = supportedMediaUrl(question.image_url)
  const audioUrl = supportedMediaUrl(question.audio_url)

  return (
    <Card className="space-y-5">
      <h2 dir="auto" className="text-xl font-semibold text-heading">{question.question_text}</h2>
      {imageUrl && <img src={imageUrl} alt={t('placementQuestionImage')} className="max-h-72 max-w-full rounded-md object-contain" />}
      {audioUrl && <audio controls src={audioUrl} aria-label={t('placementQuestionAudio')} className="max-w-full" />}
      <div role="group" aria-label={t('placementAnswerOptions')} className="grid gap-2">
        {options.map(function (option, index) {
          let label = option
          if (question.question_type === 'true_false') {
            label = t(option === 'true' ? 'placementTrue' : 'placementFalse')
          }

          return (
            <div key={option} className={`rounded-md border p-3 ${selectedAnswer === option ? 'border-primary bg-surface-hover' : 'border-border'}`}>
              <Radio
                name={'placement-question-' + question.id}
                value={option}
                label={<bdi dir="auto">{label}</bdi>}
                checked={selectedAnswer === option}
                disabled={disabled}
                onChange={() => onAnswerChange(option)}
                id={'placement-option-' + question.id + '-' + index}
              />
            </div>
          )
        })}
      </div>
    </Card>
  )
}
