import { Component } from 'react';
import type { ErrorInfo, ReactNode } from 'react';
import { AlertIcon } from './icons.tsx';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * The only class component: React has no hook for catching render errors.
 * The user sees a generic message; technical details go only to the console.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[ErrorBoundary] Render error caught:', error, info.componentStack);
  }

  handleReset = (): void => {
    this.setState({ hasError: false });
  };

  render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="fallback" role="alert">
          <p className="fallback__title">
            <AlertIcon />
            Something went wrong
          </p>
          <p className="fallback__text">
            This part of the dashboard stopped working. Your saved locations are safe.
          </p>
          <button className="button button--primary" type="button" onClick={this.handleReset}>
            Try again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
