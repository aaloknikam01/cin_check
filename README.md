# CIN & LLPIN Checker

A web page for [FileSure](https://www.filesure.in/) that checks and decodes Indian company numbers (CIN) and LLP numbers (LLPIN).

It checks format only, in the browser. It does not confirm that a company or LLP exists in MCA records, and it sends nothing to a server.

**Live site:** <https://aaloknikam01.github.io/cin_check/>

## Features

- Checks up to 10,000 CINs and LLPINs at once, in any mix
- Names the segment at fault, such as "Registration number needs 6 digits, but "01978" has 5"
- Decodes each CIN: listing status, state and registrar, year and company type
- Marks repeated entries
- Filters valid and invalid results
- Copies one identifier or all results, and downloads a CSV that is safe to open in a spreadsheet
- Works on phones, with a keyboard and with screen readers

## Technology

React 19, TypeScript (strict), Vite 8, Tailwind CSS 4. Vitest, Testing Library and axe-core for tests, Oxlint for linting. There is no backend, database, analytics or environment variable.

## Installation

Needs Node.js 22.12 or later.

```
npm install
```

## Local development

```
npm run dev
```

Open the address that it prints, normally <http://localhost:5173>.

## Testing

```
npm test           # engine, adversarial and interface tests
npm run typecheck  # strict TypeScript
npm run lint       # Oxlint
npm run check      # all of the above, then a production build
```

`tests/adversarial.test.ts` compares the engine with a second, independent statement of the rules on 50,000 generated inputs.

## Build

```
npm run build      # writes dist/
npm run preview    # serves dist/ locally
```

## Deployment

The site is static and is hosted free on GitHub Pages, from the `gh-pages` branch. To publish a new version:

```
npm run check
cd dist
git init -b gh-pages
git add -A
git commit -m "Publish site"
git push --force https://github.com/aaloknikam01/cin_check.git gh-pages
```

The build uses relative paths, so it works at the root of a domain and in a folder. It can also go on Vercel or Netlify, where `vercel.json` and `netlify.toml` add security headers. GitHub Pages cannot send custom headers.

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Output directory | `dist` |
| Node.js | 22 |
| Environment variables | None |

**Vercel from the command line**

```
vercel login
vercel          # preview
vercel --prod   # live
```

**Vercel from GitHub:** push the project, choose Add New > Project at <https://vercel.com/new>, import the repository and select Deploy.

**Netlify:** run `npm run build`, then drag the `dist` folder onto <https://app.netlify.com/drop>. A dropped folder does not read `netlify.toml`, so to get the security headers, connect the GitHub repository instead.

## Using the engine

```ts
import { validateBatch, validateIdentifier } from './lib';

const result = validateIdentifier(' l17110mh1973plc019786 ');

result.type;                // 'CIN'
result.isValid;             // true
result.normalized;          // 'L17110MH1973PLC019786'
result.errors;              // []
result.segments;            // six segments with value, position, status and meaning
result.verification.status; // 'not_checked'

if (result.type === 'CIN') {
  result.decoded?.state?.name;       // 'Maharashtra'
  result.decoded?.incorporationYear; // 1973
}

validateBatch(['AAO-1423', 'aao1423']).items[1]?.duplicateOf; // 0
```

| Function | Purpose |
|---|---|
| `validateIdentifier(input)` | Detects the type and validates |
| `validateCIN(input)`, `validateLLPIN(input)` | Validate as a given type |
| `validateBatch(inputs)` | Validates a mixed list, marks duplicates and counts results |
| `splitIdentifiers(text)` | Splits pasted text into entries |
| `decodeCIN(input)` | Decodes each segment; invalid ones are `null` |
| `getStateName(code)`, `getStateInfo(code)` | Look up a state code |
| `getCompanyType(code)` | Looks up a company classification code |

## Research sources

The rules rest mainly on DCA General Circular 12/2000, the LLP Rules, 2009, and published CINs. [VALIDATION_RULES.md](VALIDATION_RULES.md) lists every source, how strong it is and what could not be confirmed.

## Known limitations

- A made-up but well-formed number passes. Only an MCA lookup could tell.
- MCA's website refused automated requests, so the code lists have not been compared with its own records. A new MCA code is rejected until it is added to `src/data`.
- The industry code is not translated, because a CIN does not say which edition of the classification it uses.
- Foreign company and foreign LLP numbers are recognised but not checked.

## Documentation

- [VALIDATION_RULES.md](VALIDATION_RULES.md): formats, code tables, sources, assumptions and open questions
- [PROJECT_DECISIONS.md](PROJECT_DECISIONS.md): architecture and the reasons behind it
