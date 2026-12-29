import type { BatchItem } from '../lib';
import { toResultRow } from '../presentation/resultRow';
import { CopyButton } from './CopyButton';

const MAX_SHOWN = 60;

/** The identifier with its copy button, the first problem found and any repeat notice. */
export function IdentifierCell({ item }: { item: BatchItem }) {
  const { identifier } = toResultRow(item.result);
  const { errors, warnings } = item.result;
  const first = errors[0];
  return (
    <div>
      <div className="flex items-center gap-1">
        <span className="font-mono text-[0.9375rem] font-medium break-all text-ink">
          {identifier.length > MAX_SHOWN ? `${identifier.slice(0, MAX_SHOWN)}…` : identifier}
        </span>
        <CopyButton value={identifier} />
      </div>
      {first && (
        <p className="text-sm text-pretty text-invalid">
          {first.message}
          {errors.length > 1 && ` +${errors.length - 1} more`}
        </p>
      )}
      {warnings.length > 0 && <p className="text-sm text-notice">See the note in details</p>}
      {item.duplicateOf !== null && (
        <p className="text-sm text-notice">Repeats entry {item.duplicateOf + 1}</p>
      )}
    </div>
  );
}
