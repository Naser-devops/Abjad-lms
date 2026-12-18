import { useEffect } from 'react'
import { Mail } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Button from '../../../components/common/Button'
import Card from '../../../components/common/Card'
import Input from '../../../components/forms/Input'
import Textarea from '../../../components/forms/Textarea'

const contactEmail = import.meta.env.VITE_CONTACT_EMAIL?.trim()

export default function ContactPage() {
  const { t } = useTranslation('public')

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [])

  function openEmailDraft(event) {
    event.preventDefault()
    if (!contactEmail) return

    const form = new FormData(event.currentTarget)
    const subject = encodeURIComponent(form.get('subject').trim())
    const body = encodeURIComponent([
      form.get('message').trim(),
      '',
      t('contact.name') + ': ' + form.get('name').trim(),
      t('contact.email') + ': ' + form.get('email').trim(),
    ].join('\r\n'))

    window.location.href = 'mailto:' + contactEmail + '?subject=' + subject + '&body=' + body
  }

  return (
    <div className="grid gap-6 pb-8 sm:gap-8">
      <header className="rounded-xl bg-(image:--gradient-reading) px-6 py-10 text-(--paper) sm:px-10 sm:py-14 lg:px-14">
        <h1 className="text-3xl text-(--paper) sm:text-5xl">{t('contact.title')}</h1>
        <p className="mt-4 max-w-2xl sm:text-lg">{t('contact.intro')}</p>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <h2 className="text-xl sm:text-2xl" id="contact-message">{t('contact.messageTitle')}</h2>
          <p className="mb-5 mt-2 text-sm text-muted" id="contact-message-note">
            {t(contactEmail ? 'contact.emailNote' : 'contact.unavailable')}
          </p>
          <form
            aria-labelledby="contact-message"
            aria-describedby="contact-message-note"
            className="grid gap-4"
            onSubmit={openEmailDraft}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label={t('contact.name')} name="name" autoComplete="name" maxLength={100} required />
              <Input label={t('contact.email')} name="email" type="email" dir="ltr" autoComplete="email" maxLength={254} required />
            </div>
            <Input label={t('contact.subject')} name="subject" maxLength={150} required />
            <Textarea label={t('contact.message')} name="message" rows={5} maxLength={1500} required />
            <div>
              <Button type="submit" disabled={!contactEmail} startIcon={<Mail size={18} aria-hidden="true" />}>
                {t('contact.openDraft')}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          {contactEmail && (
            <div className="mb-5 border-b border-border pb-5">
              <h2 className="text-lg">{t('contact.emailTitle')}</h2>
              <a className="mt-2 inline-block break-all font-medium text-primary underline" href={'mailto:' + contactEmail} dir="ltr">
                {contactEmail}
              </a>
            </div>
          )}
          <h2 className="text-lg">{t('contact.courseHelpTitle')}</h2>
          <p className="mt-2 text-sm text-muted">{t('contact.courseHelp')}</p>
          <Link to="/courses" className="mt-2 inline-flex min-h-11 items-center font-semibold text-primary underline-offset-4 hover:underline">
            {t('hero.courses')}
          </Link>
        </Card>
      </div>
    </div>
  )
}
