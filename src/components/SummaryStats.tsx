import type { BatchResult } from '../lib';

export function SummaryStats({ summary }: { summary: BatchResult['summary'] }) {
  const stats = [
    { label: 'Total checked', value: summary.total, color: 'text-ink' },
    { label: 'Valid identifiers', value: summary.valid, color: 'text-valid' },
    {
      label: 'Invalid identifiers',
      value: summary.invalid,
      color: summary.invalid > 0 ? 'text-invalid' : 'text-ink',
    },
    { label: 'Companies', value: summary.cin, color: 'text-ink' },
    { label: 'LLPs', value: summary.llpin, color: 'text-ink' },
  ];
  return (
    <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-5">
      {stats.map(({ label, value, color }) => (
        <div key={label} className="flex flex-col-reverse justify-end bg-white px-5 py-4 first:col-span-2 sm:first:col-span-1">
          <dt className="mt-1 text-sm text-muted">{label}</dt>
          <dd className={`text-3xl font-semibold tracking-tight tabular-nums ${color}`}>
            {value.toLocaleString('en-IN')}
          </dd>
        </div>
      ))}
    </dl>
  );
}
