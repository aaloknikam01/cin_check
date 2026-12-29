import { describe, expect, it } from 'vitest';
import {
  detectIdentifierType,
  MAX_INPUT_LENGTH,
  splitIdentifiers,
  validateBatch,
  validateCIN,
  validateIdentifier,
  validateLLPIN,
} from '../src/lib';
import { NOW } from './fixtures';

const CIN = 'L17110MH1973PLC019786';
const LLPIN = 'AAO-1423';
const check = (input: string) => validateIdentifier(input, { now: NOW });

describe('type detection', () => {
  it.each([
    [CIN, 'CIN'],
    ['l17110mh1973plc019786', 'CIN'],
    ['X17110MH1973PLC019786', 'CIN'],
    ['L17110MH1973PLC01978', 'CIN'],
    ['L17110MH1973PLC0197866', 'CIN'],
    ['L17110', 'CIN'],
    ['ABCDEFGHIJKLMNOPQRSTU', 'CIN'],
    ['123456789012345678901', 'CIN'],
    ['L 17110 MH 1973 PLC 019786', 'CIN'],
    [LLPIN, 'LLPIN'],
    ['aao1423', 'LLPIN'],
    ['AAO-142', 'LLPIN'],
    ['A1O-1423', 'LLPIN'],
    ['AAO-14B3', 'LLPIN'],
    ['hello world', 'UNKNOWN'],
    ['022-1234', 'UNKNOWN'],
    ['1234567890', 'UNKNOWN'],
    ['F04662', 'UNKNOWN'],
    ['', 'UNKNOWN'],
  ])('reads "%s" as %s', (input, type) => {
    expect(detectIdentifierType(input)).toBe(type);
    expect(check(input).type).toBe(type);
  });
});

describe('validateIdentifier', () => {
  it('agrees with the specific validators', () => {
    expect(check(CIN)).toEqual(validateCIN(CIN, { now: NOW }));
    expect(check(LLPIN)).toEqual(validateLLPIN(LLPIN));
  });

  it.each(['', '   ', '\n\t', '\u200B'])('reports blank input %j as empty', (input) => {
    expect(check(input).errors.map((e) => e.code)).toEqual(['EMPTY_INPUT']);
  });

  it.each(['hello world', 'FileSure Private Limited', '!!!', '<script>alert(1)</script>', '😀'])(
    'reports random text as unrecognized: %s',
    (input) => {
      const result = check(input);
      expect(result.isValid).toBe(false);
      expect(result.errors.map((e) => e.code)).toEqual(['UNRECOGNIZED_FORMAT']);
    },
  );

  it('explains that foreign company numbers are not covered', () => {
    expect(check('F04662').errors[0]?.code).toBe('UNSUPPORTED_FOREIGN_IDENTIFIER');
  });

  it('rejects over-long input on every entry point, without processing it', () => {
    const long = 'L'.repeat(1_000_000);
    for (const result of [check(long), validateCIN(long), validateLLPIN(long)]) {
      expect(result.errors.map((e) => e.code)).toEqual(['INPUT_TOO_LONG']);
      expect(result.normalized).toBe('');
    }
  });

  it('applies the length limit exactly', () => {
    const code = (length: number) => check('x'.repeat(length)).errors[0]?.code;
    expect(code(MAX_INPUT_LENGTH)).toBe('UNRECOGNIZED_FORMAT');
    expect(code(MAX_INPUT_LENGTH + 1)).toBe('INPUT_TOO_LONG');
  });
});

describe('structural validity is not MCA verification', () => {
  it.each([CIN, LLPIN, 'nonsense', ''])('never claims a registry check for "%s"', (input) => {
    expect(check(input).verification.status).toBe('not_checked');
  });

  it('accepts a well-formed CIN that was made up, and says that it is unverified', () => {
    const result = check('U12345MH2020PTC999999');
    expect(result.isValid).toBe(true);
    expect(result.verification.message).toContain('not been verified against MCA');
  });
});

describe('validateBatch', () => {
  it('handles a mixed list and keeps its order', () => {
    const inputs = [CIN, LLPIN, 'random', '', 'L17110ZZ1973PLC019786'];
    const { items, summary } = validateBatch(inputs, { now: NOW });
    expect(items.map((i) => i.result.input)).toEqual(inputs);
    expect(items.map((i) => i.index)).toEqual([0, 1, 2, 3, 4]);
    expect(summary).toEqual({
      total: 5,
      valid: 2,
      invalid: 3,
      duplicates: 0,
      cin: 2,
      llpin: 1,
      unknown: 2,
    });
  });

  it('marks repeats after normalization and points to the first one', () => {
    const { items, summary } = validateBatch(
      [CIN, LLPIN, ` ${CIN.toLowerCase()} `, 'aao1423', CIN],
      { now: NOW },
    );
    expect(items.map((i) => i.duplicateOf)).toEqual([null, null, 0, 1, 0]);
    expect(summary.duplicates).toBe(3);
    expect(summary.valid).toBe(5);
  });

  it('does not treat blank or over-long entries as repeats', () => {
    const long = 'A'.repeat(MAX_INPUT_LENGTH + 1);
    const { summary } = validateBatch(['', ' ', long, long]);
    expect(summary.duplicates).toBe(0);
  });

  it('accepts an empty list', () => {
    expect(validateBatch([]).summary.total).toBe(0);
  });
});

describe('splitIdentifiers', () => {
  it('splits on lines, commas, semicolons and tabs, and drops blanks', () => {
    expect(splitIdentifiers(`${CIN}\r\n${LLPIN}, x;\t y \n\n`)).toEqual([CIN, LLPIN, 'x', 'y']);
    expect(splitIdentifiers('  \n ')).toEqual([]);
  });

  it('drops lines that hold only hidden characters', () => {
    expect(splitIdentifiers(`${CIN}\n\u200B\n\u2028${LLPIN}`)).toEqual([CIN, LLPIN]);
  });

  it('splits on spaces only between whole identifiers', () => {
    expect(splitIdentifiers(`${CIN} ${LLPIN}  aai1851`)).toEqual([CIN, LLPIN, 'aai1851']);
    for (const text of ['L 17110 MH 1973 PLC 019786', 'L17110MH1973 PLC019786', 'AAO 1423']) {
      expect(splitIdentifiers(text)).toEqual([text]);
    }
  });
});
