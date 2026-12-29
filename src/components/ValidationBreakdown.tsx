import { CircleAlert, Info } from 'lucide-react';
import type { SegmentResult, ValidationResult } from '../lib';
import { SEGMENT_PURPOSE } from '../presentation/content';
import { CopyButton } from './CopyButton';

/** Extra detail that the reference data holds about a decoded segment. */
function segmentNote(result: ValidationResult, segment: SegmentResult): string | null {
  if (result.type !== 'CIN' || segment.status !== 'valid') return null;
  switch (segment.key) {
    case 'stateCode':
      return result.decoded?.state?.note ?? null;
    case 'companyType':
      return result.decoded?.companyType?.description ?? null;
    case 'industryCode':
      return 'A CIN does not record which edition of the classification applies, so no industry name is shown.';
    default:
      return null;
  }
}

function interpretation(segment: SegmentResult, error: string | undefined): string {
  if (error) return error;
  switch (segment.status) {
    case 'invalid':
      return 'This part does not follow the format.';
    case 'not_evaluated':
      return 'Not checked, because the length is wrong and this part may be shifted.';
    case 'valid':
      switch (segment.key) {
        case 'incorporationYear':
          return `Incorporated in ${segment.value}`;
        case 'registrationNumber':
          return `Company number ${segment.value} at its registrar`;
        case 'industryCode':
          return 'Five digits, as required';
        default:
          return segment.meaning ?? 'Correct format. This part has no meaning of its own.';
      }
  }
}

const TONES = {
  valid: { box: 'border-line bg-white', value: 'text-ink', text: 'text-ink' },
  invalid: {
    box: 'border-invalid bg-invalid-soft',
    value: 'text-invalid',
    text: 'text-invalid',
  },
  not_evaluated: { box: 'border-dashed border-line-strong', value: 'text-muted', text: 'text-body' },
} as const;

function Segment({ result, segment }: { result: ValidationResult; segment: SegmentResult }) {
  const error = result.errors.find((e) => e.segment === segment.key)?.message;
  const note = segmentNote(result, segment);
  const tone = TONES[segment.status];
  return (
    <li className={`rounded-lg border p-4 ${tone.box}`}>
      <p className="text-sm font-medium text-muted">{segment.label}</p>
      <p className={`mt-1 min-h-7 font-mono text-xl font-medium break-all ${tone.value}`}>
        {segment.value || <span className="font-sans text-base">Missing</span>}
      </p>
      <p className={`mt-2 text-sm font-medium text-pretty ${tone.text}`}>
        {interpretation(segment, error)}
      </p>
      {note && <p className="mt-1 text-sm text-pretty">{note}</p>}
      <p className="mt-3 border-t border-line pt-3 text-sm text-pretty text-muted">
        {SEGMENT_PURPOSE[segment.key]}
      </p>
    </li>
  );
}

export function ValidationBreakdown({ result }: { result: ValidationResult }) {
  const segmentKeys = new Set(result.segments.map((s) => s.key));
  // Segment errors appear on their segment. The rest are listed first.
  const general = result.errors.filter((e) => !e.segment || !segmentKeys.has(e.segment));
  const changed = result.normalized !== '' && result.input !== result.normalized;

  return (
    <div className="space-y-4">
      {general.length > 0 && (
        <ul className="space-y-1 text-sm font-medium text-invalid">
          {general.map((error) => (
            <li key={error.code} className="flex items-start gap-2">
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {error.message}
            </li>
          ))}
        </ul>
      )}
      {result.suggestion && (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink">
          Without the extra separators, this would be valid:
          <span className="flex items-center gap-1 font-mono font-medium">
            {result.suggestion}
            <CopyButton value={result.suggestion} />
          </span>
        </p>
      )}
      {result.warnings.map((warning) => (
        <p
          key={warning.code}
          className="flex items-start gap-2 rounded-lg bg-notice-soft px-4 py-3 text-sm text-notice"
        >
          <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
          {warning.message}
        </p>
      ))}

      {result.segments.length > 0 && (
        <ul
          aria-label="Breakdown"
          className={`grid gap-3 sm:grid-cols-2 ${result.type === 'CIN' ? 'lg:grid-cols-3' : ''}`}
        >
          {result.segments.map((segment) => (
            <Segment key={segment.key} result={result} segment={segment} />
          ))}
        </ul>
      )}
      {result.type === 'LLPIN' && (
        <p className="text-sm">
          An LLPIN is a serial number. It does not contain the state, year or type of the LLP.
        </p>
      )}
      <p className="text-sm text-muted">
        {changed && (
          <>
            You entered{' '}
            <span className="font-mono break-all text-body">{result.input}</span>.{' '}
          </>
        )}
        {result.verification.message}
      </p>
    </div>
  );
}
