# Validation rules

Researched on 29 December 2026. Sources are listed at the end and cited as [S1], [S2] and so on.

A passing result means that the identifier is **well formed**. It does not mean that the company or LLP exists. Nothing here contacts MCA.

## How strong the evidence is

MCA's website refused our automated requests (HTTP 403) during the original research, and we found no current public MCA specification of the CIN. The rules therefore rest on:

1. **DCA General Circular 12/2000** (25 October 2000), which created the CIN and lists its codes. We read it as reproduced in a professional forum [S1], not from an official copy.
2. **The LLP Rules, 2009**, as amended to 5 August 2024 on the page we read [S2].
3. **Published CINs**, for codes added after 2000. These come from company directories, which republish MCA data [S3, S4, S5].
4. **Professional guides**, used as support and to find disagreements [S6 to S9].

## CIN

21 characters with no separators [S1].

| Characters | Segment | Rule | Error code |
|---|---|---|---|
| 1 | Listing status | `L` listed, `U` unlisted | `INVALID_LISTING_STATUS` |
| 2-6 | Industry code | Five digits | `INVALID_INDUSTRY_CODE` |
| 7-8 | State code | One of the 47 codes below | `INVALID_STATE_CODE` |
| 9-12 | Incorporation year | Four digits, from 1850 to the current year in India | `INVALID_YEAR_FORMAT`, `YEAR_TOO_EARLY`, `YEAR_IN_FUTURE` |
| 13-15 | Company classification | One of the 13 codes below | `INVALID_COMPANY_TYPE` |
| 16-21 | Registration number | Six digits | `INVALID_REGISTRATION_NUMBER` |

Example: `L17110MH1973PLC019786` is listed, industry 17110, Maharashtra, 1973, public limited, registration number 019786.

- **Industry code.** The circular specifies NIC 1998 at the five-digit level, with `00000` for diversified companies [S1]. Later CINs follow later NIC editions, and the CIN does not record which. We check for five digits and give no industry name.
- **Registration number.** Assigned by the registrar. Published CINs pad shorter numbers with zeros, such as `013115` for Infosys [S5].

### State and registrar codes

These are MCA codes. They differ from ISO, GST and vehicle codes.

**In Circular 12/2000, Annexure II (35)** [S1]

| Code | State or union territory | Code | State or union territory |
|---|---|---|---|
| AN | Andaman and Nicobar Islands | LD | Lakshadweep |
| AP | Andhra Pradesh | MH | Maharashtra |
| AR | Arunachal Pradesh | ML | Meghalaya |
| AS | Assam | MN | Manipur |
| BR | Bihar | MP | Madhya Pradesh |
| CH | Chandigarh | MZ | Mizoram |
| CT | Chhattisgarh | NL | Nagaland |
| DD | Daman and Diu | OR | Odisha (older) |
| DL | Delhi | PB | Punjab |
| DN | Dadra and Nagar Haveli | PY | Puducherry |
| GA | Goa | RJ | Rajasthan |
| GJ | Gujarat | SK | Sikkim |
| HP | Himachal Pradesh | TN | Tamil Nadu |
| HR | Haryana | TR | Tripura |
| JH | Jharkhand | UP | Uttar Pradesh |
| JK | Jammu and Kashmir | UR | Uttarakhand (older) |
| KA | Karnataka | WB | West Bengal |
| KL | Kerala | | |

All 35, and the 12 below, also appear with the same meanings in FalconEbiz's table, which was updated in November 2026 [S6]. It lists no code that is missing here.

**Added later, established from published CINs (12)** [S3, S4, S5, S6]

