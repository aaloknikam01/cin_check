import type { BatchItem } from '../lib';
import { NOT_APPLICABLE, toResultRow } from '../presentation/resultRow';
import { DetailsButton } from './DetailsButton';
import { IdentifierCell } from './IdentifierCell';
import { StatusBadge } from './StatusBadge';
import { ValidationBreakdown } from './ValidationBreakdown';

interface ResultCardProps {
  item: BatchItem;
  expanded: boolean;
  onToggle: () => void;
}

/** One result on screens too narrow for the table. Leaves out fields that have no value. */
export function ResultCard({ item, expanded, onToggle }: ResultCardProps) {
  const row = toResultRow(item.result);
  const panelId = `details-${item.index}`;
  const fields = [
    { label: 'Listing status', value: row.listingStatus },
    { label: 'State', value: row.registrar ? `${row.state}, ${row.registrar}` : row.state },
    { label: 'Incorporated', value: row.year },
    { label: 'Classification', value: row.companyType },
  ].filter(({ value }) => value !== '' && value !== NOT_APPLICABLE);

  return (
    <li className="rounded-xl border border-line bg-white">
      <div className="p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between gap-3">
          <StatusBadge isValid={item.result.isValid} />
          <span className="text-sm text-muted">{row.entityType}</span>
        </div>
        <IdentifierCell item={item} />
        {fields.length > 0 && (
          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line pt-3 text-sm sm:grid-cols-4">
            {fields.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-muted">{label}</dt>
                <dd className="mt-0.5 font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <div className="border-t border-line p-1">
        <DetailsButton
          entry={item.index + 1}
          panelId={panelId}
          expanded={expanded}
          onToggle={onToggle}
          className="w-full"
        />
      </div>
      {expanded && (
        <div id={panelId} className="rounded-b-xl border-t border-line bg-canvas p-4 sm:p-5">
          <ValidationBreakdown result={item.result} />
        </div>
      )}
    </li>
  );
}
