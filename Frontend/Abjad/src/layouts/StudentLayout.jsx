import navigation from '../config/navigation/studentNavigation'
import DashboardLayout from './DashboardLayout'

export default function StudentLayout(props) {
  return <DashboardLayout roleLabel="student" navigation={navigation} homePath="/" {...props} />
}
