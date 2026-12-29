import { CircleCheck, CircleX } from 'lucide-react';

export function StatusBadge({ isValid }: { isValid: boolean }) {
  const Icon = isValid ? CircleCheck : CircleX;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full py-1 pr-2.5 pl-2 text-sm font-medium ${
        isValid ? 'bg-valid-soft text-valid' : 'bg-invalid-soft text-invalid'
      }`}
    >
      <Icon aria-hidden className="size-4" />
      {isValid ? 'Valid' : 'Invalid'}
    </span>
  );
}
