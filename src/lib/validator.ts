import type {
  BatchItem,
  BatchResult,
  IdentifierType,
  UnknownValidationResult,
  ValidationError,
  ValidationOptions,
  ValidationResult,
} from '../types/validation';
import { validateCIN } from './cin';
import { CIN_LENGTH, NOT_CHECKED } from './constants';
import { validateLLPIN } from './llpin';
import { normalize, precheck, stripSeparators } from './normalize';

const count = (value: string, pattern: RegExp): number => value.match(pattern)?.length ?? 0;

/**
 * Decides which identifier the user most likely meant, so that a malformed value gets specific
 * errors. This is a guess about intent and never makes a value valid.
 */
export function detectIdentifierType(input: string): IdentifierType {
  if (precheck(input)) return 'UNKNOWN';
  const value = normalize(input);
  const compact = stripSeparators(value);

  // F plus digits is a foreign company or foreign LLP number, not a short LLPIN.
  if (/^F\d+$/.test(compact)) return 'UNKNOWN';

  const looksLikeLLPIN =
    /^[A-Z]{2,4}\d{3,5}$/.test(compact) ||
    (/^[A-Z0-9]{2,4}-[A-Z0-9]{3,5}$/.test(value) && /[A-Z]/.test(value) && /\d/.test(value));
  if (looksLikeLLPIN) return 'LLPIN';

  const digits = count(compact, /\d/g);
  const letters = count(compact, /[A-Z]/g);
  const nearCINLength = Math.abs(compact.length - CIN_LENGTH) <= 3;
  const looksLikeCIN =
    /^[A-Z0-9]{21}$/.test(value) ||
    /^[LU]\d{5}/.test(compact) ||
    /\d{5}[A-Z]{2}\d{4}[A-Z]{3}/.test(compact) ||
    (nearCINLength && digits >= 8 && letters >= 4);
  return looksLikeCIN ? 'CIN' : 'UNKNOWN';
}

function unknownResult(input: string): UnknownValidationResult {
  const blocked = precheck(input);
  const normalized = blocked ? '' : normalize(input);
  const error: ValidationError =
    blocked ??
    (/^F\d{4,6}$/.test(stripSeparators(normalized))
      ? {
          code: 'UNSUPPORTED_FOREIGN_IDENTIFIER',
          message:
            'This looks like a foreign company or foreign LLP number (FCRN or FLLPIN), which this tool does not validate.',
        }
      : {
          code: 'UNRECOGNIZED_FORMAT',
          message: 'This does not look like a CIN (21 characters) or an LLPIN (such as AAA-1234).',
        });
  return {
    input,
    type: 'UNKNOWN',
    normalized,
    isValid: false,
    errors: [error],
    warnings: [],
    segments: [],
    suggestion: null,
    decoded: null,
    verification: NOT_CHECKED,
  };
}

/** Detects the identifier type and validates it. */
export function validateIdentifier(
  input: string,
  options: ValidationOptions = {},
): ValidationResult {
  switch (detectIdentifierType(input)) {
    case 'CIN':
      return validateCIN(input, options);
    case 'LLPIN':
      return validateLLPIN(input);
    case 'UNKNOWN':
      return unknownResult(input);
  }
}

/**
 * Validates a mixed list and marks repeats. Values are compared in normalized form, so
 * "aaa1234" repeats "AAA-1234". Blank and over-long entries are never marked as repeats.
 */
export function validateBatch(
  inputs: readonly string[],
  options: ValidationOptions = {},
): BatchResult {
  const shared: ValidationOptions = { now: options.now ?? new Date() };
  const firstSeen = new Map<string, number>();

  const items = inputs.map((input, index): BatchItem => {
    const result = validateIdentifier(input, shared);
    const key = result.normalized;
    const duplicateOf = key === '' ? null : (firstSeen.get(key) ?? null);
    if (key !== '' && duplicateOf === null) firstSeen.set(key, index);
    return { index, result, duplicateOf };
  });

  const tally = (test: (item: BatchItem) => boolean): number => items.filter(test).length;
  const valid = tally((i) => i.result.isValid);
  return {
    items,
    summary: {
      total: items.length,
      valid,
      invalid: items.length - valid,
      duplicates: tally((i) => i.duplicateOf !== null),
      cin: tally((i) => i.result.type === 'CIN'),
      llpin: tally((i) => i.result.type === 'LLPIN'),
      unknown: tally((i) => i.result.type === 'UNKNOWN'),
    },
  };
}

/** A word that is clearly one whole identifier, or close to it. */
const WHOLE_IDENTIFIER = /^(?:[A-Z0-9]{19,23}|[A-Z]{3}-?\d{4})$/i;

/**
 * Splits pasted text on line breaks, commas, semicolons and tabs, and drops blank entries.
 * Spaces separate entries only when every word is a whole identifier, so that a CIN written
 * with spaces inside stays in one piece and gets a helpful error.
 */
export function splitIdentifiers(text: string): string[] {
  return text
    .split(/[\r\n\v\f\u0085\u2028\u2029,;\t]+/)
    .flatMap((line) => {
      const words = line.trim().split(/\s+/);
      return words.length > 1 && words.every((word) => WHOLE_IDENTIFIER.test(word))
        ? words
        : [line.trim()];
    })
    .filter((entry) => normalize(entry) !== '');
}
