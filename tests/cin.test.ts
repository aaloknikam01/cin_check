import { describe, expect, it } from 'vitest';
import { COMPANY_TYPE_CODES } from '../src/data/companyTypes';
import { STATE_CODES } from '../src/data/states';
import { decodeCIN, getCompanyType, getStateInfo, getStateName, validateCIN } from '../src/lib';
import type { CINValidationResult } from '../src/lib';
import { NOW, REAL_CIN_BY_STATE, REAL_CIN_BY_TYPE } from './fixtures';

const EXAMPLE = 'L17110MH1973PLC019786';
const check = (input: string): CINValidationResult => validateCIN(input, { now: NOW });
const codes = (input: string): string[] => check(input).errors.map((e) => e.code);

describe('valid CINs', () => {
  it('returns the complete structured result', () => {
    expect(check(EXAMPLE)).toMatchObject({
      input: EXAMPLE,
      normalized: EXAMPLE,
      type: 'CIN',
      isValid: true,
      errors: [],
      warnings: [],
      suggestion: null,
      decoded: {
        listingStatus: { code: 'L', name: 'Listed' },
        industryCode: '17110',
        state: { code: 'MH', name: 'Maharashtra' },
        incorporationYear: 1973,
        companyType: { code: 'PLC', companyClass: 'public' },
        registrationNumber: '019786',
      },
    });
  });

  it('breaks the CIN into six segments that rebuild it exactly', () => {
    const { segments } = check(EXAMPLE);
    expect(segments.map((s) => s.value)).toEqual(['L', '17110', 'MH', '1973', 'PLC', '019786']);
    expect(segments.every((s) => s.status === 'valid')).toBe(true);
    for (const s of segments) expect(EXAMPLE.slice(s.start, s.end)).toBe(s.value);
  });

  it('does not claim a meaning for the industry code', () => {
    expect(check(EXAMPLE).segments[1]?.meaning).toBeNull();
  });

  it.each(Object.entries(REAL_CIN_BY_STATE))('accepts a published %s CIN', (code, cin) => {
    const result = check(cin);
    expect(result.errors).toEqual([]);
    expect(result.decoded?.state?.code).toBe(code);
  });

  it.each(Object.entries(REAL_CIN_BY_TYPE))('accepts a published %s CIN', (code, cin) => {
    const result = check(cin);
    expect(result.errors).toEqual([]);
    expect(result.decoded?.companyType?.code).toBe(code);
  });

  it('accepts a pre-2014 company recoded to Telangana', () => {
    expect(check('U40109TG2000SGC034116').isValid).toBe(true);
  });

  it('accepts industry codes 00000 (diversified) and 99999', () => {
    expect(check('L00000MH1973PLC019786').isValid).toBe(true);
    expect(check('U99999AP1966PLC001119').isValid).toBe(true);
  });
});

describe('normalization', () => {
  it('accepts lowercase and mixed case', () => {
    expect(check('l17110mh1973PLC019786')).toMatchObject({ normalized: EXAMPLE, isValid: true });
  });

  it.each([
    ['spaces', `  ${EXAMPLE}   `],
    ['tabs and new lines', `\t\n${EXAMPLE}\r\n`],
    ['non-breaking spaces', `\u00A0${EXAMPLE}\u00A0`],
    ['zero-width characters', `\u200B${EXAMPLE}\uFEFF`],
    ['text-direction marks', `\u202A${EXAMPLE}\u202C`],
  ])('trims surrounding %s and keeps the original input', (_name, input) => {
    expect(check(input)).toMatchObject({ input, normalized: EXAMPLE, isValid: true });
  });
});

describe('length', () => {
  it.each([
    ['listing status missing', '17110MH1973PLC019786', 'listingStatus', 'missing', 20],
    ['listing status doubled', 'LL17110MH1973PLC019786', 'listingStatus', 'has 2', 22],
    ['industry code short', 'L1711MH1973PLC019786', 'industryCode', 'has 4', 20],
    ['industry code long', 'L171100MH1973PLC019786', 'industryCode', 'has 6', 22],
    ['state short', 'L17110M1973PLC019786', 'stateCode', 'has 1', 20],
    ['year short', 'L17110MH197PLC019786', 'incorporationYear', 'has 3', 20],
    ['company type short', 'L17110MH1973PL019786', 'companyType', 'has 2', 20],
    ['registration short', 'L17110MH1973PLC01978', 'registrationNumber', 'has 5', 20],
    ['registration long', 'L17110MH1973PLC0197860', 'registrationNumber', 'has 7', 22],
  ])('names the segment at fault: %s', (_name, input, segment, detail, length) => {
    const { isValid, errors, segments } = check(input);
    expect(isValid).toBe(false);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ code: 'INVALID_LENGTH', segment });
    expect(errors[0]?.message).toContain(detail);
    expect(errors[0]?.message).toContain(`this has ${length}`);
    expect(segments.filter((s) => s.status !== 'valid').map((s) => s.key)).toEqual([segment]);
    expect(segments.map((s) => s.value).join('')).toBe(input);
  });

  it('still decodes the other segments when the fault can be located', () => {
    expect(check('L17110MH1973PLC01978').decoded).toMatchObject({
      state: { code: 'MH' },
      incorporationYear: 1973,
      registrationNumber: null,
    });
  });

  it('finds two length faults that cancel out to 21 characters', () => {
    const { errors } = check('L1711MH1973PLC0197866');
    expect(errors.map((e) => e.segment)).toEqual(['industryCode', 'registrationNumber']);
  });

  it('does not judge later segments when the fault cannot be located', () => {
    // The state code is gone, so the letters and digits no longer alternate as expected.
    const { segments, decoded, errors } = check('L171101973PLC019786');
    expect(errors.map((e) => e.message)).toEqual(['A CIN has 21 characters; this has 19.']);
    expect(decoded).toBeNull();
    expect(segments.map((s) => s.status)).toEqual([
      'valid',
      'valid',
      'not_evaluated',
      'not_evaluated',
      'not_evaluated',
      'not_evaluated',
    ]);
  });
});

