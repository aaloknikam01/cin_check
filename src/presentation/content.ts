import type { SegmentKey } from '../lib';

/** What each segment stands for, whatever its value. */
export const SEGMENT_PURPOSE: Readonly<Record<SegmentKey, string>> = {
  listingStatus: 'Whether the company is listed on a stock exchange: L for listed, U for unlisted.',
  industryCode: 'Five digits for the main business activity, from the National Industrial Classification.',
  stateCode: 'The state of registration. Some states have more than one code, one for each registrar.',
  incorporationYear: 'The year the company was incorporated.',
  companyType: 'The kind of company, such as public (PLC), private (PTC) or government owned (GOI).',
  registrationNumber: 'The six-digit number assigned by the Registrar of Companies.',
  seriesLetters: 'Three letters that mark a position in the national series.',
  serialDigits: 'Four digits that count within those letters.',
};

export const EXAMPLE_CIN = 'L17110MH1973PLC019786';

/** Real identifiers, plus a lowercase one, a repeat and three with mistakes. */
export const SAMPLE_INPUT = [
  EXAMPLE_CIN,
  'l85110ka1981plc013115',
  'L27109DL1973GOI006454',
  'U67190PN2021PTC206097',
  'AAO-1423',
  'AAI1851',
  'U72900UK2020PTC011758',
  'L17110MH1973PLC01978',
  'AAO-14B3',
  EXAMPLE_CIN,
].join('\n');

export const PLACEHOLDER = `${EXAMPLE_CIN}\nU67190PN2021PTC206097\nAAO-1423`;

export const MCA_URL = 'https://www.mca.gov.in/';
export const FILESURE_URL = 'https://www.filesure.in/';
