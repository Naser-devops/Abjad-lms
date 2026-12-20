import {
  LayoutDashboard, Users, Files, BookOpen, Layers, ListChecks, ChartColumn, LogOut, Wallet, CreditCard,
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
    title: 'peopleAndRequests',
    items: [
      { id: 'users', icon: Users, children: ['all', 'students', 'instructors'] },
      { id: 'applications', icon: Files },
    ],
  },
  {
    title: 'coursesAndEnrollments',
    items: [
      { id: 'catalog', icon: BookOpen },
      { id: 'levels', icon: Layers },
      { id: 'enrollments', icon: ListChecks },
    ],
  },
  {
    title: 'billing',
    items: [
      { id: 'payments', icon: Wallet },
      { id: 'plans', icon: CreditCard },
    ],
  },
  {
    title: 'analytics',
    items: [
      { id: 'analysis', icon: ChartColumn },
    ],
  },
  {
    title: 'system',
    items: [
      { id: 'logout', icon: LogOut },
    ],
  },
]
