import { COMPANY_TYPE_CODES } from '../data/companyTypes';
import { STATE_CODE_HINTS, STATE_CODES } from '../data/states';
import type {
  CINSegmentKey,
  CINValidationResult,
  CompanyTypeInfo,
  DecodedCIN,
  ListingStatusInfo,
  SegmentResult,
  StateInfo,
  ValidationError,
  ValidationErrorCode,
  ValidationOptions,
  ValidationWarning,
} from '../types/validation';
import { CIN_LENGTH, CIN_SEGMENTS, EARLIEST_INCORPORATION_YEAR, NOT_CHECKED } from './constants';
import {
  findInvalidCharacters,
  hasSeparators,
  invalidCharactersError,
  normalize,
  precheck,
  stripSeparators,
} from './normalize';

type SegmentCheck<T> =
  | { ok: true; value: T; meaning: string | null }
  | { ok: false; code: ValidationErrorCode; message: string };

const pass = <T>(value: T, meaning: string | null): SegmentCheck<T> => ({
  ok: true,
  value,
  meaning,
});
const fail = (code: ValidationErrorCode, message: string): SegmentCheck<never> => ({
  ok: false,
  code,
  message,
});

/** Full record for a CIN state code, including the registrar and whether it is superseded. */
export function getStateInfo(code: string): StateInfo | null {
  return STATE_CODES.get(normalize(code)) ?? null;
}

/** State or union territory name for a CIN state code, or null if the code is not recognised. */
export function getStateName(code: string): string | null {
  return getStateInfo(code)?.name ?? null;
}

/** Details of a CIN company classification code, or null if the code is not recognised. */
export function getCompanyType(code: string): CompanyTypeInfo | null {
  return COMPANY_TYPE_CODES.get(normalize(code)) ?? null;
}

/** People often type these letters for the digits 0 and 1. The engine never swaps them itself. */
const lookalikeHint = (value: string): string =>
  /^[\dOIL]+$/.test(value) ? ' Check for a letter O, I or L typed in place of 0 or 1.' : '';

function checkListingStatus(value: string, at: string): SegmentCheck<ListingStatusInfo> {
  if (value === 'L') return pass({ code: 'L', name: 'Listed' }, 'Listed');
  if (value === 'U') return pass({ code: 'U', name: 'Unlisted' }, 'Unlisted');
  return fail(
    'INVALID_LISTING_STATUS',
    `Listing status${at} must be L (listed) or U (unlisted), not "${value}".`,
  );
}

function checkIndustryCode(value: string, at: string): SegmentCheck<string> {
  // No meaning is given: the NIC edition used is not recorded in the CIN.
  return /^\d{5}$/.test(value)
    ? pass(value, null)
    : fail(
        'INVALID_INDUSTRY_CODE',
        `Industry code${at} must be five digits, not "${value}".${lookalikeHint(value)}`,
      );
}

function checkState(value: string, at: string): SegmentCheck<StateInfo> {
  const state = STATE_CODES.get(value);
  if (state) {
    return pass(state, state.registrar ? `${state.name} (${state.registrar})` : state.name);
  }
  const hint = STATE_CODE_HINTS.get(value);
  return fail(
    'INVALID_STATE_CODE',
    `State code${at}: "${value}" is not a recognised CIN state code.${hint ? ` ${hint}` : ''}`,
  );
}

/** India has one time zone (UTC+5:30, no daylight saving), so the year is read there. */
function currentYearInIndia(now: Date): number {
  return new Date(now.getTime() + 330 * 60_000).getUTCFullYear();
}

function checkYear(value: string, at: string, now: Date): SegmentCheck<number> {
  if (!/^\d{4}$/.test(value)) {
    return fail(
      'INVALID_YEAR_FORMAT',
      `Incorporation year${at} must be four digits, not "${value}".${lookalikeHint(value)}`,
    );
  }
  const year = Number(value);
  if (year < EARLIEST_INCORPORATION_YEAR) {
    return fail(
      'YEAR_TOO_EARLY',
      `Incorporation year ${value} is before ${EARLIEST_INCORPORATION_YEAR}, when company registration began in India.`,
    );
  }
  if (year > currentYearInIndia(now)) {
    return fail('YEAR_IN_FUTURE', `Incorporation year ${value} is in the future.`);
  }
  return pass(year, value);
}

