import { ExternalLink } from 'lucide-react';
import { MCA_URL } from '../presentation/content';

export function Footer() {
  return (
    <footer className="bg-ink text-white/80">
      <div className="shell flex flex-col gap-6 py-10 text-sm md:flex-row md:items-start md:justify-between">
        <div className="max-w-[60ch] space-y-2">
          <p className="text-base font-semibold text-white">FileSure — Corporate Intelligence.</p>
          <p>Structural validation does not independently confirm live MCA registration.</p>
          <p>FileSure is not affiliated with the Ministry of Corporate Affairs.</p>
        </div>
        <a
          href={MCA_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-h-11 items-center gap-2 self-start font-medium text-white underline underline-offset-4 outline-white hover:no-underline"
        >
          Official MCA website
          <span className="sr-only"> (opens in a new tab)</span>
          <ExternalLink aria-hidden className="size-4" />
        </a>
      </div>
    </footer>
  );
}