describe('invalid characters and separators', () => {
  it('names each invalid character once', () => {
    const { errors } = check('L17110MH1973PLC01@7@6');
    expect(errors.map((e) => e.code)).toEqual([
      'INVALID_CHARACTERS',
      'INVALID_REGISTRATION_NUMBER',
    ]);
    expect(errors[0]?.message.match(/"@"/g)).toHaveLength(1);
  });

  it.each([
    ['dotless i', 'U65991BR2019GO\u0131044482'],
    ['Cyrillic M', 'L17110\u041CH1973PLC019786'],
    ['full-width digit', 'L1711\uFF10MH1973PLC019786'],
    ['Devanagari digit', 'L1711\u0966MH1973PLC019786'],
  ])('rejects a look-alike character: %s', (_name, input) => {
    expect(codes(input)).toContain('INVALID_CHARACTERS');
  });

  it('counts an emoji as one character and never cuts it in half', () => {
    const { errors, segments } = check('\u{1F600}17110MH1973PLC019786');
    expect(errors.map((e) => e.code)).toEqual(['INVALID_CHARACTERS', 'INVALID_LISTING_STATUS']);
    expect(segments[0]?.value).toBe('\u{1F600}');
  });

  it('hints at a letter typed for a digit, but never swaps it', () => {
    const result = check('L1711OMH1973PLC019786');
    expect(result.errors[0]?.message).toContain('letter O');
    expect(result.normalized).toBe('L1711OMH1973PLC019786');
    expect(result.suggestion).toBeNull();
  });

  it.each([
    'L 17110 MH 1973 PLC 019786',
    'L-17110-MH-1973-PLC-019786',
    'L17110\u00ADMH1973PLC019786',
    'L17110\u0007MH1973PLC019786',
  ])(
    'rejects separators but suggests the fix: %s',
    (input) => {
      expect(check(input)).toMatchObject({ isValid: false, suggestion: EXAMPLE });
      expect(codes(input)).toEqual(['UNEXPECTED_SEPARATOR']);
    },
  );

  it('reports other problems too, and suggests nothing, when separators are not the only fault', () => {
    const result = check('L17110 ZZ 1973 PLC 019786');
    expect(result.errors.map((e) => e.code)).toEqual(['UNEXPECTED_SEPARATOR', 'INVALID_STATE_CODE']);
    expect(result.suggestion).toBeNull();
  });
});

describe('segment errors', () => {
  it.each([
    ['listing status', 'X17110MH1973PLC019786', 'INVALID_LISTING_STATUS', 'listingStatus'],
    ['listing status digit', '117110MH1973PLC019786', 'INVALID_LISTING_STATUS', 'listingStatus'],
    ['industry code', 'L1711OMH1973PLC019786', 'INVALID_INDUSTRY_CODE', 'industryCode'],
    ['state', 'L17110ZZ1973PLC019786', 'INVALID_STATE_CODE', 'stateCode'],
    ['year letters', 'L17110MH19X3PLC019786', 'INVALID_YEAR_FORMAT', 'incorporationYear'],
    ['year too early', 'L17110MH1849PLC019786', 'YEAR_TOO_EARLY', 'incorporationYear'],
    ['future year', 'L17110MH2027PLC019786', 'YEAR_IN_FUTURE', 'incorporationYear'],
    ['company type', 'L17110MH1973ABC019786', 'INVALID_COMPANY_TYPE', 'companyType'],
    ['registration letter', 'L17110MH1973PLC01978A', 'INVALID_REGISTRATION_NUMBER', 'registrationNumber'],
  ])('reports only the fault: %s', (_name, input, code, segment) => {
    const { isValid, errors, segments } = check(input);
    expect(isValid).toBe(false);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatchObject({ code, segment });
    expect(segments.filter((s) => s.status === 'invalid').map((s) => s.key)).toEqual([segment]);
  });

  it('reports every fault at once, in reading order', () => {
    expect(codes('XABCDEZZ9999ABCABCDEF')).toEqual([
      'INVALID_LISTING_STATUS',
      'INVALID_INDUSTRY_CODE',
      'INVALID_STATE_CODE',
      'YEAR_IN_FUTURE',
      'INVALID_COMPANY_TYPE',
      'INVALID_REGISTRATION_NUMBER',
    ]);
  });

  it.each(['UK', 'LA', 'CG', 'DH'])('rejects %s and points to the code MCA uses', (code) => {
    const { errors } = check(`U72900${code}2020PTC000123`);
    expect(errors[0]?.code).toBe('INVALID_STATE_CODE');
    expect(errors[0]?.message).toMatch(/ uses [A-Z]{2}/);
  });
});

