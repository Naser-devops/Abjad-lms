import PolicyPage from '../components/PolicyPage'

const sections = ['access', 'account', 'conduct', 'materials', 'paid', 'privacy', 'changes', 'contact']
const sectionLinks = {
  privacy: { to: '/privacy-policy', label: 'privacy.title' },
  contact: { to: '/contact', label: 'contact.title' },
}

export default function TermsPage() {
  return <PolicyPage policy="terms" sections={sections} sectionLinks={sectionLinks} />
}
