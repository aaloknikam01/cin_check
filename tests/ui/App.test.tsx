// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../../src/App';
import { ErrorBoundary } from '../../src/components/ErrorBoundary';

const CIN = 'L17110MH1973PLC019786';

function setScreen(wide: boolean) {
  window.matchMedia = ((media: string) => ({
    matches: wide,
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

function setup() {
  const user = userEvent.setup();
  render(<App />);
  const input = screen.getByLabelText<HTMLTextAreaElement>('Enter CINs or LLPINs');
  const click = (name: string | RegExp) => user.click(screen.getByRole('button', { name }));
  const check = async (text: string) => {
    await user.click(input);
    await user.paste(text);
    await click('Validate');
    await screen.findByRole('heading', { name: 'Results' });
  };
  return { user, input, click, check };
}

const stat = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).parentElement?.querySelector('dd')?.textContent;
const rows = () => screen.getAllByRole('button', { name: /^Details for entry/ });

beforeEach(() => {
  setScreen(true);
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('input', () => {
  it('starts empty and explains where results go', () => {
    setup();
    expect(screen.getByText('Your results will appear here')).toBeVisible();
    expect(screen.getByText('0 lines')).toBeVisible();
  });

  it('counts characters and non-blank lines', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.paste('AAO-1423\n\n  \nAAI-185');
    expect(screen.getByText('2 lines')).toBeVisible();
    expect(screen.getByText('20 characters')).toBeVisible();
  });

  it('explains an empty submission and returns focus to the field', async () => {
    const { input, click } = setup();
    await click('Validate');
    expect(screen.getByRole('alert')).toHaveTextContent('Enter at least one CIN or LLPIN');
    expect(input).toHaveFocus();
    expect(input).toBeInvalid();
    expect(input).toHaveAccessibleDescription(/Enter at least one/);
  });

  it('refuses a list that is too long', async () => {
    const { user, input, click } = setup();
    await user.click(input);
    await user.paste('AAO-1423\n'.repeat(10_001));
    await click('Validate');
    expect(screen.getByRole('alert')).toHaveTextContent('10,001 entries');
    expect(screen.queryByRole('heading', { name: 'Results' })).not.toBeInTheDocument();
  });

  it('validates with Ctrl+Enter', async () => {
    const { user, input } = setup();
    await user.click(input);
    await user.paste(CIN);
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(await screen.findByText('This identifier has a valid format.')).toBeVisible();
  });
});

describe('results', () => {
  it('summarises a mixed list and moves focus to the results', async () => {
    const { check } = setup();
    await check(`${CIN}\n\n  aao1423  \nL17110ZZ1973PLC019786\nhello\n${CIN}`);
    expect(screen.getByRole('heading', { name: 'Results' })).toHaveFocus();
    expect(stat('Total checked')).toBe('5');
    expect(stat('Valid identifiers')).toBe('3');
    expect(stat('Invalid identifiers')).toBe('2');
    expect(stat('Companies')).toBe('3');
    expect(stat('LLPs')).toBe('1');
    expect(screen.getByText('Repeats entry 1')).toBeVisible();
    expect(screen.getByText('AAO-1423', { selector: 'tbody span' })).toBeVisible();
  });

  it('says next to every result that MCA records were not checked', async () => {
    const { check } = setup();
    await check(CIN);
    expect(screen.getByText(/MCA records were not checked/)).toBeVisible();
  });

  it('shows pasted markup as text', async () => {
    const { check } = setup();
    await check('<img src=x onerror=alert(1)>');
    expect(screen.getByText('<IMG SRC=X ONERROR=ALERT(1)>')).toBeVisible();
    expect(document.querySelector('img')).toBeNull();
  });

  it('says so when nothing is valid, and offers a way out of an empty filter', async () => {
    const { check, click } = setup();
    await check('hello\nworld');
    expect(screen.getByText(/None of the 2 identifiers have a valid format/)).toBeVisible();
    await click('Valid (0)');
    expect(screen.getByText('No valid identifiers')).toBeVisible();
    await click('Show all results');
    expect(rows()).toHaveLength(2);
  });

  it('filters rows', async () => {
    const { check, click } = setup();
    await check(`${CIN}\nhello`);
    await click('Invalid (1)');
    expect(rows()).toHaveLength(1);
  });

  it('shows long lists in steps', async () => {
    const { check, click } = setup();
    await check('AAO-1423\n'.repeat(70));
    expect(rows()).toHaveLength(50);
    await click('Show 20 more');
    expect(rows()).toHaveLength(70);
  });

  it('warns when the list has changed since the check', async () => {
    const { user, input, check } = setup();
    await check(CIN);
    await user.type(input, 'x');
    expect(screen.getByText(/You have edited the list/)).toBeVisible();
  });

  it('shows cards instead of the table on narrow screens', async () => {
    setScreen(false);
    const { check, click } = setup();
    await check(CIN);
    expect(screen.queryByRole('table', { name: 'Validation results' })).not.toBeInTheDocument();
    const card = screen.getByRole('list', { name: 'Validation results' });
    expect(within(card).getByText('Maharashtra')).toBeVisible();
    await click('Details for entry 1');
    expect(screen.getByRole('list', { name: 'Breakdown' })).toBeVisible();
  });
});

describe('breakdown', () => {
  it('opens and closes, and shows all six CIN segments', async () => {
    const { check, click } = setup();
    await check(CIN);
    const button = screen.getByRole('button', { name: 'Details for entry 1' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    await click('Details for entry 1');
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const breakdown = screen.getByRole('list', { name: 'Breakdown' });
    expect(within(breakdown).getAllByRole('listitem')).toHaveLength(6);
    await click('Details for entry 1');
    expect(screen.queryByRole('list', { name: 'Breakdown' })).not.toBeInTheDocument();
  });

  it('puts the error on the segment at fault', async () => {
    const { check, click } = setup();
    await check('U72900UK2020PTC011758');
    await click('Details for entry 1');
    const items = within(screen.getByRole('list', { name: 'Breakdown' })).getAllByRole('listitem');
    expect(items[2]).toHaveTextContent('Uttarakhand uses UT or UR in a CIN.');
    expect(items[0]).toHaveTextContent('Unlisted');
  });

  it('claims no meaning for an LLPIN', async () => {
    const { check, click } = setup();
    await check('AAO-1423');
    await click('Details for entry 1');
    expect(screen.getByText(/An LLPIN is a serial number/)).toBeVisible();
    expect(screen.getByText(/not been verified against MCA records/)).toBeVisible();
  });

  it('offers the corrected form when only separators are wrong', async () => {
    const { check, click } = setup();
    await check('L 17110 MH 1973 PLC 019786');
    await click('Details for entry 1');
    expect(screen.getByRole('button', { name: `Copy ${CIN}` })).toBeVisible();
  });
});

describe('actions', () => {
  it('loads sample data that covers valid, invalid and repeated entries', async () => {
    const { click, input } = setup();
    await click('Load sample data');
    expect(input.value).toContain(CIN);
    await click('Validate');
    await screen.findByRole('heading', { name: 'Results' });
    expect(stat('Valid identifiers')).toBe('7');
    expect(stat('Invalid identifiers')).toBe('3');
  });

  it('clears the list and results, and can undo', async () => {
    const { check, click, input } = setup();
    await check(CIN);
    await click('Clear');
    expect(input).toHaveValue('');
    expect(screen.getByText('Your results will appear here')).toBeVisible();
    await click('Undo');
    expect(input).toHaveValue(CIN);
    expect(screen.getByRole('heading', { name: 'Results' })).toBeVisible();
  });

  it('copies one identifier and all results', async () => {
    const { check, click } = setup();
    await check(CIN);
    await click(`Copy ${CIN}`);
    expect(await navigator.clipboard.readText()).toBe(CIN);
    expect(await screen.findByText(`Copied ${CIN}`)).toBeVisible();
    await click('Copy all');
    expect(await navigator.clipboard.readText()).toMatch(/^Identifier\tValidation Status/);
    expect(await screen.findByText(/Copied 1 identifier\./)).toBeVisible();
  });

  it('says so when the browser blocks copying', async () => {
    const { check, click } = setup();
    await check(CIN);
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    await click('Copy all');
    expect(await screen.findByText(/browser blocked copying/)).toBeVisible();
  });

  it('downloads a CSV and confirms it', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:test');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const clicked = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    const { check, click } = setup();
    await check(CIN);
    await click('Download CSV');
    expect(clicked).toHaveBeenCalledOnce();
    expect(await createObjectURL.mock.calls[0]?.[0].text()).toContain(`${CIN},Valid,CIN`);
    expect(await screen.findByText(/Downloaded filesure-cin-check-/)).toBeVisible();
  });
});

describe('accessibility', () => {
  it('passes automated checks with results and details open', async () => {
    const { check, click } = setup();
    await check(`${CIN}\nL17110ZZ1973PLC019786\nAAO1423\nhello`);
    for (const entry of [1, 2, 3, 4]) await click(`Details for entry ${entry}`);
    // jsdom does no layout, so contrast is checked in a browser instead.
    const { violations } = await axe.run(document.body, {
      rules: { 'color-contrast': { enabled: false } },
    });
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
});

describe('unexpected failure', () => {
  it('offers a reload instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Broken = (): never => {
      throw new Error('test');
    };
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.getByRole('button', { name: 'Reload the page' })).toBeVisible();
  });
});

describe('navigation', () => {
  it('opens the mobile menu and closes it with Escape', async () => {
    const { user, click } = setup();
    await click('Open menu');
    const toggle = screen.getByRole('button', { name: 'Close menu' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await user.keyboard('{Escape}');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
  });

  it('links only to sections that exist', () => {
    setup();
    for (const link of document.querySelectorAll('a[href^="#"]')) {
      expect(document.querySelector(link.getAttribute('href') ?? '')).not.toBeNull();
    }
  });
});