function checkCompanyType(value: string, at: string): SegmentCheck<CompanyTypeInfo> {
  const type = COMPANY_TYPE_CODES.get(value);
  return type
    ? pass(type, type.name)
    : fail(
        'INVALID_COMPANY_TYPE',
        `Company classification${at}: "${value}" is not a recognised code.`,
      );
}

function checkRegistrationNumber(value: string, at: string): SegmentCheck<string> {
  return /^\d{6}$/.test(value)
    ? pass(value, value)
    : fail(
        'INVALID_REGISTRATION_NUMBER',
        `Registration number${at} must be six digits, not "${value}".${lookalikeHint(value)}`,
      );
}

/** The text of the six segments, in order. */
type Parts = readonly [string, string, string, string, string, string];

/** Cuts at the standard positions. Reliable only when nothing is missing or extra. */
function splitByPosition(characters: readonly string[]): Parts {
  const part = (index: 0 | 1 | 2 | 3 | 4 | 5): string => {
    const { start, end } = CIN_SEGMENTS[index];
    return characters.slice(start, end).join('');
  };
  return [part(0), part(1), part(2), part(3), part(4), part(5)];
}

/**
 * The segments alternate between letters and digits, so they can be told apart even when a
 * character is missing or extra. Null when the input does not follow that pattern.
 */
function splitByPattern(cin: string): Parts | null {
  const match = /^([A-Z]*)(\d+)([A-Z]+)(\d+)([A-Z]+)(\d+)$/.exec(cin);
  if (!match) return null;
  const [, a = '', b = '', c = '', d = '', e = '', f = ''] = match;
  return [a, b, c, d, e, f];
}

function checkSegments(parts: Parts, now: Date) {
  const inPlace = CIN_SEGMENTS.every(({ start, end }, i) => parts[i]?.length === end - start);
  const at = (index: 0 | 1 | 2 | 3 | 4 | 5): string => {
    const { start, end } = CIN_SEGMENTS[index];
    if (!inPlace) return '';
    return end - start === 1 ? ` (character ${end})` : ` (characters ${start + 1}-${end})`;
  };
  return {
    listingStatus: checkListingStatus(parts[0], at(0)),
    industryCode: checkIndustryCode(parts[1], at(1)),
    stateCode: checkState(parts[2], at(2)),
    incorporationYear: checkYear(parts[3], at(3), now),
    companyType: checkCompanyType(parts[4], at(4)),
    registrationNumber: checkRegistrationNumber(parts[5], at(5)),
  } satisfies Record<CINSegmentKey, SegmentCheck<unknown>>;
}

type SegmentChecks = ReturnType<typeof checkSegments>;

const failures = (checks: SegmentChecks): number =>
  Object.values(checks).filter((check) => !check.ok).length;

interface Layout {
  readonly parts: Parts;
  readonly checks: SegmentChecks;
  /** False when a character is missing or extra and we cannot tell where. */
  readonly located: boolean;
}

/** Chooses the reading of the input that explains it with the fewest faults. */
function readLayout(cin: string, characters: readonly string[], now: Date): Layout {
  const byPosition = splitByPosition(characters);
  const positionChecks = checkSegments(byPosition, now);
  const hasRightLength = characters.length === CIN_LENGTH;

  const byPattern = splitByPattern(cin);
  if (byPattern) {
    const checks = checkSegments(byPattern, now);
    if (!hasRightLength || failures(checks) < failures(positionChecks)) {
      return { parts: byPattern, checks, located: true };
    }
  }
  return { parts: byPosition, checks: positionChecks, located: hasRightLength };
}

/** One error for each faulty segment, in reading order. */
function findSegmentErrors({ parts, checks }: Layout): ValidationError[] {
  return CIN_SEGMENTS.flatMap(({ key, label, start, end }, i): ValidationError[] => {
    const check = checks[key];
    if (check.ok) return [];
    const expected = end - start;
    const actual = [...(parts[i] ?? '')].length;
    if (actual === expected) return [{ code: check.code, message: check.message, segment: key }];
    const unit = /\d/.test(parts[i] ?? '') ? 'digit' : 'letter';
    return [
      {
        code: 'INVALID_LENGTH',
        message:
          actual === 0
            ? `${label} is missing.`
            : `${label} needs ${expected} ${unit}${expected === 1 ? '' : 's'}, but "${parts[i]}" has ${actual}.`,
        segment: key,
      },
    ];
  });
}