| Code | Meaning | Example CIN |
|---|---|---|
| LH | Ladakh | U52100LH2020PTC011254 |
| OD | Odisha (newer) | U46596OD2026PTC056691 |
| TG | Telangana (older) | U74900TG2014PTC093984 |
| TS | Telangana (newer) | U46630TS2026PTC228010 |
| UT | Uttarakhand (newer) | U46304UT2026PTC020950 |
| PN | Maharashtra, RoC Pune | U67190PN2021PTC206097 |
| TZ | Tamil Nadu, RoC Coimbatore | L17111TZ1994PLC004797 |
| DC | Delhi, RoC Delhi-II | U96906DC2026PTC477484 |
| ME | Maharashtra, RoC Nagpur | U88900ME2026NPL476174 |
| MR | Maharashtra, RoC Mumbai-II | U20299MR2026PTC477180 |
| UW | Uttar Pradesh, RoC Uttar Pradesh-II, Noida | U94990UW2026NPL261937 |
| WR | West Bengal, RoC Kolkata-II | U47912WR2026PTC298415 |

`tests/fixtures.ts` holds one published CIN for each of the 47 codes.

**History**

- **Telangana.** In June 2014 MCA changed the code of existing Telangana companies from AP to TG [S10]. So a TG CIN can show a year before 2014. Newer companies carry TS.
- **February 2026.** Notification S.O. 4850(E) of 23 October 2025 reorganised the registrars. S.O. 6112(E) moved its start date from 1 January to 16 February 2026 [S11]. DC, ME, MR, UW and WR came into use from then [S6]. Many online guides still omit them.
- **Dadra and Nagar Haveli and Daman and Diu.** DN and DD are both still in use after the 2020 merger. We found no CIN with DH.

**Rejected codes.** UK, LA, CG and DH appear in some guides or in other coding schemes, but we found no published CIN that uses them. The error message names the correct code.

### Company classification codes

| Code | Meaning | Basis |
|---|---|---|
| PLC | Public limited company | Circular |
| PTC | Private limited company | Circular |
| GOI | Company owned by the Union Government | Circular |
| SGC | Company owned by a State Government | Circular |
| FLC | Public limited company of foreign character, incorporated in India | Circular |
| FTC | Private limited company of foreign character, incorporated in India | Circular |
| NPL | Not-for-profit: Section 8, formerly Section 25 | Circular |
| GAP | Guarantee and association company, public | Circular |
| GAT | Guarantee and association company, private | Circular |
| ULL | Public company with unlimited liability | Circular |
| ULT | Private company with unlimited liability | Circular |
| OPC | One Person Company | Published CINs |
| PLN | Public company, Nidhi | Published CINs |

- **FLC is disputed.** Several guides expand it as "Financial Lease Company" [S7, S8, S9]. The circular that created the code describes a public company of foreign character, as the counterpart of FTC. FalconEbiz and CorpIntel read it the same way [S6, S18]. We follow the circular.
- **PLN is missing from every guide's code table that we read.** Real Nidhi companies carry it, for example `U65991BR2019PLN044482` and `U65999UP2019PLN124945` [S12]. Nidhi companies registered in 2020 and 2021 in Uttarakhand, Kerala, Bihar and Madhya Pradesh carry it too [S12]. We found no official definition. Other Nidhi companies carry PLC.
- **UGC** appears in one worked example in the circular but not in its code list. The company in that example, SAIL, now has `L27109DL1973GOI006454`. We reject UGC.

### Warnings

A warning does not make a CIN invalid.

`LISTED_PRIVATE_COMPANY`: `L` together with a private company code (PTC, FTC, GAT, ULT, OPC). The combination is unusual but no published rule forbids it in a CIN, so the CIN stays valid.

`ZERO_REGISTRATION_NUMBER`: registration number `000000`. We found no source that forbids it and none that shows it in use.

### Finding the segment at fault

Letters and digits alternate through the six segments. When a character is missing or extra, the engine uses that pattern to find the segment with the wrong length, reports `INVALID_LENGTH` for it, and still decodes the others. When the pattern is broken as well, it reports the total length only and marks segments after the first bad one `not_evaluated`. This affects the explanation, never whether a CIN is valid.

## LLPIN

Three letters, a hyphen and four digits: `AAA-1234`.

