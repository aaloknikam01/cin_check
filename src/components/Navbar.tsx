import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { FILESURE_URL } from '../presentation/content';

const LINKS = [
  { href: '#checker', label: 'CIN Checker', current: true },
  { href: '#how-to-read', label: 'How to read a CIN', current: false },
  { href: '#about-validation', label: 'About validation', current: false },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <a
          href={FILESURE_URL}
          className="flex min-h-11 items-center gap-3 rounded-lg"
        >
          <span className="text-xl font-semibold tracking-tight text-ink">FileSure</span>
          <span className="border-l border-line pl-3 text-sm text-muted">
            Corporate Intelligence
          </span>
        </a>

        <nav aria-label="Main" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {LINKS.map(({ href, label, current }) => (
              <li key={href}>
                <a
                  href={href}
                  aria-current={current ? 'page' : undefined}
                  className={`flex min-h-10 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                    current
                      ? 'bg-accent-soft text-accent-strong'
                      : 'text-body hover:bg-canvas hover:text-ink'
                  }`}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="mobile-nav"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(!open)}
          className="-mr-2 inline-flex size-11 items-center justify-center rounded-lg text-ink hover:bg-canvas md:hidden"
        >
          {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
        </button>
      </div>

      <nav
        id="mobile-nav"
        aria-label="Main"
        hidden={!open}
        className="border-t border-line bg-white md:hidden"
      >
        <ul className="shell py-2">
          {LINKS.map(({ href, label, current }) => (
            <li key={href}>
              <a
                href={href}
                aria-current={current ? 'page' : undefined}
                onClick={() => setOpen(false)}
                className={`flex min-h-12 items-center font-medium ${
                  current ? 'text-accent-strong' : 'text-ink'
                }`}
              >
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
