import { describe, expect, it } from 'vitest';
import { COMPANY_TYPE_CODES } from '../src/data/companyTypes';
import { STATE_CODES } from '../src/data/states';
import { splitIdentifiers, validateBatch, validateIdentifier } from '../src/lib';
import { NOW, REAL_CIN_BY_STATE, REAL_CIN_BY_TYPE } from './fixtures';

/**
 * The CIN and LLPIN rules written a second time, on purpose, as plainly as possible. The engine
 * must never call something valid that this does not.
 */
const STATES = [...STATE_CODES.keys()].join('|');
const TYPES = [...COMPANY_TYPE_CODES.keys()].join('|');
const CIN_ORACLE = new RegExp(`^[LU]\\d{5}(?:${STATES})(\\d{4})(?:${TYPES})\\d{6}$`);
const isTrulyValid = (value: string): boolean => {
  const year = Number(CIN_ORACLE.exec(value)?.[1] ?? 0);
  return (year >= 1850 && year <= 2026) || /^[A-Z]{3}-\d{4}$/.test(value);
};

/** Repeatable pseudo-random numbers, so that a failure can be reproduced. */
function randomSource(seed: number) {
  let state = seed;
  return (limit: number): number => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 2 ** 32) * limit);
  };
}

const REAL = [
  ...Object.values(REAL_CIN_BY_STATE),
  ...Object.values(REAL_CIN_BY_TYPE),
  'AAO-1423',
  'AAI-1851',
];
const ALPHABET = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-. @\u0131\u200B\u{1F600}'];
const check = (input: string) => validateIdentifier(input, { now: NOW });

function expectConsistent(input: string) {
  const result = check(input);
  const context = JSON.stringify({ input, errors: result.errors });
  expect(result.isValid, context).toBe(result.errors.length === 0);
  if (result.isValid) expect(isTrulyValid(result.normalized), context).toBe(true);
  else if (isTrulyValid(input)) expect.unreachable(`rejected a valid value: ${context}`);
  // Segments rebuild the text, so the breakdown never shows something else.
  if (result.type === 'CIN' && result.segments.length > 0 && [...result.normalized].length <= 21) {
    expect(result.segments.map((s) => s.value).join(''), context).toBe(result.normalized);
  }
  // Every segment marked wrong has an error that explains it.
  for (const segment of result.segments.filter((s) => s.status === 'invalid')) {
    expect(result.errors.some((e) => e.segment === segment.key), context).toBe(true);
  }
}

describe('generated input', () => {
  it('judges 30,000 damaged copies of real identifiers correctly', () => {
    const random = randomSource(20261229);
    for (let i = 0; i < 30_000; i += 1) {
      const characters = [...(REAL[random(REAL.length)] ?? '')];
      for (let edits = 1 + random(3); edits > 0; edits -= 1) {
        const at = random(characters.length + 1);
        const replacement = ALPHABET[random(ALPHABET.length)] ?? '';
        const kind = random(3);
        characters.splice(at, kind === 0 ? 0 : 1, ...(kind === 1 ? [] : [replacement]));
      }
      expectConsistent(characters.join(''));
    }
  });

  it('judges 20,000 random strings correctly', () => {
    const random = randomSource(7);
    for (let i = 0; i < 20_000; i += 1) {
      const length = random(4) === 0 ? random(40) : 21;
      const text = Array.from({ length }, () => ALPHABET[random(36)] ?? '').join('');
      expectConsistent(text);
    }
  });

  it('rejects all 629 two-letter codes that are not in the state list', () => {
    const letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
    const accepted = letters
      .flatMap((a) => letters.map((b) => a + b))
      .filter((code) => check(`U17110${code}2020PTC019786`).isValid);
    expect(accepted.sort()).toEqual([...STATE_CODES.keys()].sort());
  });
});

describe('damage to one character', () => {
  it('blames exactly the segment that was damaged', () => {
    const cin = 'L17110MH1973PLC019786';
    const bounds = {
      listingStatus: 0,
      industryCode: 1,
      stateCode: 6,
      incorporationYear: 8,
      companyType: 12,
      registrationNumber: 15,
    };
    for (let at = 0; at < cin.length; at += 1) {
      const expected = Object.entries(bounds).findLast(([, start]) => start <= at)?.[0];
      const { isValid, errors } = check(`${cin.slice(0, at)}#${cin.slice(at + 1)}`);
      expect(isValid).toBe(false);
      expect(errors.flatMap((e) => e.segment ?? [])).toEqual([expected]);
    }
  });
});

describe('bulk input', () => {
  it.each([50, 100, 500])('checks a mixed list of %i entries and keeps every one', (size) => {
    const inputs = Array.from({ length: size }, (_, i) =>
      i % 5 === 4 ? `L17110ZZ1973PLC${String(i).padStart(6, '0')}` : (REAL[i % REAL.length] ?? ''),
    );
    const { items, summary } = validateBatch(splitIdentifiers(inputs.join('\n')), { now: NOW });
    expect(items.map((i) => i.result.input)).toEqual(inputs);
    expect(summary).toMatchObject({ total: size, invalid: size / 5, valid: size - size / 5 });
    expect(summary.cin + summary.llpin + summary.unknown).toBe(size);
  });
});
