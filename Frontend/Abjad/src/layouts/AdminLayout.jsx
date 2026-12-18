import navigation from '../config/navigation/adminNavigation'
import DashboardLayout from './DashboardLayout'

export default function AdminLayout(props) {
  return <DashboardLayout roleLabel="admin" navigation={navigation} {...props} />
}
