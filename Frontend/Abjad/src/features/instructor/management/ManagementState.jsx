import Card from '../../../components/common/Card'
import Skeleton from '../../../components/feedback/Skeleton'
import EmptyState from '../../../components/feedback/EmptyState'
import ContentError from '../ContentError'

export default function ManagementState({ resource, children, empty = false }) {
  if (resource.loading) return <Card><Skeleton lines={5} /></Card>
  if (resource.error) return <Card><ContentError error={resource.error} onRetry={resource.reload} /></Card>
  if (empty || !resource.data) return <Card><EmptyState /></Card>
  return children
}
