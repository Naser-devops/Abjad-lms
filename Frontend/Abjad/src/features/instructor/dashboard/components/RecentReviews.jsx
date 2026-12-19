import { useTranslation } from 'react-i18next'
import { MessageSquare, Star } from 'lucide-react'
import Card from '../../../../components/common/Card'
import EmptyState from '../../../../components/feedback/EmptyState'
import Skeleton from '../../../../components/feedback/Skeleton'

export default function RecentReviews({ reviews = [], loading }) {
  const { t } = useTranslation('dashboard')
  return <Card title={t('recentReviews')}>
    {loading ? <Skeleton lines={5} /> : !reviews.length ? <EmptyState
      icon={<MessageSquare size={28} />} title={t('noReviews')} description={t('noReviewsDescription')} />
      : <div className="divide-y divide-border">
        {reviews.map(review => <div className="space-y-1 py-3" key={review.id}>
          <div className="flex items-center gap-2 text-sm font-semibold text-heading">
            <Star size={16} className="text-warning" />{review.course_rating != null ? review.course_rating + ' / 5' : '—'}
          </div>
          <p className="text-sm text-text" dir="auto">{review.comment || t('noComment')}</p>
        </div>)}
      </div>}
  </Card>
}
