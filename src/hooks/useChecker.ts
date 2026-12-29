import { useCallback, useRef, useState } from 'react';
import { splitIdentifiers, validateBatch } from '../lib';
import type { BatchResult } from '../lib';

/** Keeps the page responsive. Larger lists are refused with a message, never cut short. */
export const MAX_ENTRIES = 10_000;

export interface Check {
  /** Changes with every run, so that result views can reset. */
  readonly id: number;
  readonly text: string;
  readonly batch: BatchResult;
}

export interface Snapshot {
  readonly text: string;
  readonly check: Check | null;
}

export interface Checker {
  readonly text: string;
  readonly check: Check | null;
  readonly inputError: string | null;
  readonly isValidating: boolean;
  /** The text has been edited since the results were produced. */
  readonly isStale: boolean;
  setText(text: string): void;
  /** Resolves to true when results are ready. */
  validate(): Promise<boolean>;
  /** Replaces the text, discards results and returns what was there before. */
  reset(text: string): Snapshot;
  restore(snapshot: Snapshot): void;
}

export function useChecker(): Checker {
  const [text, setTextState] = useState('');
  const [check, setCheck] = useState<Check | null>(null);
  const [inputError, setInputError] = useState<string | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const run = useRef(0);

  const replace = useCallback((next: Snapshot) => {
    run.current += 1; // Discards a validation that is still in progress.
    setTextState(next.text);
    setCheck(next.check);
    setInputError(null);
    setIsValidating(false);
  }, []);

  const validate = async (): Promise<boolean> => {
    const entries = splitIdentifiers(text);
    if (entries.length === 0) {
      setInputError('Enter at least one CIN or LLPIN to validate.');
      return false;
    }
    if (entries.length > MAX_ENTRIES) {
      setInputError(
        `This list has ${entries.length.toLocaleString('en-IN')} entries. Check up to ${MAX_ENTRIES.toLocaleString('en-IN')} at a time.`,
      );
      return false;
    }

    const id = (run.current += 1);
    setInputError(null);
    setIsValidating(true);
    // Validation is synchronous, so let the browser paint the busy state first.
    await new Promise((resolve) => setTimeout(resolve, 16));
    if (run.current !== id) return false;

    setCheck({ id, text, batch: validateBatch(entries) });
    setIsValidating(false);
    return true;
  };

  return {
    text,
    check,
    inputError,
    isValidating,
    isStale: check !== null && check.text !== text,
    setText: (next) => {
      setTextState(next);
      setInputError(null);
    },
    validate,
    reset: (next) => {
      const previous = { text, check };
      replace({ text: next, check: null });
      return previous;
    },
    restore: replace,
  };
}