/**
 * When the segments cannot be located, positions are trusted only up to the first segment that
 * fails, because a missing or extra character shifts everything after it.
 */
function buildSegments({ parts, checks, located }: Layout): SegmentResult[] {
  let trusted = true;
  let offset = 0;
  return CIN_SEGMENTS.map(({ key, label }, i) => {
    const value = parts[i] ?? '';
    const check = checks[key];
    if (!located && !check.ok) trusted = false;
    const start = offset;
    offset += [...value].length;
    return {
      key,
      label,
      value,
      start,
      end: offset,
      status: !trusted ? 'not_evaluated' : check.ok ? 'valid' : 'invalid',
      meaning: trusted && check.ok ? check.meaning : null,
    };
  });
}

function toDecoded(checks: SegmentChecks): DecodedCIN {
  const value = <T>(check: SegmentCheck<T>): T | null => (check.ok ? check.value : null);
  return {
    listingStatus: value(checks.listingStatus),
    industryCode: value(checks.industryCode),
    state: value(checks.stateCode),
    incorporationYear: value(checks.incorporationYear),
    companyType: value(checks.companyType),
    registrationNumber: value(checks.registrationNumber),
  };
}

function findWarnings({
  listingStatus,
  companyType,
  registrationNumber,
}: DecodedCIN): ValidationWarning[] {
  const warnings: ValidationWarning[] = [];
  if (listingStatus?.code === 'L' && companyType?.companyClass === 'private') {
    warnings.push({
      code: 'LISTED_PRIVATE_COMPANY',
      message: `The CIN says listed, but ${companyType.code} is a private company code. This combination is unusual, so check the CIN against MCA records.`,
      segment: 'listingStatus',
    });
  }
  if (registrationNumber === '000000') {
    warnings.push({
      code: 'ZERO_REGISTRATION_NUMBER',
      message:
        'We found no evidence that MCA issues the registration number 000000. Check the CIN against MCA records.',
      segment: 'registrationNumber',
    });
  }
  return warnings;
}

export function validateCIN(input: string, options: ValidationOptions = {}): CINValidationResult {
  const base = { input, type: 'CIN', verification: NOT_CHECKED } as const;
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

  const normalized = normalize(input);

  // The circular allows no separators, so they are an error, but a fix can be offered.
  if (hasSeparators(normalized)) {
    const repaired = validateCIN(stripSeparators(normalized), options);
    return {
      ...base,
      normalized,
      isValid: false,
      errors: [
        {
          code: 'UNEXPECTED_SEPARATOR',
          message:
            'A CIN is written without spaces, hyphens, hidden characters or other separators.',
        },
        // Whatever else is wrong once the separators are ignored.
        ...repaired.errors.filter((e) => e.code !== 'EMPTY_INPUT'),
      ],
      warnings: [],
      segments: [],
      suggestion: repaired.isValid ? repaired.normalized : null,
      decoded: null,
    };
  }

  const errors: ValidationError[] = [];
  const invalid = findInvalidCharacters(normalized);
  if (invalid.length > 0) errors.push(invalidCharactersError(invalid));

  // Counted in characters, so that an emoji counts once and is never cut in half.
  const characters = [...normalized];
  const layout = readLayout(normalized, characters, options.now ?? new Date());
  const segmentErrors = layout.located ? findSegmentErrors(layout) : [];
  if (characters.length !== CIN_LENGTH) {
    const total = `A CIN has ${CIN_LENGTH} characters; this has ${characters.length}.`;
    const first = segmentErrors.findIndex((e) => e.code === 'INVALID_LENGTH');
    const located = segmentErrors[first];
    if (located) segmentErrors[first] = { ...located, message: `${located.message} ${total}` };
    else errors.push({ code: 'INVALID_LENGTH', message: total });
  }
  errors.push(...segmentErrors);

  const decoded = layout.located ? toDecoded(layout.checks) : null;
  return {
    ...base,
    normalized,
    isValid: errors.length === 0,
    errors,
    warnings: decoded ? findWarnings(decoded) : [],
    segments: buildSegments(layout),
    suggestion: null,
    decoded,
  };
}

/**
 * Decodes each segment independently, so a bad segment is null and the rest still decode.
 * Returns null when the segments cannot be told apart. A non-null result does not mean that the
 * CIN is valid; use validateCIN() for that.
 */
export function decodeCIN(input: string, options: ValidationOptions = {}): DecodedCIN | null {
  return validateCIN(input, options).decoded;
}
