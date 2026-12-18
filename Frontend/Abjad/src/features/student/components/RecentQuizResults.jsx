import { useTranslation } from 'react-i18next'
import Card from '../../../components/common/Card'
import Badge from '../../../components/common/Badge'
import DataTable from '../../../components/tables/DataTable'
import EmptyState from '../../../components/feedback/EmptyState'
import formatDate from '../../../utils/formatDate'

export default function RecentQuizResults({ results = [], loading }) {

    const { t } = useTranslation()

    const title = t('recentQuizResults')

    const columns = [
        { key: 'quiz', label: t('quizTitle') },
        { key: 'score', label: t('quizScore') },
        { key: 'status', label: t('status') },
        { key: 'date', label: t('submittedOn') },
    ]

    const rows = results.map(function (attempt) {

        let score = '—'
        let status = '—'

        if (attempt.score != null) {
            score = Number(attempt.score) + '%'
        }

        if (attempt.is_passed === true) {

            status = <Badge tone="success">{t('quizPassed')}</Badge>

        } else if (attempt.is_passed === false) {

            status = <Badge tone="error">{t('quizNotPassed')}</Badge>

        }

        return {
            id: attempt.id,
            quiz: attempt.quiz?.title || '—',
            score: score,
            status: status,
            date: formatDate(attempt.submitted_at),
        }

    })

    return (
        <Card title={title}>

            <DataTable
                label={title}
                columns={columns}
                rows={rows}
                loading={loading}
                empty={<EmptyState title={t('noQuizResults')} />}
            />

        </Card>
    )
}