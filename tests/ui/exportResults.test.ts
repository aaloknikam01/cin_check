import { describe, expect, it } from 'vitest';
import { validateBatch } from '../../src/lib';
import { csvField, csvFilename, toClipboardText, toCSV } from '../../src/presentation/exportResults';
import { NOW } from '../fixtures';

const batch = (...inputs: string[]) => validateBatch(inputs, { now: NOW });

describe('CSV', () => {
  it('has the agreed columns and one row per entry', () => {
    const lines = toCSV(batch('l17110mh1973plc019786', 'AAO-1423')).split('\r\n');
    expect(lines).toEqual([
      'Identifier,Validation Status,Identifier Type,Listing Status,State,Incorporation Year,Company Type,Errors',
      'L17110MH1973PLC019786,Valid,CIN,Listed,Maharashtra,1973,Public limited company,',
      'AAO-1423,Valid,LLPIN,Not applicable,Not applicable,Not applicable,Not applicable,',
      '',
    ]);
  });

  it('keeps what could be decoded from an invalid CIN and quotes the error text', () => {
    const row = toCSV(batch('L17110ZZ1973PLC019786')).split('\r\n')[1];
    expect(row).toContain('Invalid,CIN,Listed,,1973,Public limited company,"State code (characters 7-8): ""ZZ""');
  });

  it.each([
    ['plain', 'plain'],
    ['a,b', '"a,b"'],
    ['say "hi"', '"say ""hi"""'],
    ['two\nlines', '"two\nlines"'],
    ['=1+1', "'=1+1"],
    ['=HYPERLINK("x","y")', `"'=HYPERLINK(""x"",""y"")"`],
    ['@SUM(A1)', "'@SUM(A1)"],
  ])('escapes %j', (value, expected) => {
    expect(csvField(value)).toBe(expected);
  });

  it('names the file by local date', () => {
    expect(csvFilename(new Date(2026, 0, 5))).toBe('filesure-cin-check-2026-01-05.csv');
  });
});

describe('clipboard text', () => {
  it('is tab-separated with eight columns in every row', () => {
    const lines = toClipboardText(batch('AAO-1423', 'random text')).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines.every((line) => line.split('\t').length === 8)).toBe(true);
  });
});
