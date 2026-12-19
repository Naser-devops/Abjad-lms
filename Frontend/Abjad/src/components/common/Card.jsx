export default function Card({ title, actions, children, className = '', ...props }) {
  return <section className={`ui-card min-w-0 rounded-lg border border-border bg-surface p-4 shadow-card md:p-6 ${className}`} {...props}>
    {(title || actions) && <div className="ui-card-heading mb-4 flex flex-wrap items-center justify-between gap-2">
      {title && <h2 className="text-xl">{title}</h2>}{actions}
    </div>}
    {children}
  </section>
}
