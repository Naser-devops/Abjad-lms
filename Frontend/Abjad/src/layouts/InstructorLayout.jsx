import navigation from '../config/navigation/instructorNavigation'
import DashboardLayout from './DashboardLayout'

export default function InstructorLayout(props) {
  return <DashboardLayout roleLabel="instructor" navigation={navigation} {...props} />
}
