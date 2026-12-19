import PolicyPage from '../components/PolicyPage'

const sections = ['account', 'purpose', 'google', 'browser', 'sharing', 'retention', 'contact']
const sectionLinks = { contact: { to: '/contact', label: 'contact.title' } }

export default function PrivacyPage() {
  return <PolicyPage policy="privacy" sections={sections} sectionLinks={sectionLinks} />
}
