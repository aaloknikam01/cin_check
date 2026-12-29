import type { BatchResult } from '../lib';
import { toResultRow } from './resultRow';

const HEADERS = [
  'Identifier',
  'Validation Status',
  'Identifier Type',
  'Listing Status',
  'State',
  'Incorporation Year',
  'Company Type',
  'Errors',
] as const;

function toCells(batch: BatchResult): string[][] {
  return batch.items.map(({ result }) => {
    const row = toResultRow(result);
    return [
      row.identifier,
      row.status,
      row.identifierType,
      row.listingStatus,
      row.state,
      row.year,
      row.companyType,
      row.errors,
    ];
  });
}

/**
 * Pasted text can start with a character that makes a spreadsheet run the cell as a formula.
 * A leading apostrophe makes it plain text.
 */
const neutralizeFormula = (value: string): string =>
  /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;

/** Quotes a field when it contains a quote, comma or line break (RFC 4180). */
export function csvField(value: string): string {
  const safe = neutralizeFormula(value);
  return /[",\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCSV(batch: BatchResult): string {
  return [[...HEADERS], ...toCells(batch)]
    .map((row) => row.map(csvField).join(','))
    .join('\r\n')
    .concat('\r\n');
}

/** Tab-separated, so that it pastes into spreadsheet columns. */
export function toClipboardText(batch: BatchResult): string {
  const clean = (value: string): string => neutralizeFormula(value.replace(/[\t\r\n]+/g, ' '));
  return [[...HEADERS], ...toCells(batch)].map((row) => row.map(clean).join('\t')).join('\n');
}

export function csvFilename(now: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `filesure-cin-check-${date}.csv`;
}

export function downloadCSV(batch: BatchResult): string {
  const filename = csvFilename(new Date());
  // The byte order mark makes Excel read the file as UTF-8.
  const blob = new Blob(['\uFEFF', toCSV(batch)], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return filename;
}

/** Resolves to false when the browser refuses access to the clipboard. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
