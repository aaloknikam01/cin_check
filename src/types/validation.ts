export type IdentifierType = 'CIN' | 'LLPIN' | 'UNKNOWN';

export type ValidationErrorCode =
  | 'EMPTY_INPUT'
  | 'INPUT_TOO_LONG'
  | 'UNRECOGNIZED_FORMAT'
  | 'UNSUPPORTED_FOREIGN_IDENTIFIER'
  | 'INVALID_CHARACTERS'
  | 'UNEXPECTED_SEPARATOR'
  | 'INVALID_LENGTH'
  | 'INVALID_LISTING_STATUS'
  | 'INVALID_INDUSTRY_CODE'
  | 'INVALID_STATE_CODE'
  | 'INVALID_YEAR_FORMAT'
  | 'YEAR_TOO_EARLY'
  | 'YEAR_IN_FUTURE'
  | 'INVALID_COMPANY_TYPE'
  | 'INVALID_REGISTRATION_NUMBER'
  | 'INVALID_LLPIN_LETTERS'
  | 'INVALID_LLPIN_DIGITS';

export type ValidationWarningCode =
  | 'LISTED_PRIVATE_COMPANY'
  | 'LLPIN_HYPHEN_NORMALIZED'
  | 'LLPIN_ZERO_SERIAL'
  | 'ZERO_REGISTRATION_NUMBER';

export type CINSegmentKey =
  | 'listingStatus'
  | 'industryCode'
  | 'stateCode'
  | 'incorporationYear'
  | 'companyType'
  | 'registrationNumber';

export type LLPINSegmentKey = 'seriesLetters' | 'serialDigits';
export type SegmentKey = CINSegmentKey | LLPINSegmentKey;

export interface ValidationIssue<Code extends string> {
  readonly code: Code;
  readonly message: string;
  /** The segment at fault. Absent when the issue concerns the whole input. */
  readonly segment?: SegmentKey;
}

export type ValidationError = ValidationIssue<ValidationErrorCode>;
export type ValidationWarning = ValidationIssue<ValidationWarningCode>;

export interface SegmentResult {
  readonly key: SegmentKey;
  readonly label: string;
  /** Characters found in this segment. May be shorter than expected. */
  readonly value: string;
  /** Zero-based character offsets into `normalized`; `end` is exclusive. */
  readonly start: number;
  readonly end: number;
  /** `not_evaluated`: the input has the wrong length, so alignment is unreliable from here on. */
  readonly status: 'valid' | 'invalid' | 'not_evaluated';
  /** Null when invalid, not evaluated, or when no meaning is supported by research. */
  readonly meaning: string | null;
}

export interface StateInfo {
  readonly code: string;
  /** State or union territory. */
  readonly name: string;
  /** Set where the code identifies one registrar within the state. */
  readonly registrar?: string;
  /** `superseded`: still found on existing CINs, but a newer code is in use. */
  readonly status: 'current' | 'superseded';
  /** `circular`: printed in DCA General Circular 12/2000. `observed`: seen in published CINs only. */
  readonly evidence: 'circular' | 'observed';
  readonly note?: string;
}

export interface CompanyTypeInfo {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  /** Null where the code does not say whether the company is public or private. */
  readonly companyClass: 'public' | 'private' | null;
  readonly evidence: 'circular' | 'observed';
}

export interface ListingStatusInfo {
  readonly code: 'L' | 'U';
  readonly name: 'Listed' | 'Unlisted';
}

/** Each attribute is decoded on its own; an invalid segment is null and does not affect others. */
export interface DecodedCIN {
  readonly listingStatus: ListingStatusInfo | null;
  readonly industryCode: string | null;
  readonly state: StateInfo | null;
  readonly incorporationYear: number | null;
  readonly companyType: CompanyTypeInfo | null;
  readonly registrationNumber: string | null;
}

/** LLPINs are serial numbers. They encode no state, year, industry or type. */
export interface DecodedLLPIN {
  readonly seriesLetters: string;
  readonly serialDigits: string;
}

/**
 * This engine checks structure only. It never contacts MCA, so the status is always
 * `not_checked`. A future MCA lookup should widen this type instead of reusing `isValid`.
 */
export interface RegistryVerification {
  readonly status: 'not_checked';
  readonly message: string;
}

interface BaseResult {
  /** Exactly what the caller passed in. */
  readonly input: string;
  /** Trimmed, upper-cased form. Empty when the input was blank or too long to process. */
  readonly normalized: string;
  /** Structural validity only. It does not mean that the entity exists. */
  readonly isValid: boolean;
  readonly errors: readonly ValidationError[];
  readonly warnings: readonly ValidationWarning[];
  readonly segments: readonly SegmentResult[];
  /** A structurally valid identifier obtained only by fixing separators, or null. */
  readonly suggestion: string | null;
  readonly verification: RegistryVerification;
}

export interface CINValidationResult extends BaseResult {
  readonly type: 'CIN';
  /** Null when the segments cannot be located or the input contains separators. */
  readonly decoded: DecodedCIN | null;
}

export interface LLPINValidationResult extends BaseResult {
  readonly type: 'LLPIN';
  readonly decoded: DecodedLLPIN | null;
}

export interface UnknownValidationResult extends BaseResult {
  readonly type: 'UNKNOWN';
  readonly decoded: null;
}

export type ValidationResult =
  | CINValidationResult
  | LLPINValidationResult
  | UnknownValidationResult;

export interface ValidationOptions {
  /** Clock used for the future-year check. Defaults to the current time. */
  readonly now?: Date;
}

export interface BatchItem {
  readonly index: number;
  readonly result: ValidationResult;
  /** Index of the first identical identifier, or null if this is the first. */
  readonly duplicateOf: number | null;
}

export interface BatchResult {
  readonly items: readonly BatchItem[];
  readonly summary: {
    readonly total: number;
    readonly valid: number;
    readonly invalid: number;
    readonly duplicates: number;
    readonly cin: number;
    readonly llpin: number;
    readonly unknown: number;
  };
}
