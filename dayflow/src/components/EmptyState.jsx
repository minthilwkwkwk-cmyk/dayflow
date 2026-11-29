export default function EmptyState({ icon: Icon, title, children }) {
  return (
    <div className="card flex flex-col items-center gap-2 py-12 text-center">
      {Icon && <Icon size={28} className="text-muted" aria-hidden />}
      <h2 className="text-base font-semibold">{title}</h2>
      {children && <p className="max-w-sm text-sm text-muted">{children}</p>}
    </div>
  );
}
