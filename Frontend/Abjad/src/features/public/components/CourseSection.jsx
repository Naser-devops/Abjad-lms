import { useEffect, useState } from 'react'
import { Clock, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import EmptyState from '../../../components/feedback/EmptyState'
import ErrorMessage from '../../../components/feedback/ErrorMessage'
import Loader from '../../../components/feedback/Loader'
import Pagination from '../../../components/tables/Pagination'
import formatDuration from '../../../utils/formatDuration'
import { getCourseSection } from '../publicApi'

export default function CourseSection({ courseId, section }) {
  const { t, i18n } = useTranslation('public')
  const [page, setPage] = useState(1)
  const [retry, setRetry] = useState(0)
  const [status, setStatus] = useState('loading')
  const [result, setResult] = useState(null)
  const isReviews = section === 'reviews'
  const numberFormat = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 })

  useEffect(() => {
    const controller = new AbortController()
    getCourseSection(courseId, section, page, controller.signal)
      .then(data => {
        setResult(data)
        setStatus('success')
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('error')
      })

    return () => controller.abort()
  }, [courseId, section, page, retry])

  return (
    <Card aria-labelledby={'course-' + section} aria-busy={status === 'loading'}>
      <h2 className="mb-4 text-xl sm:text-2xl" id={'course-' + section}>{t('details.' + section)}</h2>
      {status === 'loading' && <Loader />}
      {status === 'error' && (
        <div className="grid justify-items-start gap-3">
          <ErrorMessage>{t('details.sectionError')}</ErrorMessage>
          <Button variant="outline" onClick={() => {
            setStatus('loading')
            setRetry(count => count + 1)
          }}>{t('retry')}</Button>
        </div>
      )}
      {status === 'success' && result.data.data.length === 0 && (
        <EmptyState title={t(isReviews ? 'details.noReviews' : 'details.noLessons')} />
      )}
      {status === 'success' && result.data.data.length > 0 && (
        <>
          {isReviews && result.ratings?.course != null && (
            <p className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-primary">
              <Star size={16} aria-hidden="true" />
              {t('details.average', { rating: numberFormat.format(result.ratings.course) })}
            </p>
          )}
          <ul className="divide-y divide-border">
            {result.data.data.map(item => (
              <li className="py-4" key={item.id}>
                {isReviews ? (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base" dir="auto">{item.user?.name || t('details.student')}</h3>
                      <span className="text-sm text-muted">
                        {t('details.courseRating', { rating: numberFormat.format(item.course_rating) })}
                      </span>
                    </div>
                    {item.comment && <p className="mt-1 whitespace-pre-line text-muted" dir="auto">{item.comment}</p>}
                  </>
                ) : (
                  <>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base" dir="auto">{item.title}</h3>
                      {item.duration_seconds > 0 && (
                        <span className="inline-flex items-center gap-1 text-sm text-muted">
                          <Clock size={15} aria-hidden="true" />
                          <bdi dir="ltr">{formatDuration(item.duration_seconds, i18n.language)}</bdi>
                        </span>
                      )}
                    </div>
                    {item.description && <p className="mt-1 text-muted" dir="auto">{item.description}</p>}
                  </>
                )}
              </li>
            ))}
          </ul>
          <Pagination meta={result.data} onPageChange={nextPage => {
            setStatus('loading')
            setPage(nextPage)
          }} />
        </>
      )}
    </Card>
  )
}
