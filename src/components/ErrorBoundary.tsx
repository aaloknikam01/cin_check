import { Component } from 'react';
import type { ReactNode } from 'react';
import { Button } from './Button';

/** Replaces a blank page with a way to recover if the interface fails unexpectedly. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="shell py-24 text-center">
        <div role="alert">
          <h1 className="text-2xl font-semibold text-ink">Something went wrong</h1>
          <p className="mt-2">Reload the page, then paste your list again.</p>
        </div>
        <Button variant="primary" className="mt-6" onClick={() => window.location.reload()}>
          Reload the page
        </Button>
      </main>
    );
  }
}
