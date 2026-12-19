export default function PageHeader({ title, description, breadcrumbs, actions, className = '', ...props }) {
  return <header className={`ui-page-header flex flex-wrap items-center justify-between gap-4 ${className}`} {...props}>
    <div className="min-w-0">{breadcrumbs}<h1>{title}</h1>{description && <p className="mt-2">{description}</p>}</div>
    {actions}
  </header>
}
