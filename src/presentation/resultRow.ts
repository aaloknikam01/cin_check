import type { ValidationResult } from '../lib';

/** A validation result as plain display text. The table, cards, clipboard and CSV all use it. */
export interface ResultRow {
  readonly identifier: string;
  readonly status: 'Valid' | 'Invalid';
  readonly identifierType: 'CIN' | 'LLPIN' | 'Unrecognised';
  readonly entityType: 'Company' | 'LLP' | 'Unrecognised';
  /** The fields below are empty when the value could not be decoded. */
  readonly listingStatus: string;
  readonly state: string;
  readonly registrar: string;
  readonly year: string;
  readonly companyType: string;
  readonly errors: string;
}

export const NOT_APPLICABLE = 'Not applicable';

export function toResultRow(result: ValidationResult): ResultRow {
  const common = {
    identifier: result.normalized || result.input,
    status: result.isValid ? 'Valid' : 'Invalid',
    errors: result.errors.map((e) => e.message).join(' '),
  } as const;

  switch (result.type) {
    case 'CIN': {
      const { decoded } = result;
      return {
        ...common,
        identifierType: 'CIN',
        entityType: 'Company',
        listingStatus: decoded?.listingStatus?.name ?? '',
        state: decoded?.state?.name ?? '',
        registrar: decoded?.state?.registrar ?? '',
        year: decoded?.incorporationYear?.toString() ?? '',
        companyType: decoded?.companyType?.name ?? '',
      };
    }
    case 'LLPIN':
      // An LLPIN is a serial number and carries none of these.
      return {
        ...common,
        identifierType: 'LLPIN',
        entityType: 'LLP',
        listingStatus: NOT_APPLICABLE,
        state: NOT_APPLICABLE,
        registrar: '',
        year: NOT_APPLICABLE,
        companyType: NOT_APPLICABLE,
      };
    case 'UNKNOWN':
      return {
        ...common,
        identifierType: 'Unrecognised',
        entityType: 'Unrecognised',
        listingStatus: '',
        state: '',
        registrar: '',
        year: '',
        companyType: '',
      };
  }
}
