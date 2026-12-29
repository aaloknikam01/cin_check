import { ChevronDown } from 'lucide-react';

interface DetailsButtonProps {
  /** Position in the list, starting at 1. */
  entry: number;
  panelId: string;
  expanded: boolean;
  onToggle: () => void;
  className?: string;
}

export function DetailsButton({
  entry,
  panelId,
  expanded,
  onToggle,
  className = '',
}: DetailsButtonProps) {
  return (
    <button
      type="button"
      aria-label={`Details for entry ${entry}`}
      aria-expanded={expanded}
      aria-controls={expanded ? panelId : undefined}
      onClick={onToggle}
      className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-lg px-3 text-sm font-medium text-accent transition-colors hover:bg-accent-soft hover:text-accent-strong ${className}`}
    >
      Details
      <ChevronDown
        aria-hidden
        className={`size-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
      />
    </button>
  );
}
