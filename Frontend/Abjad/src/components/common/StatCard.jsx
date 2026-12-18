import Card from './Card'
import Skeleton from '../feedback/Skeleton'

export default function StatCard({ label, value, icon, loading, ...props }) {
  return <Card {...props}>
    <div className="flex flex-wrap items-center gap-2 font-medium">{icon}{label}</div>
    <div className="mt-4 text-2xl font-semibold text-heading tabular-nums">
      {loading ? <Skeleton /> : value ?? '—'}
    </div>
  </Card>
}
