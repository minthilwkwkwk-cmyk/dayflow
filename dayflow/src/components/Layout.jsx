import { NAV_ITEMS } from './nav.js';

export default function Layout({ route, onNavigate, children }) {
  return (
    <div className="flex h-full">
      {/* Desktop: sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col gap-1 border-r border-line bg-surface p-4 md:flex">
        <div className="mb-4 px-3 text-lg font-semibold tracking-tight">DayFlow</div>
        <nav aria-label="Navigasi utama" className="flex flex-col gap-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
            <button key={id} onClick={() => onNavigate(id)} aria-current={route === id ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                route === id ? 'bg-accent/15 text-accent' : 'text-muted hover:bg-raised hover:text-ink'}`}>
              <Icon size={18} aria-hidden /> {label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[calc(9rem_+_env(safe-area-inset-bottom))] pt-6 md:px-8 md:pb-8">
        <div className="mx-auto max-w-5xl">{children}</div>
      </main>

      {/* Mobile: bottom navigation */}
      <nav aria-label="Navigasi utama"
        className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => onNavigate(id)} aria-current={route === id ? 'page' : undefined}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${
              route === id ? 'text-accent' : 'text-muted'}`}>
            <Icon size={20} aria-hidden /> {label}
          </button>
        ))}
      </nav>
    </div>
  );
}
