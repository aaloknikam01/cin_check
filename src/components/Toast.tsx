import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export interface Notice {
  readonly message: string;
  readonly tone?: 'success' | 'error';
  readonly action?: { readonly label: string; readonly run: () => void };
}

const NotifyContext = createContext<(notice: Notice) => void>(() => {});

/** Shows a short confirmation that screen readers also announce. */
export const useNotify = () => useContext(NotifyContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback((next: Notice) => setNotice(next), []);
  const dismiss = () => setNotice(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), notice.action ? 10_000 : 4_000);
    return () => clearTimeout(timer);
  }, [notice]);

  const Icon = notice?.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <NotifyContext value={notify}>
      {children}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-center"
      >
        {notice && (
          <div className="pointer-events-auto flex min-h-12 items-center gap-3 rounded-xl bg-ink py-1 pr-1 pl-4 text-sm text-white shadow-lg shadow-ink/20">
            <Icon aria-hidden className="size-4 shrink-0" />
            <span className="py-2">{notice.message}</span>
            {notice.action && (
              <button
                type="button"
                className="min-h-10 rounded-lg px-3 font-medium underline underline-offset-4 outline-white hover:bg-white/10"
                onClick={() => {
                  notice.action?.run();
                  dismiss();
                }}
              >
                {notice.action.label}
              </button>
            )}
            <button
              type="button"
              aria-label="Dismiss"
              className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg outline-white hover:bg-white/10"
              onClick={dismiss}
            >
              <X aria-hidden className="size-4" />
            </button>
          </div>
        )}
      </div>
    </NotifyContext>
  );
}
