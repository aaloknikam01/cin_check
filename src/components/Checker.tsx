import { ArrowRight, CircleAlert, ListPlus, LoaderCircle, X } from 'lucide-react';
import type { RefObject } from 'react';
import { PLACEHOLDER } from '../presentation/content';
import { Button } from './Button';

interface CheckerProps {
  text: string;
  error: string | null;
  isValidating: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onChange: (text: string) => void;
  onValidate: () => void;
  onClear: () => void;
  onLoadSample: () => void;
}

const plural = (n: number, word: string): string =>
  `${n.toLocaleString('en-IN')} ${word}${n === 1 ? '' : 's'}`;

const countLines = (text: string): number =>
  text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== '').length;

export function Checker({
  text,
  error,
  isValidating,
  inputRef,
  onChange,
  onValidate,
  onClear,
  onLoadSample,
}: CheckerProps) {
  return (
    <form
      noValidate
      aria-label="Check identifiers"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isValidating) onValidate();
      }}
      className="rounded-2xl border border-line bg-white shadow-[0_1px_2px_rgb(25_40_57/0.05),0_12px_32px_-12px_rgb(25_40_57/0.14)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 px-5 pt-3">
        <label htmlFor="identifiers" className="font-semibold text-ink">
          Enter CINs or LLPINs
        </label>
        <Button variant="quiet" className="-mr-2 px-2! sm:-mr-3 sm:px-3!" onClick={onLoadSample}>
          <ListPlus aria-hidden className="max-sm:hidden" />
          Load sample data
        </Button>
      </div>
      <p id="identifiers-help" className="px-5 text-sm text-muted">
        One per line, in any mix. They are checked in your browser and never sent anywhere.
      </p>

      <div className="px-5 pt-3">
        <textarea
          ref={inputRef}
          id="identifiers"
          value={text}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          rows={7}
          placeholder={PLACEHOLDER}
          spellCheck={false}
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          aria-invalid={error !== null}
          aria-describedby={`identifiers-help identifiers-count${error ? ' identifiers-error' : ''}`}
          className={`block max-h-[60vh] min-h-36 max-sm:h-40 w-full resize-y rounded-lg border bg-canvas px-4 py-3 font-mono text-base leading-7 text-ink placeholder:text-muted focus:bg-white focus:outline-2 focus:outline-offset-0 ${
            error
              ? 'border-invalid focus:outline-invalid'
              : 'border-line-strong focus:outline-accent'
          }`}
        />
        <div role="alert">
          {error && (
            <p
              id="identifiers-error"
              className="mt-2 flex items-start gap-2 text-sm font-medium text-invalid"
            >
              <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
              {error}
            </p>
          )}
        </div>
        <p id="identifiers-count" className="mt-2 flex gap-4 text-sm text-muted tabular-nums">
          <span>{plural(countLines(text), 'line')}</span>
          <span>{plural(text.length, 'character')}</span>
        </p>
      </div>

      <div className="mt-4 flex gap-2 border-t border-line px-5 py-4">
        <Button
          type="submit"
          variant="primary"
          aria-disabled={isValidating}
          className="flex-1 sm:flex-none sm:px-6"
        >
          {isValidating ? (
            <>
              <LoaderCircle aria-hidden className="animate-spin" />
              Validating…
            </>
          ) : (
            <>
              Validate
              <ArrowRight aria-hidden />
            </>
          )}
        </Button>
        <Button onClick={onClear}>
          <X aria-hidden />
          Clear
        </Button>
        <p className="ml-auto hidden items-center text-sm text-muted sm:flex">
          Ctrl or ⌘ + Enter to validate
        </p>
      </div>
    </form>
  );
}
