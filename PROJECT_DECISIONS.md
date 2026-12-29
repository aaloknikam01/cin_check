# Project decisions

## Starting point

The folder was empty, so the project was set up from scratch with React, TypeScript, Vite, Tailwind CSS 4 and Vitest. The tool is frontend only, because nothing it does needs a server.

## Architecture

```
src/types/validation.ts     Result types and error codes
src/data/states.ts          State and registrar codes
src/data/companyTypes.ts    Company classification codes
src/lib/constants.ts        Lengths, limits and CIN segment positions
src/lib/normalize.ts        Trimming, upper-casing, separators, length limit
src/lib/cin.ts              validateCIN, decodeCIN, getStateName, getCompanyType
src/lib/llpin.ts            validateLLPIN
src/lib/validator.ts        Type detection, validateIdentifier, validateBatch
src/lib/index.ts            Public API
src/presentation/           Page text, display rows, CSV and clipboard output
src/hooks/                  Checker state and screen width
src/components/             Interface
src/App.tsx                 Page
tests/                      Engine and adversarial tests, and published CINs
tests/ui/                   Interface and export tests
public/                     Icon and robots.txt
vercel.json, netlify.toml   Build settings and security headers
```

The engine has no dependency on React, the DOM or the network, so it can also run on a server. UI code should import from `src/lib` only.

## Decisions

**Validity and MCA verification are separate fields.** `isValid` covers structure only. Every result also has `verification.status`, whose only possible value is `not_checked`. A real MCA lookup would add new values there. It must not change what `isValid` means.

**Problems are returned, not thrown.** Each has a stable `code` for logic and a `message` for people. Every fault in a CIN is reported at once.

**Errors and warnings differ.** An error breaks a rule we can support with a source or a stated assumption. A warning marks something unusual or a change we made.

**Segments are decoded independently.** One bad segment gives `null` for that attribute and leaves the others intact. When a character is missing or extra, the alternating letters and digits show which segment has the wrong length. If they do not, later segments are `not_evaluated` instead of producing misleading errors.

**Unknown codes are errors.** Accepting any two letters as a state would hide typing mistakes. The cost is that a new MCA code is rejected until it is added to `src/data`. The 2026 registrar codes show that this happens.

**Each code records its evidence.** `circular` means that it is in the 2000 circular. `observed` means that we know it only from published CINs.

**Registrar codes show the state and the registrar.** `getStateName('PN')` returns "Maharashtra". `getStateInfo('PN')` adds "RoC Pune".

**A missing LLPIN hyphen is accepted, but separators in a CIN are not.** The hyphen carries no information, so adding it is safe and is reported. The circular says that a CIN has no separators, so they are an error with a suggested fix.

**Characters are never guessed.** The engine does not turn O into 0 or I into 1. That could produce the identifier of a different company.

**The industry code gets no name.** The CIN does not say which NIC edition applies, and the same number can mean different things in different editions.

**Only a-z is upper-cased.** JavaScript's `toUpperCase()` turns some foreign letters into plain ones, which would let an invalid character through.

**The current year follows Indian time.** Around New Year, a server on UTC would otherwise reject new companies for five and a half hours. Tests pass a fixed `now`.

**Duplicates are compared after normalization.** `aao1423` repeats `AAO-1423`. Each repeat points to the first occurrence and keeps its own result.

## Interface decisions (Phase 2)

**No validation rules in components.** Components show what the engine returns. `presentation/resultRow.ts` turns a result into text once, and the table, cards, clipboard and CSV all use it.

**Look.** The Geist typeface and the navy text colour match filesure.in. The accent is blue, as the brief asks, although filesure.in uses purple. Three `--color-accent` values in `src/index.css` control it.

**Table or cards.** Below 1120 pixels a full CIN no longer fits on one line of the table, so results become cards. Nothing scrolls sideways.

**The loading state is real.** Validation is local and fast, so there is no artificial delay. On most lists the busy state is visible only for a moment.

**10,000 entries at a time.** Longer lists are refused with a message and never cut short. Results show 50 at a time.

**Repeated entries are kept and counted.** Each one is marked with the entry that it repeats. The CSV has the agreed eight columns, so it does not mark repeats.

**Clear and Load sample data can be undone,** because both can discard a pasted list.

**CSV output.** Fields are quoted as RFC 4180 describes, and the file starts with a byte order mark so that Excel reads it correctly. Text that starts with `=`, `+`, `-` or `@` gets a leading apostrophe, so that a spreadsheet does not run it as a formula.

**Added packages.** Lucide icons and self-hosted Geist fonts. Testing Library, jsdom and axe-core are used only in tests.

## Final review (Phase 3)

The review treated the earlier work as unproven. It found and changed the following.

| Found | Change |
|---|---|
| A CIN with a missing character said only "this has 20", without saying where | The error names the segment and its length, and the other segments are still decoded |
| `AA-14233` was read across the hyphen and blamed the letters "AA1" | Each side of the hyphen is judged on its own |
| Registration number `000000` was rejected, although no source forbids it | It is accepted with a warning |
| Hidden text-direction marks from copied text made a correct CIN invalid, with an error that showed nothing | They are removed at the ends and reported as separators inside |
| An emoji was cut in half and counted twice | Lengths are counted in whole characters |
| A random 21-character string got only a general message | Each segment is explained |
| Two identifiers separated by a space became one bad entry | They are split when every word is a whole identifier |
| Typing redrew every result row | The results are memoized |
| Results said "valid" without saying that MCA was not checked, unless details were open | A note is always visible, and the summary says "valid format" |
| On a phone, Validate was below the first screen | The heading and text box are smaller there |
| No icon, no recovery from a crash, no lint, no security headers | All added |

**Generated tests use a second copy of the rules.** `tests/adversarial.test.ts` states the rules again as one regular expression and compares the two on 50,000 damaged and random inputs. The random numbers are seeded, so a failure repeats.

**The security policy allows only the site's own files.** It applies on Vercel and Netlify, because GitHub Pages cannot send custom headers. Scripts, styles, fonts and requests from anywhere else are blocked, and the page cannot be put in a frame. Embedding it in another page would need `frame-ancestors` to be changed.

**Oxlint, not ESLint.** The TypeScript plugin for ESLint does not yet support TypeScript 7.

## Limitations

- No MCA lookup. A made-up but well-formed CIN passes.
- A CIN can be well formed and out of date. It changes when a company lists, converts or moves state.
- FCRN and FLLPIN numbers are recognised but not validated.
- Type detection is a guess for badly damaged input, which may be reported as `UNKNOWN`.
- The codes have not been compared with MCA's own records. See the open questions in `VALIDATION_RULES.md`.
