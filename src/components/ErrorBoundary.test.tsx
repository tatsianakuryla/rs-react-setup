import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from './ErrorBoundary';
import { ErrorTrigger, TEST_ERROR_MESSAGE } from './ErrorTrigger';

function renderWithTrigger() {
  render(
    <ErrorBoundary>
      <p>Dashboard content</p>
      <ErrorTrigger />
    </ErrorBoundary>,
  );
  return userEvent.setup();
}

describe('ErrorBoundary', () => {
  it('renders its children while nothing throws', () => {
    renderWithTrigger();
    expect(screen.getByText('Dashboard content')).toBeInTheDocument();
  });

  it('shows a fallback without technical details and logs the error', async () => {
    // React also reports caught errors via console.error; keep the test output clean.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => null);
    const user = renderWithTrigger();

    await user.click(screen.getByRole('button', { name: 'Test error boundary' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');
    expect(screen.queryByText(new RegExp(TEST_ERROR_MESSAGE, 'u'))).not.toBeInTheDocument();
    expect(screen.queryByText('Dashboard content')).not.toBeInTheDocument();

    const logged = consoleError.mock.calls.find(
      ([label]) => label === '[ErrorBoundary] Render error caught:',
    );
    expect(logged?.[1]).toBeInstanceOf(Error);
    expect(logged?.[1]).toHaveProperty('message', TEST_ERROR_MESSAGE);
  });

  it('renders the children again after "Try again"', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => null);
    const user = renderWithTrigger();

    await user.click(screen.getByRole('button', { name: 'Test error boundary' }));
    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(screen.getByText('Dashboard content')).toBeInTheDocument();
  });
});
