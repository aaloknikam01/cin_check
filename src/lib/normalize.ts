import type { ValidationError } from '../types/validation';
import { MAX_INPUT_LENGTH } from './constants';

// Whitespace, control characters, and the zero-width and text-direction marks that come along
// when text is copied from web pages, PDFs and office documents.
const INVISIBLE =
  '[\\s\\u0000-\\u001F\\u007F-\\u009F\\u00AD\\u061C\\u180E\\u200B-\\u200F\\u202A-\\u202E\\u2060-\\u2069\\uFEFF]';
const LEADING = new RegExp(`^${INVISIBLE}+`);
const TRAILING = new RegExp(`${INVISIBLE}+$`);
const DASHES = '\\u002D\\u2010-\\u2015\\u2212';
const SEPARATOR = new RegExp(`${INVISIBLE}|[${DASHES}/._]`);
const SEPARATORS = new RegExp(SEPARATOR.source, 'g');

/**
 * Trims and upper-cases. Only a-z is upper-cased: toUpperCase() would turn some non-ASCII
 * letters into ASCII ones (dotless i becomes I) and hide an invalid character.
 */
export function normalize(input: string): string {
  return input
    .replace(LEADING, '')
    .replace(TRAILING, '')
    .replace(/[a-z]/g, (c) => c.toUpperCase());
}

export const stripSeparators = (value: string): string => value.replace(SEPARATORS, '');

export const hasSeparators = (value: string): boolean => SEPARATOR.test(value);

/** Characters that are neither A-Z, 0-9 nor a separator, without repeats. */
export function findInvalidCharacters(value: string): string[] {
  return [...new Set(stripSeparators(value).replace(/[A-Z0-9]/g, ''))];
}

export function invalidCharactersError(characters: readonly string[]): ValidationError {
  const list = characters.map((c) => `"${c}"`).join(', ');
  return {
    code: 'INVALID_CHARACTERS',
    message: `Contains ${list}. Only the letters A-Z and digits 0-9 are allowed.`,
  };
}

/** Checks shared by every identifier type. A non-null result means that nothing else should run. */
export function precheck(input: string): ValidationError | null {
  if (input.length > MAX_INPUT_LENGTH) {
    return {
      code: 'INPUT_TOO_LONG',
      message: `Input has ${input.length} characters; the limit is ${MAX_INPUT_LENGTH}.`,
    };
  }
  if (normalize(input) === '') {
    return { code: 'EMPTY_INPUT', message: 'Enter a CIN or LLPIN.' };
  }
  return null;
}
