import { Copy, Download, Info, SearchX } from 'lucide-react';
import { memo, useState } from 'react';
import type { RefObject } from 'react';
import type { BatchResult } from '../lib';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { copyText, downloadCSV, toClipboardText } from '../presentation/exportResults';
import { Button } from './Button';
import { ResultCard } from './ResultCard';
import { ResultsTable } from './ResultsTable';
import { SummaryStats } from './SummaryStats';
import { useNotify } from './Toast';

type Filter = 'all' | 'valid' | 'invalid';

/** Rows shown at first and added by each "Show more", so that long lists stay fast. */
const PAGE_SIZE = 50;

const entries = (n: number): string =>
  `${n.toLocaleString('en-IN')} ${n === 1 ? 'identifier' : 'identifiers'}`;

function outcome({ total, valid, invalid, duplicates }: BatchResult['summary']): string {
  let text: string;
  if (invalid === 0) {
    text = total === 1 ? 'This identifier has a valid format.' : `All ${entries(total)} have a valid format.`;
  } else if (valid === 0) {
    text =
      total === 1
        ? 'This identifier does not have a valid format. Open its details to see why.'
        : `None of the ${entries(total)} have a valid format. Open the details to see why.`;
  } else {
    text = `${valid.toLocaleString('en-IN')} of ${entries(total)} ${valid === 1 ? 'has' : 'have'} a valid format.`;
  }
  if (duplicates > 0) {
    text += ` ${duplicates.toLocaleString('en-IN')} ${duplicates === 1 ? 'entry repeats' : 'entries repeat'} an earlier one.`;
  }
  return text;
}

interface ResultsProps {
  batch: BatchResult;
  isStale: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
}

/** Memoized because typing in the input above would otherwise redraw every row. */
export const Results = memo(function Results({ batch, isStale, headingRef }: ResultsProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  // Below this width a 21-character CIN no longer fits on one line of the table.
  const isWide = useMediaQuery('(min-width: 1120px)');
  const notify = useNotify();
  const { summary } = batch;

  const matching =
    filter === 'all'
      ? batch.items
      : batch.items.filter((i) => i.result.isValid === (filter === 'valid'));
  const shown = matching.slice(0, limit);
  const remaining = matching.length - shown.length;

  const toggle = (index: number) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(index)) next.add(index);
      return next;
    });

  const copyAll = async () => {
    const ok = await copyText(toClipboardText(batch));
    notify(
      ok
        ? { message: `Copied ${entries(summary.total)}. Paste into a spreadsheet or document.` }
        : { message: 'Your browser blocked copying. Download the CSV instead.', tone: 'error' },
    );
  };

  const download = () => notify({ message: `Downloaded ${downloadCSV(batch)}` });

  const filters = [
    { key: 'all', label: 'All', count: summary.total },
    { key: 'valid', label: 'Valid', count: summary.valid },
    { key: 'invalid', label: 'Invalid', count: summary.invalid },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2
            ref={headingRef}
            tabIndex={-1}
            aria-describedby="results-outcome"
            className="scroll-mt-24 text-2xl font-semibold tracking-tight text-ink outline-none"
          >
            Results
          </h2>
          <p id="results-outcome" className="mt-1">
            {outcome(summary)}
          </p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto [&>button]:flex-1">
          <Button onClick={copyAll}>
            <Copy aria-hidden />
            Copy all
          </Button>
          <Button onClick={download}>
            <Download aria-hidden />
            Download CSV
          </Button>
        </div>
      </div>

      {isStale && (
        <p role="status" className="rounded-lg bg-notice-soft px-4 py-3 text-sm text-notice">
          You have edited the list since this check. Validate again to update the results.
        </p>
      )}

      <SummaryStats summary={summary} />

      <p className="flex items-start gap-2 text-sm">
        <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
        Valid means correctly written. MCA records were not checked, so the company or LLP may not
        exist.
      </p>

      <div role="group" aria-label="Filter results" className="flex gap-1">
        {filters.map(({ key, label, count }) => (
          <button
            key={key}
            type="button"
            aria-pressed={filter === key}
            onClick={() => {
              setFilter(key);
              setLimit(PAGE_SIZE);
            }}
            className={`min-h-11 rounded-lg px-4 text-sm font-medium tabular-nums transition-colors ${
              filter === key ? 'bg-ink text-white' : 'text-body hover:bg-white hover:text-ink'
            }`}
          >
            {label} ({count.toLocaleString('en-IN')})
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border border-line bg-white px-6 py-12 text-center">
          <SearchX aria-hidden className="mx-auto size-6 text-muted" />
          <p className="mt-3 font-medium text-ink">
            {filter === 'invalid' ? 'No invalid identifiers' : 'No valid identifiers'}
          </p>
          <p className="mt-1 text-sm">Nothing in this list matches the filter.</p>
          <Button className="mt-4" onClick={() => setFilter('all')}>
            Show all results
          </Button>
        </div>
      ) : isWide ? (
        <ResultsTable items={shown} expanded={expanded} onToggle={toggle} />
      ) : (
        <ul aria-label="Validation results" className="space-y-3">
          {shown.map((item) => (
            <ResultCard
              key={item.index}
              item={item}
              expanded={expanded.has(item.index)}
              onToggle={() => toggle(item.index)}
            />
          ))}
        </ul>
      )}

      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm">
          <span className="tabular-nums">
            Showing {shown.length.toLocaleString('en-IN')} of{' '}
            {matching.length.toLocaleString('en-IN')}
          </span>
          <Button onClick={() => setLimit(limit + PAGE_SIZE)}>
            Show {Math.min(PAGE_SIZE, remaining)} more
          </Button>
        </div>
      )}
    </div>
  );
});
