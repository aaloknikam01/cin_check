import type { StateInfo } from '../types/validation';

/**
 * Characters 7-8 of a CIN. These are MCA codes, not ISO 3166-2, GST or vehicle codes.
 * Sources and an example CIN for each code are in VALIDATION_RULES.md.
 */
const circular = (code: string, name: string, extra: Partial<StateInfo> = {}): StateInfo => ({
  code,
  name,
  status: 'current',
  evidence: 'circular',
  ...extra,
});

const observed = (code: string, name: string, extra: Partial<StateInfo> = {}): StateInfo => ({
  code,
  name,
  status: 'current',
  evidence: 'observed',
  ...extra,
});

const SINCE_2026 = 'In use since the registrar reorganisation of 16 February 2026.';

const STATES: readonly StateInfo[] = [
  // DCA General Circular 12/2000, Annexure II (35 codes)
  circular('AN', 'Andaman and Nicobar Islands'),
  circular('AP', 'Andhra Pradesh', {
    note: 'Telangana companies carried AP until MCA recoded them to TG in 2014.',
  }),
  circular('AR', 'Arunachal Pradesh'),
  circular('AS', 'Assam'),
  circular('BR', 'Bihar'),
  circular('CH', 'Chandigarh'),
  circular('CT', 'Chhattisgarh'),
  circular('DD', 'Daman and Diu', {
    note: 'Still used after the 2020 merger with Dadra and Nagar Haveli.',
  }),
  circular('DL', 'Delhi'),
  circular('DN', 'Dadra and Nagar Haveli', {
    note: 'Still used after the 2020 merger with Daman and Diu.',
  }),
  circular('GA', 'Goa'),
  circular('GJ', 'Gujarat'),
  circular('HP', 'Himachal Pradesh'),
  circular('HR', 'Haryana'),
  circular('JH', 'Jharkhand'),
  circular('JK', 'Jammu and Kashmir', { note: 'Older Ladakh companies may also carry JK.' }),
  circular('KA', 'Karnataka'),
  circular('KL', 'Kerala'),
  circular('LD', 'Lakshadweep'),
  circular('MH', 'Maharashtra'),
  circular('ML', 'Meghalaya'),
  circular('MN', 'Manipur'),
  circular('MP', 'Madhya Pradesh'),
  circular('MZ', 'Mizoram'),
  circular('NL', 'Nagaland'),
  circular('OR', 'Odisha', { status: 'superseded', note: 'Newer Odisha CINs use OD.' }),
  circular('PB', 'Punjab'),
  circular('PY', 'Puducherry'),
  circular('RJ', 'Rajasthan'),
  circular('SK', 'Sikkim'),
  circular('TN', 'Tamil Nadu'),
  circular('TR', 'Tripura'),
  circular('UP', 'Uttar Pradesh'),
  circular('UR', 'Uttarakhand', { status: 'superseded', note: 'Newer Uttarakhand CINs use UT.' }),
  circular('WB', 'West Bengal'),

  // Later codes, established from published CINs (12 codes)
  observed('LH', 'Ladakh'),
  observed('OD', 'Odisha'),
  observed('TG', 'Telangana', {
    status: 'superseded',
    note: 'Assigned when MCA recoded AP companies in 2014. Newer Telangana CINs use TS.',
  }),
  observed('TS', 'Telangana'),
  observed('UT', 'Uttarakhand'),
  observed('PN', 'Maharashtra', { registrar: 'RoC Pune' }),
  observed('TZ', 'Tamil Nadu', { registrar: 'RoC Coimbatore' }),
  observed('DC', 'Delhi', { registrar: 'RoC Delhi-II', note: SINCE_2026 }),
  observed('ME', 'Maharashtra', { registrar: 'RoC Nagpur', note: SINCE_2026 }),
  observed('MR', 'Maharashtra', { registrar: 'RoC Mumbai-II', note: SINCE_2026 }),
  observed('UW', 'Uttar Pradesh', { registrar: 'RoC Uttar Pradesh-II, Noida', note: SINCE_2026 }),
  observed('WR', 'West Bengal', { registrar: 'RoC Kolkata-II', note: SINCE_2026 }),
];

export const STATE_CODES: ReadonlyMap<string, StateInfo> = new Map(STATES.map((s) => [s.code, s]));

/** Codes from other schemes that people type by mistake. Used only in error messages. */
export const STATE_CODE_HINTS: ReadonlyMap<string, string> = new Map([
  ['CG', 'Chhattisgarh uses CT in a CIN.'],
  ['DH', 'Dadra and Nagar Haveli uses DN, and Daman and Diu uses DD.'],
  ['LA', 'Ladakh uses LH in a CIN.'],
  ['UK', 'Uttarakhand uses UT or UR in a CIN.'],
]);
