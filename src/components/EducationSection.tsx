import { Check, Minus } from 'lucide-react';
import { memo } from 'react';
import { validateCIN } from '../lib';
import { EXAMPLE_CIN, MCA_URL, SEGMENT_PURPOSE } from '../presentation/content';

// Decoded by the engine, so the example always agrees with the checker.
const EXAMPLE = validateCIN(EXAMPLE_CIN);

const COMPARISON = [
  ['Given to', 'Companies', 'Limited liability partnerships'],
  ['Length', '21 characters', '7 characters and a hyphen'],
  ['Example', EXAMPLE_CIN, 'AAO-1423'],
  ['Tells you', 'Listing status, industry, state, year and company type', 'Nothing beyond the number itself'],
] as const;

const CHECKED = [
  'The length and the order of letters and digits',
  'State and company type codes against our reference list',
  'That the incorporation year is possible',
];
const NOT_CHECKED = [
  'Whether the company or LLP exists',
  'Whether it is active, struck off or dissolved',
  'Whether the number belongs to the name you were given',
];

export const EducationSection = memo(function EducationSection() {
  return (
    <>
      <section
        id="how-to-read"
        aria-labelledby="how-to-read-title"
        className="border-t border-line bg-white py-16 lg:py-20"
      >
        <div className="shell">
          <h2
            id="how-to-read-title"
            className="text-3xl font-semibold tracking-[-0.02em] text-ink"
          >
            How to read a CIN
          </h2>
          <p className="mt-3 max-w-[62ch]">
            A Corporate Identification Number packs six facts into 21 characters. This one belongs to
            Reliance Industries Limited.
          </p>

          <ol className="mt-8 grid border-line max-lg:divide-y max-lg:divide-line max-lg:rounded-xl max-lg:border lg:grid-cols-6">
            {EXAMPLE.segments.map((segment) => (
              <li
                key={segment.key}
                className="group max-lg:grid max-lg:grid-cols-[6.5rem_1fr] max-lg:gap-4 max-lg:p-4"
              >
                <p className="font-mono text-xl font-medium text-ink lg:border-y lg:border-r lg:border-line lg:bg-canvas lg:py-6 lg:text-center lg:text-2xl lg:group-first:rounded-l-xl lg:group-first:border-l lg:group-last:rounded-r-xl">
                  {segment.value}
                </p>
                <div className="lg:pt-5 lg:pr-5">
                  <h3 className="font-semibold text-ink">{segment.label}</h3>
                  {segment.meaning && segment.meaning !== segment.value && (
                    <p className="mt-0.5 text-sm font-medium text-accent">{segment.meaning}</p>
                  )}
                  <p className="mt-1.5 text-sm leading-relaxed text-pretty">
                    {SEGMENT_PURPOSE[segment.key]}
                  </p>
                </div>
              </li>
            ))}
          </ol>

          <h3 className="mt-16 text-xl font-semibold tracking-tight text-ink">CIN or LLPIN?</h3>
          <div className="mt-4 overflow-clip rounded-xl border border-line">
            <table className="w-full table-fixed text-left text-sm sm:text-base">
              <thead className="bg-canvas text-ink">
                <tr className="[&>*]:px-3 [&>*]:py-3 sm:[&>*]:px-5">
                  <td className="w-[24%] sm:w-1/5" />
                  <th scope="col" className="font-semibold">
                    CIN
                  </th>
                  <th scope="col" className="font-semibold">
                    LLPIN
                  </th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map(([label, cin, llpin]) => (
                  <tr
                    key={label}
                    className="border-t border-line align-top [&>*]:px-3 [&>*]:py-3 sm:[&>*]:px-5"
                  >
                    <th scope="row" className="font-medium text-muted">
                      {label}
                    </th>
                    {[cin, llpin].map((value) => (
                      <td
                        key={value}
                        className={`text-ink ${label === 'Example' ? 'font-mono break-all' : ''}`}
                      >
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section
        id="about-validation"
        aria-labelledby="about-validation-title"
        className="border-t border-line bg-canvas py-16 lg:py-20"
      >
        <div className="shell grid gap-10 lg:grid-cols-[1fr_1fr_1fr] lg:gap-12">
          <div>
            <h2
              id="about-validation-title"
              className="text-3xl font-semibold tracking-[-0.02em] text-ink"
            >
              About validation
            </h2>
            <p className="mt-3">
              This tool checks the format of a number. It runs in your browser, and what you enter is
              not sent anywhere. To confirm that an entity is registered, look it up on the{' '}
              <a
                href={MCA_URL}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-accent underline underline-offset-4 hover:text-accent-strong"
              >
                MCA website<span className="sr-only"> (opens in a new tab)</span>
              </a>
              .
            </p>
          </div>
          <div>
            <h3 className="font-semibold text-ink">What is checked</h3>
            <ul className="mt-3 space-y-3">
              {CHECKED.map((text) => (
                <li key={text} className="flex gap-3">
                  <Check aria-hidden className="mt-1 size-4 shrink-0 text-valid" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="font-semibold text-ink">What is not checked</h3>
            <ul className="mt-3 space-y-3">
              {NOT_CHECKED.map((text) => (
                <li key={text} className="flex gap-3">
                  <Minus aria-hidden className="mt-1 size-4 shrink-0 text-muted" />
                  {text}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </>
  );
});
