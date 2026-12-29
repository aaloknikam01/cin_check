import type { CompanyTypeInfo } from '../types/validation';

/** Characters 13-15 of a CIN. Sources are in VALIDATION_RULES.md. */
const COMPANY_TYPES: readonly CompanyTypeInfo[] = [
  // DCA General Circular 12/2000, Annexure III (11 codes)
  {
    code: 'PLC',
    name: 'Public limited company',
    description: 'Indian non-government company, public limited.',
    companyClass: 'public',
    evidence: 'circular',
  },
  {
    code: 'PTC',
    name: 'Private limited company',
    description: 'Indian non-government company, private limited.',
    companyClass: 'private',
    evidence: 'circular',
  },
  {
    code: 'GOI',
    name: 'Central government company',
    description: 'Company owned by the Union Government.',
    companyClass: null,
    evidence: 'circular',
  },
  {
    code: 'SGC',
    name: 'State government company',
    description: 'Company owned by a State Government.',
    companyClass: null,
    evidence: 'circular',
  },
  {
    code: 'FLC',
    name: 'Public limited company of foreign character',
    description:
      'Public limited company incorporated in India and classed as foreign. Several guides expand FLC as "Financial Lease Company"; the 2000 circular does not.',
    companyClass: 'public',
    evidence: 'circular',
  },
  {
    code: 'FTC',
    name: 'Private limited company of foreign character',
    description:
      'Private limited company incorporated in India and classed as foreign, commonly a subsidiary of a foreign company.',
    companyClass: 'private',
    evidence: 'circular',
  },
  {
    code: 'NPL',
    name: 'Not-for-profit company',
    description: 'Section 8 company (Section 25 under the Companies Act, 1956).',
    companyClass: null,
    evidence: 'circular',
  },
  {
    code: 'GAP',
    name: 'Guarantee and association company (public)',
    description: 'Public company in the guarantee and association category.',
    companyClass: 'public',
    evidence: 'circular',
  },
  {
    code: 'GAT',
    name: 'Guarantee and association company (private)',
    description: 'Private company in the guarantee and association category.',
    companyClass: 'private',
    evidence: 'circular',
  },
  {
    code: 'ULL',
    name: 'Unlimited public company',
    description: 'Public company with unlimited liability.',
    companyClass: 'public',
    evidence: 'circular',
  },
  {
    code: 'ULT',
    name: 'Unlimited private company',
    description: 'Private company with unlimited liability.',
    companyClass: 'private',
    evidence: 'circular',
  },

  // Later codes, established from published CINs (2 codes)
  {
    code: 'OPC',
    name: 'One Person Company',
    description: 'Private company with one member, introduced by the Companies Act, 2013.',
    companyClass: 'private',
    evidence: 'observed',
  },
  {
    code: 'PLN',
    name: 'Nidhi company (public)',
    description:
      'Seen on the CINs of Nidhi companies. No official definition was found; other Nidhi companies carry PLC.',
    companyClass: 'public',
    evidence: 'observed',
  },
];

export const COMPANY_TYPE_CODES: ReadonlyMap<string, CompanyTypeInfo> = new Map(
  COMPANY_TYPES.map((t) => [t.code, t]),
);
