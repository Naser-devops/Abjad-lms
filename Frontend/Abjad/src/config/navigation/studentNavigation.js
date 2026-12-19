import {
  LayoutDashboard, BookOpen, Compass, Library, Wallet, CreditCard, CircleUserRound, LogOut, ClipboardList, Bot,
} from 'lucide-react'

// IDs map to navigation translations and destinations provided by the router.
export default [
  {
    title: 'overview',
    items: [
      { id: 'dashboard', icon: LayoutDashboard },
    ],
  },
  {
    title: 'learning',
    items: [
      { id: 'courses', icon: BookOpen },
      { id: 'myQuizzes', icon: ClipboardList },
      { id: 'levelExam', icon: ClipboardList },
      { id: 'placement', icon: Compass },
      { id: 'browse', icon: Library },
      { id: 'ai', icon: Bot },
    ],
  },
  {
    title: 'account',
    items: [
      { id: 'subscriptions', icon: Wallet },
      { id: 'payments', icon: CreditCard },
      { id: 'profile', icon: CircleUserRound },
      { id: 'logout', icon: LogOut },
    ],
  },
]
