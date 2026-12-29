import { ScanSearch } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Checker } from './components/Checker';
import { EducationSection } from './components/EducationSection';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Results } from './components/Results';
import { ToastProvider, useNotify } from './components/Toast';
import { useChecker } from './hooks/useChecker';
import { SAMPLE_INPUT } from './presentation/content';

function CheckerPage() {
  const checker = useChecker();
  const notify = useNotify();
  const input = useRef<HTMLTextAreaElement>(null);
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  const { check } = checker;
  const checkId = check?.id;

  // Bring new results into view, and move screen reader and keyboard users to them.
  useEffect(() => {
    if (checkId === undefined) return;
    resultsHeading.current?.focus({ preventScroll: true });
    resultsHeading.current?.scrollIntoView({ block: 'start' });
  }, [checkId]);

  const validate = async () => {
    const hasInput = checker.text.trim() !== '';
    const done = await checker.validate();
    if (!done && !hasInput) input.current?.focus();
  };

  /** Replaces the text and offers a way back if that discarded something. */
  const reset = (text: string, message: string) => {
    const previous = checker.reset(text);
    input.current?.focus();
    if (previous.text !== '' && previous.text !== text) {
      notify({ message, action: { label: 'Undo', run: () => checker.restore(previous) } });
    }
  };

  return (
    <>
      <a
        href="#checker"
        className="sr-only z-50 rounded-lg bg-white px-4 py-3 font-medium text-ink focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to the checker
      </a>
      <Navbar />
      <main>
        <section
          id="checker"
          className="shell grid items-center gap-8 py-8 sm:gap-10 sm:py-14 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:py-20"
        >
          <Hero />
          <Checker
            text={checker.text}
            error={checker.inputError}
            isValidating={checker.isValidating}
            inputRef={input}
            onChange={checker.setText}
            onValidate={() => void validate()}
            onClear={() => reset('', 'List cleared')}
            onLoadSample={() => reset(SAMPLE_INPUT, 'Your list was replaced with sample data')}
          />
        </section>

        <section
          aria-label="Results"
          aria-busy={checker.isValidating}
          className="border-t border-line bg-canvas py-12 lg:py-16"
        >
          <div className="shell">
            {check ? (
              <Results
                key={check.id}
                batch={check.batch}
                isStale={checker.isStale}
                headingRef={resultsHeading}
              />
            ) : (
              <div className="flex flex-col items-center py-6 text-center">
                <ScanSearch aria-hidden className="size-6 text-accent" />
                <p className="mt-3 font-medium text-ink">Your results will appear here</p>
                <p className="mt-1 max-w-[48ch] text-sm text-balance">
                  Enter a number above and select Validate, or load the sample data to see how it
                  works.
                </p>
              </div>
            )}
          </div>
        </section>

        <EducationSection />
      </main>
      <Footer />
    </>
  );
}

export function App() {
  return (
    <ToastProvider>
      <CheckerPage />
    </ToastProvider>
  );
}