describe('year boundaries', () => {
  const withYear = (year: number): string => `L17110MH${year}PLC019786`;

  it('accepts 1850 and the current year', () => {
    expect(check(withYear(1850)).isValid).toBe(true);
    expect(check(withYear(2026)).isValid).toBe(true);
  });

  it('uses Indian time around new year', () => {
    const cin = withYear(2027);
    // 18:29 UTC is 23:59 in India; one minute later it is 1 January.
    expect(validateCIN(cin, { now: new Date('2026-12-31T18:29:00Z') }).isValid).toBe(false);
    expect(validateCIN(cin, { now: new Date('2026-12-31T18:30:00Z') }).isValid).toBe(true);
  });
});

describe('warnings', () => {
  it('questions registration number 000000 without failing it, as no source forbids it', () => {
    const result = check('L17110MH1973PLC000000');
    expect(result.isValid).toBe(true);
    expect(result.warnings.map((w) => w.code)).toEqual(['ZERO_REGISTRATION_NUMBER']);
  });

  it('flags a listed private company without failing it', () => {
    const result = check('L17110MH1973PTC019786');
    expect(result.isValid).toBe(true);
    expect(result.warnings.map((w) => w.code)).toEqual(['LISTED_PRIVATE_COMPANY']);
  });

  it('does not flag listed government companies', () => {
    expect(check('L27109DL1973GOI006454').warnings).toEqual([]);
  });
});

describe('decodeCIN', () => {
  it('decodes the remaining segments when one is invalid', () => {
    expect(decodeCIN('L17110ZZ1973PLC019786', { now: NOW })).toMatchObject({
      listingStatus: { code: 'L' },
      state: null,
      incorporationYear: 1973,
      companyType: { code: 'PLC' },
      registrationNumber: '019786',
    });
  });

  it('returns null when the segments cannot be located', () => {
    expect(decodeCIN('')).toBeNull();
    expect(decodeCIN('L17110')).toBeNull();
  });
});

describe('reference data', () => {
  it('has a published example for every state code, and no extras', () => {
    expect([...STATE_CODES.keys()].sort()).toEqual(Object.keys(REAL_CIN_BY_STATE).sort());
  });

  it('has the 35 state codes and 11 company types of Circular 12/2000', () => {
    const inCircular = (m: ReadonlyMap<string, { evidence: string }>): number =>
      [...m.values()].filter((v) => v.evidence === 'circular').length;
    expect(inCircular(STATE_CODES)).toBe(35);
    expect(inCircular(COMPANY_TYPE_CODES)).toBe(11);
  });

  it.each([...COMPANY_TYPE_CODES.keys()])('accepts company type %s in a CIN', (code) => {
    expect(check(`U17110MH2020${code}019786`).isValid).toBe(true);
  });

  it('looks up states and tolerates case and spaces', () => {
    expect(getStateName('MH')).toBe('Maharashtra');
    expect(getStateName(' mh ')).toBe('Maharashtra');
    expect(getStateName('ZZ')).toBeNull();
    expect(getStateName('')).toBeNull();
  });

  it('maps old and new codes to the same state', () => {
    for (const [older, newer] of [['OR', 'OD'], ['UR', 'UT'], ['TG', 'TS']] as const) {
      expect(getStateName(older)).toBe(getStateName(newer));
      expect(getStateInfo(older)?.status).toBe('superseded');
      expect(getStateInfo(newer)?.status).toBe('current');
    }
  });

  it('exposes the registrar for registrar-specific codes', () => {
    expect(getStateInfo('TZ')).toMatchObject({ name: 'Tamil Nadu', registrar: 'RoC Coimbatore' });
  });

  it('looks up company types', () => {
    expect(getCompanyType('ptc')?.name).toBe('Private limited company');
    expect(getCompanyType('FLC')?.companyClass).toBe('public');
    expect(getCompanyType('XYZ')).toBeNull();
    expect(getCompanyType('constructor')).toBeNull();
  });
});
