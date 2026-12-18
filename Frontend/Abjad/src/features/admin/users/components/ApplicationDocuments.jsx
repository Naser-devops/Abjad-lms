import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Download } from 'lucide-react'
import Button from '../../../../components/common/Button'
import ErrorMessage from '../../../../components/feedback/ErrorMessage'
import downloadFile from '../../downloadFile'

export default function ApplicationDocuments({ instructorId, application }) {
    const { t } = useTranslation('adminDashboard')
    const [busy, setBusy] = useState('')
    const [error, setError] = useState('')
    const documents = []

    if (application.cv) {
        documents.push({ path: 'cv', label: t('documents.cv'), name: 'cv' })
    }
    if (Array.isArray(application.certificates)) {
        application.certificates.forEach((file, index) => {
            if (file) documents.push({
                path: 'certificates/' + index,
                name: 'certificate-' + (index + 1),
                label: t('documents.certificate', { number: index + 1 }),
            })
        })
    }

    async function download(item) {
        if (busy) return
        setBusy(item.path)
        setError('')
        try {
            const base = '/admin/instructor-applications/' + instructorId + '/documents/'
            await downloadFile(base + item.path, 'instructor-' + instructorId + '-' + item.name)
        } catch (error) {
            setError(error.response?.status === 404 ? 'documents.missing' : 'documents.failed')
        } finally {
            setBusy('')
        }
    }

    return <section className="mt-4 space-y-2 border-t border-border pt-4">
        <h3 className="font-semibold">{t('documents.title')}</h3>
        {documents.length === 0 && <p>{t('documents.empty')}</p>}
        <div className="flex flex-wrap gap-2">
            {documents.map(item => (
                <Button key={item.path} variant="outline" loading={busy === item.path}
                    disabled={Boolean(busy)} startIcon={<Download size={16} />} onClick={() => download(item)}>
                    {item.label}
                </Button>
            ))}
        </div>
        {error && <ErrorMessage>{t(error)}</ErrorMessage>}
    </section>
}
