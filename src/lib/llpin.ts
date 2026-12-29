import type {
  LLPINSegmentKey,
  LLPINValidationResult,
  SegmentResult,
  ValidationError,
  ValidationWarning,
} from '../types/validation';
import { NOT_CHECKED } from './constants';
import {
  findInvalidCharacters,
  invalidCharactersError,
  normalize,
  precheck,
  stripSeparators,
} from './normalize';

const LETTERS = /^[A-Z]{3}$/;
const DIGITS = /^\d{4}$/;
const CANONICAL = /^([A-Z]{3})-(\d{4})$/;
// No hyphen, or a typographic dash that word processors substitute for one.
const HYPHEN_VARIANT = /^([A-Z]{3})[\u2010-\u2015\u2212]?(\d{4})$/;
const SPLIT_AT_HYPHEN = /^([^-\u2010-\u2015\u2212]*)[-\u2010-\u2015\u2212]([^-\u2010-\u2015\u2212]*)$/;

interface Parts {
  readonly letters: string;
  readonly digits: string;
  /** Where the digits start in the normalized input. */
  readonly digitsAt: number;
}

function buildSegments({ letters, digits, digitsAt }: Parts): SegmentResult[] {
  const segment = (
    key: LLPINSegmentKey,
    label: string,
    value: string,
    start: number,
    pattern: RegExp,
  ): SegmentResult => ({
    key,
    label,
    value,
    start,
    end: start + [...value].length,
    status: pattern.test(value) ? 'valid' : 'invalid',
    // LLPINs form one consecutive series (LLP Rules 2009, rule 14(2)); no part has a meaning.
    meaning: null,
  });
  return [
    segment('seriesLetters', 'Series letters', letters, 0, LETTERS),
    segment('serialDigits', 'Serial digits', digits, digitsAt, DIGITS),
  ];
}

/** Finds the two halves of a malformed LLPIN, or null when there is no reliable way to. */
function locateParts(raw: string): Parts | null {
  const hyphenated = SPLIT_AT_HYPHEN.exec(raw);
  if (hyphenated) {
    const [, letters = '', digits = ''] = hyphenated;
    return letters + digits === ''
      ? null
      : { letters, digits, digitsAt: [...letters].length + 1 };
  }
  const [, letters = '', digits = ''] = /^([A-Z]+)(\d+)$/.exec(raw) ?? [];
  if (letters) return { letters, digits, digitsAt: letters.length };
  if (/^[A-Z0-9]{7}$/.test(raw)) {
    return { letters: raw.slice(0, 3), digits: raw.slice(3), digitsAt: 3 };
  }
  return null;
}

function findStructureErrors(raw: string, parts: Parts | null): ValidationError[] {
  const compact = stripSeparators(raw);
  if (HYPHEN_VARIANT.test(compact)) {
    return [
      {
        code: 'UNEXPECTED_SEPARATOR',
        message: 'An LLPIN has exactly one separator: a hyphen between the letters and the digits.',
      },
    ];
  }

  const errors: ValidationError[] = [];
  const invalid = findInvalidCharacters(raw);
  if (invalid.length > 0) errors.push(invalidCharactersError(invalid));

  if (!parts) {
    errors.push({
      code: 'INVALID_LENGTH',
      message: `An LLPIN is three letters, a hyphen and four digits. This has ${[...compact].length} letters and digits, not 7.`,
    });
    return errors;
  }

  const { letters, digits } = parts;
  if (!LETTERS.test(letters)) {
    const wrongCount = /^[A-Z]*$/.test(letters);
    errors.push({
      code: wrongCount ? 'INVALID_LENGTH' : 'INVALID_LLPIN_LETTERS',
      message: wrongCount
        ? `An LLPIN starts with three letters; this has ${letters.length}.`
        : `An LLPIN must start with three letters, not "${letters}".`,
      segment: 'seriesLetters',
    });
  }
  if (!DIGITS.test(digits)) {
    const wrongCount = /^\d*$/.test(digits);
    errors.push({
      code: wrongCount ? 'INVALID_LENGTH' : 'INVALID_LLPIN_DIGITS',
      message: wrongCount
        ? `An LLPIN ends with four digits; this has ${digits.length}.`
        : `An LLPIN must end with four digits, not "${digits}".`,
      segment: 'serialDigits',
    });
  }
  return errors;
}

export function validateLLPIN(input: string): LLPINValidationResult {
  const base = { input, type: 'LLPIN', verification: NOT_CHECKED } as const;
  const blocked = precheck(input);
  if (blocked) {
    return {
      ...base,
      normalized: '',
      isValid: false,
      errors: [blocked],
      warnings: [],
      segments: [],
      suggestion: null,
      decoded: null,
    };
  }

  const raw = normalize(input);
  const canonical = CANONICAL.exec(raw);
  const match = canonical ?? HYPHEN_VARIANT.exec(raw);

  if (!match) {
    const compact = stripSeparators(raw);
    const suggestion = HYPHEN_VARIANT.test(compact)
      ? `${compact.slice(0, 3)}-${compact.slice(3)}`
      : null;
    // When only the separators are wrong, neither half is at fault.
    const parts = suggestion ? null : locateParts(raw);
    return {
      ...base,
      normalized: raw,
      isValid: false,
      errors: findStructureErrors(raw, parts),
      warnings: [],
      segments: parts ? buildSegments(parts) : [],
      suggestion,
      decoded: null,
    };
  }

  const [, letters = '', digits = ''] = match;
  const warnings: ValidationWarning[] = [];
  if (!canonical) {
    warnings.push({
      code: 'LLPIN_HYPHEN_NORMALIZED',
      message: 'An LLPIN is written with a hyphen after the letters. It has been added here.',
    });
  }
  if (digits === '0000') {
    warnings.push({
      code: 'LLPIN_ZERO_SERIAL',
      message: 'We found no evidence that MCA issues LLPINs ending in 0000. Check this one.',
      segment: 'serialDigits',
    });
  }

  return {
    ...base,
    normalized: `${letters}-${digits}`,
    isValid: true,
    errors: [],
    warnings,
    segments: buildSegments({ letters, digits, digitsAt: 4 }),
    suggestion: null,
    decoded: { seriesLetters: letters, serialDigits: digits },
  };
}