| Question | Finding |
|---|---|
| Length | Seven letters and digits, or eight characters with the hyphen. Guides that say "7 characters" leave out the hyphen. |
| Positions | 1-3 letters, 4 hyphen, 5-8 digits |
| Is the hyphen required? | It is part of the way LLPINs are written. We found no rule on input without it. We accept `AAA1234`, add the hyphen and return a warning. |
| Letters used | Any, including I and O. `AAI-1851` and `AAO-1423` are both published [S13]. |
| Meaning | None. Rule 14(2) of the LLP Rules, 2009 says LLPINs are assigned "in one consecutive series" [S2]. |
| Historical variations | None found |

The rules give the series but not the pattern. The pattern comes from published LLPINs and guides [S7, S13, S14].

One guide says the first two letters are a state code [S15]. That contradicts rule 14(2), and LLPINs in the same series belong to different registrars: AAO-1423 is in Chandigarh and AAO-0921 in Mumbai [S13]. We reject that reading and expose no state, year or type for an LLPIN.

| Error code | When |
|---|---|
| `INVALID_LENGTH` | Not three letters, or not four digits |
| `INVALID_LLPIN_LETTERS` | The part before the hyphen contains something other than letters |
| `INVALID_LLPIN_DIGITS` | The part after the hyphen contains something other than digits |
| `UNEXPECTED_SEPARATOR` | The characters are right but the separators are not, as in `AAA 1234` |

Warnings: `LLPIN_HYPHEN_NORMALIZED`, and `LLPIN_ZERO_SERIAL` for a serial of `0000`, whose use we could not confirm.

## Rules for both

- Surrounding whitespace is removed, including non-breaking spaces and hidden characters such as zero-width and text-direction marks. Inside an identifier they count as separators.
- Lowercase `a-z` is accepted. Look-alike characters from other scripts are rejected.
- Separators inside a CIN are an error. If removing them gives a valid CIN, the result offers it as a `suggestion`.
- More than 100 characters gives `INPUT_TOO_LONG`, and nothing else is checked.
- Blank input gives `EMPTY_INPUT`. Text that resembles neither identifier gives `UNRECOGNIZED_FORMAT`.
- `F` followed by four to six digits gives `UNSUPPORTED_FOREIGN_IDENTIFIER`. Foreign companies have an FCRN and foreign LLPs an FLLPIN. We found no official pattern for an FLLPIN.
- Any 21 letters and digits are treated as an attempted CIN, so each bad segment is explained.
- In a pasted list, spaces separate entries only when every word on the line is a whole identifier.

## Assumptions

These are our decisions, not published MCA rules.

1. The earliest year is 1850, when Act XLIII of 1850 began company registration in India [S16].
2. A state or company type code that is not listed above is invalid. If MCA adds a code, add it to `src/data`.
3. No check compares segments beyond the listing warning above. For example, a One Person Company with a year before 2013 passes, because a converted company may keep its year.

## Open questions

1. **Official code list.** Someone with an MCA login should compare the 47 state codes and 13 company type codes with the master data.
2. **TS and TG.** Published 2023 and 2026 CINs use TS. One developer's notes report TG only. We accept both, and treat TG as the older code.
3. **PLN.** Its official meaning, and when it is used instead of PLC.
4. **FLC, GAT, ULL and ULT.** They are in the circular, but we found no published CIN for any of them.
5. **LLPIN ending in 0000.** Whether MCA ever issues one.
6. **FLLPIN.** Its format.
7. **Existing CINs after February 2026.** Two guides say they did not change [S6, S17]. Another says Haryana companies moved from DL to HR [S15], but HR was already in use in 2023 [S4], and that page has other errors. This does not affect validation.

## Sources

**Read in full or in relevant part**

