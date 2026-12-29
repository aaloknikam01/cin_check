import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { copyText } from '../presentation/exportResults';
import { useNotify } from './Toast';

/** Icon button that copies one identifier. */
export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  const notify = useNotify();
  const shown = value.length > 40 ? 'entry' : value;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1500);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    const ok = await copyText(value);
    setCopied(ok);
    notify(
      ok
        ? { message: `Copied ${shown}` }
        : { message: 'Your browser blocked copying. Select the text and copy it.', tone: 'error' },
    );
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${shown}`}
      title="Copy"
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink lg:size-8 [&_svg]:size-4"
    >
      {copied ? <Check aria-hidden className="text-valid" /> : <Copy aria-hidden />}
    </button>
  );
}
