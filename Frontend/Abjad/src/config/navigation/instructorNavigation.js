import {
  LayoutDashboard, Layers, BookOpen, ClipboardList, Sparkles, Users, ChartColumn, Star, Wallet, ArrowUpRight, Bell, CircleUserRound, LogOut,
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
    title: 'teaching',
    items: [
      { id: 'categories', icon: Layers },
      { id: 'courses', icon: BookOpen },
      { id: 'quizzes', icon: ClipboardList },
      { id: 'ai', icon: Sparkles },
      { id: 'students', icon: Users },
    ],
  },
  {
    title: 'analytics',
    items: [
      { id: 'reports', icon: ChartColumn },
      { id: 'reviews', icon: Star },
    ],
  },
  {
    title: 'finance',
    items: [
      { id: 'earnings', icon: Wallet },
      { id: 'withdrawals', icon: ArrowUpRight },
    ],
  },
  {
    title: 'account',
    items: [
      { id: 'notifications', icon: Bell },
      { id: 'profile', icon: CircleUserRound },
      { id: 'application', icon: ClipboardList },
      { id: 'logout', icon: LogOut },
    ],
  },
]
