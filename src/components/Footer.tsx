import { NAV_ITEMS } from '../data/deawContent';
import { DeawLogo } from './DeawLogo';

export function Footer() {
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-4 px-6 py-8 text-[13px] text-ink-muted sm:flex-row sm:items-center md:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <a href="#" aria-label="DEAW home" className="inline-flex items-center">
            <DeawLogo size="sm" />
          </a>
          <span className="text-line-strong" aria-hidden="true">·</span>
          <span>AI Web Development &amp; Digital Solutions</span>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <nav aria-label="Footer navigation" className="flex items-center gap-5">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className="transition-colors duration-150 hover:text-cyan-text whitespace-nowrap"
              >
                {item.label}
              </a>
            ))}
          </nav>
          <span className="font-mono text-[12px] text-ink-subtle tabular-nums">© 2026</span>
        </div>
      </div>
    </footer>
  );
}