- [S1] DCA General Circular 12/2000, reproduced in a CS Mysore forum post, 9 February 2012. The page was cut off after the circular. <https://groups.google.com/g/csmysore/c/IJXKiKugJII>
- [S2] LLP Rules, 2009. <https://ibclaw.in/llp-rules-2009/>
- [S4] Companies incorporated on 12 October 2023, pages 1 and 2 (400 CINs). <https://mycorporateinfo.com/date/12-10-2023/page/1>
- [S5] README listing one CIN and its source page for each of 47 codes. We read the README, not the pages it links to. It is another developer's public project for the same kind of tool, and the origin of most fixtures. <https://github.com/anandkr30-glitch/cin-llpin-checker>
- [S6] FalconEbiz guide, updated 22 November 2026. <https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html>
- [S7] OFIN Legal lookup. <https://ofinlegal.com/tools-calculators/cin-llpin-lookup/>
- [S8] IncorpX CIN guide. <https://www.incorpx.io/blog/cin-number-format-meaning-explained>
- [S9] InstaFinancials, 2018. <https://blog.instafinancials.com/2018/07/06/all-about-cin-and-its-structure/>
- [S10] TaxGuru on the AP to TG change, 5 June 2014. <https://taxguru.in/company-law/mca-cin-companies-located-telangana-state.html>
- [S11] TaxGuru on S.O. 6112(E), 30 December 2025. <https://taxguru.in/company-law/mca-defers-registrar-companies-jurisdictions-16th-february-2026.html>
- [S14] IncorpX LLPIN guide. <https://www.incorpx.io/blog/llpin-llp-identification-number>
- [S18] CorpIntel CIN guide and LLPIN comparison. <https://corpintel.io/guides/what-is-cin-corporate-identification-number>, <https://corpintel.io/blog/llpin-cin-fcrn-identifier-differences>
- [S15] ProTax registrar guide. Unreliable: it contradicts itself and the published CINs. <https://protax.co.in/guide/new-roc-jurisdictions-2026-company-llp-mapping>
- [S17] IncorpX on companies moved to a new registrar. <https://www.incorpx.io/roc-annual-filing-for-companies-moved-to-a-new-registrar>

**Seen only as search results, not opened**

- [S3] Directory pages for 2026 CINs, such as <https://www.falconebiz.com/company/TICKETWAY-PRIVATE-LIMITED-U90009ME2026PTC477852> and <https://www.falconebiz.com/company/O11-SOLUTIONS-PRIVATE-LIMITED-U62013UW2026PTC256693>, and for Ladakh, <https://www.zaubacorp.com/company/LADAKH-BITES-PRIVATE-LIMITED/U15490LH2022PTC011306>
- [S12] Nidhi companies: <https://www.tofler.in/bnpl-nidhi-limited/company/U65991BR2019PLN044482> and <https://www.thecompanycheck.com/company/smfins-nidhi-limited/U65999UP2019PLN124945>, <https://www.zaubacorp.com/company/U65990UR2020PLN010656>, <https://instafinancials.com/company/mbn-nidhi-limited/U65990KL2020PLN062944>, <https://tofler.in/ind-nidhi-limited/company/U65990BR2021PLN054572> and <https://www.tofler.in/porwal-nidhi-limited/company/U65990MP2021PLN054460>
- [S13] LLPs: <https://www.zaubacorp.com/ABOBO-CONSULTANCY-LLP-AAO-1423>, <https://www.zaubacorp.com/company/ACO-PERFUMES-COSMETICS-LLP/AAO-0921> and <https://www.zaubacorp.com/company/ABROAD-ADVISORS-OVERSEAS-LLP/AAI-1851>
- [S16] History of company law: <https://blog.ipleaders.in/history-of-the-company-legislations/> and ICSI, <https://www.icsi.edu/ccgrt/research/bare-acts/corporate-laws/>

**Official pages that refused our requests, for a person to check**

- MCA, List of LLPs 2012: <https://www.mca.gov.in/Ministry/pdf/List%20of%20LLPs-2012.pdf>
- MCA notice archive: <https://www.mca.gov.in/MinistryV2/noticearchieve.html>
- MCA, Find LLPIN: <https://www.mca.gov.in/content/mca/global/en/mca/fo-llp-services/find-llpin.html>
- PIB release on the Corporate Identity Number: <https://pib.gov.in/newsite/PrintRelease.aspx?relid=73930>
