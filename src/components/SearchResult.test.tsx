import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { SearchState } from '../state/searchState.ts';
import { LONDON, VALENCIA, VALENCIA_VENEZUELA, WEATHER } from '../test/fixtures.ts';
import type { SearchParams } from '../types/weather.ts';
import { SearchResult } from './SearchResult.tsx';

const params: SearchParams = { query: 'Valencia', units: 'metric' };

function renderResult(state: SearchState, isSaved = false) {
  const handlers = { onSave: vi.fn(), onSelect: vi.fn(), onRetry: vi.fn() };
  render(<SearchResult state={state} isSaved={isSaved} {...handlers} />);
  return { ...handlers, user: userEvent.setup() };
}

describe('SearchResult', () => {
  it('invites to search before the first search', () => {
    renderResult({ status: 'initial' });
    expect(screen.getByRole('heading', { name: 'Explore the weather' })).toBeInTheDocument();
  });

  it('shows what is being loaded', () => {
    renderResult({ status: 'searching', params });
    expect(screen.getByRole('status')).toHaveTextContent('Searching for locations...');
  });

  it('shows weather loading after a location is chosen', () => {
    renderResult({ status: 'fetching', params, location: VALENCIA });
    expect(screen.getByRole('status')).toHaveTextContent('Fetching weather...');
  });

  it('lets the user pick one of several matches', async () => {
    const { user, onSelect } = renderResult({
      status: 'select',
      params,
      matches: [VALENCIA, VALENCIA_VENEZUELA],
    });
    expect(screen.getByRole('list', { name: 'Select a location' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Valencia, Carabobo, Venezuela' }));
    expect(onSelect).toHaveBeenCalledWith(VALENCIA_VENEZUELA);
  });

  it('shows the weather card in the units of the search', async () => {
    const { user, onSave } = renderResult({
      status: 'success',
      params: { query: 'Valencia', units: 'imperial' },
      location: VALENCIA,
      weather: WEATHER,
    });
    expect(screen.getByRole('heading', { name: 'Valencia, Spain' })).toBeInTheDocument();
    expect(screen.getByText('65°F')).toBeInTheDocument();
    expect(screen.getByText('Partly cloudy')).toBeInTheDocument();
    expect(screen.getByText('Updated at 14:07')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Save location' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('disables saving when the result is already saved', () => {
    renderResult({ status: 'success', params, location: LONDON, weather: WEATHER }, true);
    expect(screen.getByRole('button', { name: 'Location saved' })).toBeDisabled();
  });

  it('shows "City not found" without a retry button', () => {
    renderResult({ status: 'error', stage: 'geocoding', params, kind: 'not-found' });
    expect(screen.getByRole('alert')).toHaveTextContent('City not found');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('offers a retry after a network error', async () => {
    const { user, onRetry } = renderResult({
      status: 'error',
      stage: 'weather',
      params,
      location: VALENCIA,
      kind: 'network',
    });
    expect(screen.getByRole('alert')).toHaveTextContent('Unable to load weather');
    expect(screen.getByRole('alert')).toHaveTextContent('Check your internet connection');
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
