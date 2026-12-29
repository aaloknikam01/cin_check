import { Fragment } from 'react';
import type { BatchItem } from '../lib';
import { NOT_APPLICABLE, toResultRow } from '../presentation/resultRow';
import { DetailsButton } from './DetailsButton';
import { IdentifierCell } from './IdentifierCell';
import { StatusBadge } from './StatusBadge';
import { ValidationBreakdown } from './ValidationBreakdown';

interface ResultsTableProps {
  items: readonly BatchItem[];
  expanded: ReadonlySet<number>;
  onToggle: (index: number) => void;
}

const COLUMNS = [
  { label: 'Identifier', width: 'w-[27%]' },
  { label: 'Status', width: 'w-[9%]' },
  { label: 'Entity type', width: 'w-[9%]' },
  { label: 'Listing status', width: 'w-[10%]' },
  { label: 'State', width: 'w-[12%]' },
  { label: 'Incorporated', width: 'w-[10%]' },
  { label: 'Classification', width: 'w-[14%]' },
] as const;

/** Decoded value, or a dash that screen readers hear as words. */
function Value({ children }: { children: string }) {
  if (children === '' || children === NOT_APPLICABLE) {
    return (
      <span className="text-muted">
        <span aria-hidden>–</span>
        <span className="sr-only">{children || 'Not decoded'}</span>
      </span>
    );
  }
  return children;
}

export function ResultsTable({ items, expanded, onToggle }: ResultsTableProps) {
  return (
    <div className="overflow-clip rounded-xl border border-line bg-white">
      <table className="w-full table-fixed text-left text-sm">
        <caption className="sr-only">Validation results</caption>
        <thead className="border-b border-line bg-canvas text-muted">
          <tr>
            {COLUMNS.map(({ label, width }) => (
              <th key={label} scope="col" className={`px-3 py-3 font-medium first:pl-5 ${width}`}>
                {label}
              </th>
            ))}
            <th scope="col" className="w-[9%] py-3 pr-5">
              <span className="sr-only">Details</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const row = toResultRow(item.result);
            const isOpen = expanded.has(item.index);
            const panelId = `details-${item.index}`;
            return (
              <Fragment key={item.index}>
                <tr className="border-t border-line align-top text-ink first:border-t-0 [&>td]:px-3 [&>td]:py-4">
                  <th scope="row" className="py-3 pr-3 pl-5 font-normal">
                    <IdentifierCell item={item} />
                  </th>
                  <td>
                    <StatusBadge isValid={item.result.isValid} />
                  </td>
                  <td>{row.entityType}</td>
                  <td>
                    <Value>{row.listingStatus}</Value>
                  </td>
                  <td>
                    <Value>{row.state}</Value>
                    {row.registrar && <span className="block text-muted">{row.registrar}</span>}
                  </td>
                  <td className="tabular-nums">
                    <Value>{row.year}</Value>
                  </td>
                  <td>
                    <Value>{row.companyType}</Value>
                  </td>
                  <td className="!py-2 !pr-1.5 !pl-0 text-right">
                    <DetailsButton
                      entry={item.index + 1}
                      panelId={panelId}
                      expanded={isOpen}
                      onToggle={() => onToggle(item.index)}
                    />
                  </td>
                </tr>
                {isOpen && (
                  <tr id={panelId}>
                    <td colSpan={COLUMNS.length + 1} className="border-t border-line bg-canvas p-5">
                      <ValidationBreakdown result={item.result} />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
