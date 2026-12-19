import Card from './Card'
import Skeleton from '../feedback/Skeleton'

export default function StatCard({ label, value, icon, loading, description, progress, className = '', ...props }) {
  const percentage = typeof progress === 'number' ? Math.max(0, Math.min(100, progress)) : null
  return <Card className={`ui-stat-card ${className}`} {...props}>
    <div className="ui-stat-label">{label}{icon && <span className="ui-stat-icon">{icon}</span>}</div>
    <div className="ui-stat-value text-2xl font-semibold text-heading tabular-nums">
      {loading ? <Skeleton /> : value ?? '—'}
    </div>
    {!loading && percentage != null && <div className="dashboard-progress-track" role="progressbar"
      aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
      <span style={{ width: percentage + '%' }} />
    </div>}
    {description && <p className="ui-stat-description">{description}</p>}
  </Card>
}
