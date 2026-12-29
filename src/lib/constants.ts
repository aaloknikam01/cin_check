import type { CINSegmentKey, RegistryVerification } from '../types/validation';

export const CIN_LENGTH = 21;

/** Inputs longer than this are rejected before any other processing. */
export const MAX_INPUT_LENGTH = 100;

/**
 * Indian company registration began with Act XLIII of 1850, so an earlier year cannot be a
 * registration year. This floor is our inference, not a published MCA limit.
 */
export const EARLIEST_INCORPORATION_YEAR = 1850;

export interface CINSegmentSpec {
  readonly key: CINSegmentKey;
  readonly label: string;
  /** Zero-based offsets; `end` is exclusive. */
  readonly start: number;
  readonly end: number;
}

export const CIN_SEGMENTS = [
  { key: 'listingStatus', label: 'Listing status', start: 0, end: 1 },
  { key: 'industryCode', label: 'Industry code', start: 1, end: 6 },
  { key: 'stateCode', label: 'State code', start: 6, end: 8 },
  { key: 'incorporationYear', label: 'Incorporation year', start: 8, end: 12 },
  { key: 'companyType', label: 'Company classification', start: 12, end: 15 },
  { key: 'registrationNumber', label: 'Registration number', start: 15, end: 21 },
] as const satisfies readonly CINSegmentSpec[];

export const NOT_CHECKED: RegistryVerification = Object.freeze({
  status: 'not_checked',
  message: 'Format check only. This identifier has not been verified against MCA records.',
});
