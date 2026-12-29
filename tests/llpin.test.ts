import { describe, expect, it } from 'vitest';
import { validateLLPIN } from '../src/lib';

const codes = (input: string): string[] => validateLLPIN(input).errors.map((e) => e.code);

describe('valid LLPINs', () => {
  // Published LLPINs, including the letters I and O.
  it.each(['AAA-7663', 'AAI-1851', 'AAO-1423', 'AAO-9664'])('accepts %s', (llpin) => {
    expect(validateLLPIN(llpin)).toMatchObject({
      input: llpin,
      normalized: llpin,
      type: 'LLPIN',
      isValid: true,
      errors: [],
      warnings: [],
      decoded: { seriesLetters: llpin.slice(0, 3), serialDigits: llpin.slice(4) },
    });
  });

  it('gives positions but no meaning for either segment', () => {
    const { segments, normalized } = validateLLPIN('AAO-1423');
    expect(segments.map((s) => s.meaning)).toEqual([null, null]);
    for (const s of segments) expect(normalized.slice(s.start, s.end)).toBe(s.value);
  });

  it('accepts lowercase and surrounding whitespace', () => {
    expect(validateLLPIN('  aao-1423\n')).toMatchObject({ normalized: 'AAO-1423', isValid: true });
  });

  it.each([
    ['no hyphen', 'AAO1423'],
    ['en dash', 'AAO\u20131423'],
    ['em dash', 'AAO\u20141423'],
    ['non-breaking hyphen', 'AAO\u20111423'],
  ])('normalizes %s and says so', (_name, input) => {
    const result = validateLLPIN(input);
    expect(result).toMatchObject({ input, normalized: 'AAO-1423', isValid: true });
    expect(result.warnings.map((w) => w.code)).toEqual(['LLPIN_HYPHEN_NORMALIZED']);
  });

  it('accepts serial 0000 with a warning', () => {
    const result = validateLLPIN('AAB-0000');
    expect(result.isValid).toBe(true);
    expect(result.warnings.map((w) => w.code)).toEqual(['LLPIN_ZERO_SERIAL']);
  });
});

describe('malformed LLPINs', () => {
  it.each([
    ['too few digits', 'AAO-142', ['INVALID_LENGTH']],
    ['too many digits', 'AAO-14235', ['INVALID_LENGTH']],
    ['too few letters', 'AA-1423', ['INVALID_LENGTH']],
    ['too many letters', 'AAAO-1423', ['INVALID_LENGTH']],
    ['digit among the letters', 'A1O-1423', ['INVALID_LLPIN_LETTERS']],
    ['letter among the digits', 'AAO-14B3', ['INVALID_LLPIN_DIGITS']],
    ['letters and digits swapped', '1423-AAO', ['INVALID_LLPIN_LETTERS', 'INVALID_LLPIN_DIGITS']],
    ['invalid character', 'AAO-14#3', ['INVALID_CHARACTERS', 'INVALID_LLPIN_DIGITS']],
    ['blank', '   ', ['EMPTY_INPUT']],
    ['only a hyphen', '-', ['INVALID_LENGTH']],
  ])('rejects %s', (_name, input, expected) => {
    expect(validateLLPIN(input).isValid).toBe(false);
    expect(codes(input)).toEqual(expected);
  });

  it.each(['AAO 1423', 'AAO--1423', 'AA-O1423', 'A-A-O-1423', 'AAO/1423'])(
    'rejects the separators in "%s" but suggests the fix',
    (input) => {
      expect(codes(input)).toEqual(['UNEXPECTED_SEPARATOR']);
      expect(validateLLPIN(input).suggestion).toBe('AAO-1423');
    },
  );

  it.each([
    ['AAO-142', 'serialDigits', 'has 3'],
    ['AAO142', 'serialDigits', 'has 3'],
    ['AAO-14235', 'serialDigits', 'has 5'],
    ['AA-1423', 'seriesLetters', 'has 2'],
    ['AA-14233', 'seriesLetters', 'has 2'],
    ['AAOB-123', 'seriesLetters', 'has 4'],
  ])('reads %s on each side of the hyphen', (input, segment, detail) => {
    const [first] = validateLLPIN(input).errors;
    expect(first?.segment).toBe(segment);
    expect(first?.message).toContain(detail);
  });

  it('marks which segment is wrong', () => {
    const { segments } = validateLLPIN('AAO-14B3');
    expect(segments.map((s) => s.status)).toEqual(['valid', 'invalid']);
  });

  it('rejects a CIN', () => {
    expect(codes('L17110MH1973PLC019786')).toEqual(['INVALID_LENGTH']);
  });
});
