import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App, STORAGE_KEY } from './App.tsx';
import { LONDON, VALENCIA, VALENCIA_VENEZUELA, savedLocation } from './test/fixtures.ts';
import {
  deferred,
  forecastBody,
  geocodingBody,
  isGeocoding,
  jsonResponse,
  mockFetch,
  requestUrl,
} from './test/fetchMock.ts';
import type { GeoLocation } from './types/weather.ts';

// Integration tests: real components, hooks and API layer; only the network (fetch) is replaced.

const MATCHES: Record<string, GeoLocation[]> = {
  valencia: [VALENCIA, VALENCIA_VENEZUELA],
  london: [LONDON],
  atlantis: [],
};

/** Geocoding by query; forecast: 18.3 °C, or the same temperature in °F for imperial. */
function openMeteo(url: URL) {
  if (isGeocoding(url)) {
    const query = url.searchParams.get('name')?.toLowerCase() ?? '';
    return jsonResponse(geocodingBody(MATCHES[query] ?? []));
  }
  const imperial = url.searchParams.get('temperature_unit') === 'fahrenheit';
  return jsonResponse(forecastBody(imperial ? 64.94 : 18.3, 2));
}

function renderApp() {
  let next = 0;
  const createId = () => {
    next += 1;
    return `id-${next}`;
  };
  const view = render(<App createId={createId} />);
  return { ...view, user: userEvent.setup() };
}

async function searchFor(user: ReturnType<typeof userEvent.setup>, city: string) {
  const input = screen.getByRole('textbox', { name: 'City' });
  await user.clear(input);
  await user.type(input, city);
  await user.click(screen.getByRole('button', { name: 'Search' }));
}

function savedList() {
  return within(screen.getByRole('list', { name: 'Saved locations' }));
}

describe('App', () => {
  it('shows the search area, an invitation and an empty saved list', () => {
    renderApp();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Find your forecast.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('form', { name: 'City search' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Explore the weather' })).toBeInTheDocument();
    expect(screen.getByText('No saved locations yet')).toBeInTheDocument();
  });

  it('shows each loading step and then the weather for a single match', async () => {
    const geocoding = deferred<Response>();
    const forecast = deferred<Response>();
    mockFetch((url) => (isGeocoding(url) ? geocoding.promise : forecast.promise));
    const { user } = renderApp();

    await searchFor(user, 'London');
    expect(screen.getByRole('status')).toHaveTextContent('Searching for locations...');
    expect(screen.getByRole('button', { name: 'Searching...' })).toBeDisabled();

    geocoding.resolve(jsonResponse(geocodingBody([LONDON])));
    expect(await screen.findByText('Fetching weather...')).toBeInTheDocument();

    forecast.resolve(jsonResponse(forecastBody(8.2, 61)));
    expect(
      await screen.findByRole('heading', { name: 'London, England, United Kingdom' }),
    ).toBeInTheDocument();
    expect(screen.getByText('8°C')).toBeInTheDocument();
    expect(screen.getByText('Light rain')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('shows "Updated at HH:MM" for the time the weather was fetched', async () => {
    // Only Date is faked, so promises and user-event keep working; TZ=UTC comes from vite.config.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 2, 10, 14, 7));
    mockFetch(openMeteo);
    const { user } = renderApp();

    await searchFor(user, 'London');

    expect(await screen.findByText('Updated at 14:07')).toBeInTheDocument();
  });

  it('lets the user choose between several matches', async () => {
    const fetchMock = mockFetch(openMeteo);
    const { user } = renderApp();

    await searchFor(user, 'Valencia');
    await user.click(await screen.findByRole('button', { name: 'Valencia, Carabobo, Venezuela' }));

    expect(
      await screen.findByRole('heading', { name: 'Valencia, Carabobo, Venezuela' }),
    ).toBeInTheDocument();
    const forecastUrl = requestUrl(fetchMock, 1);
    expect(forecastUrl.searchParams.get('latitude')).toBe(String(VALENCIA_VENEZUELA.latitude));
  });

  it('says "City not found" and keeps the console clean', async () => {
    const consoleError = vi.spyOn(console, 'error');
    mockFetch(openMeteo);
    const { user } = renderApp();

    await searchFor(user, 'Atlantis');

    expect(await screen.findByRole('alert')).toHaveTextContent('City not found');
    expect(consoleError).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Search' })).toBeEnabled();
  });

  it('explains a server error of the location search', async () => {
    mockFetch(() => jsonResponse({}, 502));
    const { user } = renderApp();

    await searchFor(user, 'London');

    expect(await screen.findByRole('alert')).toHaveTextContent('Location search is unavailable');
  });

  it('retries only the weather request after a network error', async () => {
    let forecastCalls = 0;
    const fetchMock = mockFetch((url) => {
      if (!isGeocoding(url)) {
        forecastCalls += 1;
        if (forecastCalls === 1) {
          return Promise.reject(new TypeError('Failed to fetch'));
        }
      }
      return openMeteo(url);
    });
    const { user } = renderApp();

    await searchFor(user, 'London');
    expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load weather');

    await user.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('18°C')).toBeInTheDocument();
    const geocodingCalls = fetchMock.mock.calls.filter((_, index) =>
      isGeocoding(requestUrl(fetchMock, index)),
    );
    expect(geocodingCalls).toHaveLength(1);
  });

  it('fetches in the selected units; switching units later does not refetch', async () => {
    const fetchMock = mockFetch(openMeteo);
    const { user } = renderApp();

    await user.click(screen.getByRole('radio', { name: 'Fahrenheit' }));
    await searchFor(user, 'London');

    expect(await screen.findByText('65°F')).toBeInTheDocument();
    expect(requestUrl(fetchMock, 1).searchParams.get('temperature_unit')).toBe('fahrenheit');

    await user.click(screen.getByRole('radio', { name: 'Celsius' }));
    expect(screen.getByText('65°F')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('saves the result once, in its units, and restores it after a reload', async () => {
    mockFetch(openMeteo);
    const { user, unmount } = renderApp();

    await user.click(screen.getByRole('radio', { name: 'Fahrenheit' }));
    await searchFor(user, 'London');
    await user.click(await screen.findByRole('button', { name: 'Save location' }));

    expect(screen.getByRole('button', { name: 'Location saved' })).toBeDisabled();
    expect(screen.getByText('1 location')).toBeInTheDocument();
    expect(savedList().getByText('65°F')).toBeInTheDocument();

    const stored: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null');
    expect(stored).toEqual([
      expect.objectContaining({
        id: 'id-1',
        name: 'London, England, United Kingdom',
        units: 'imperial',
        status: 'success',
        weather: expect.objectContaining({ code: 2 }),
      }),
    ]);
    // Stored in Celsius whatever the units.
    expect(stored).toMatchObject([{ weather: { tempC: expect.closeTo(18.3, 5) } }]);

    unmount();
    renderApp();
    expect(
      savedList().getByRole('heading', { name: 'London, England, United Kingdom' }),
    ).toBeInTheDocument();
  });

  it('refreshes and removes a saved location; removing re-enables Save', async () => {
    const fetchMock = mockFetch(openMeteo);
    const { user } = renderApp();

    await searchFor(user, 'London');
    await user.click(await screen.findByRole('button', { name: 'Save location' }));

    const refresh = screen.getByRole('button', {
      name: 'Refresh London, England, United Kingdom, Celsius',
    });
    await user.click(refresh);
    await waitFor(() => expect(refresh).toBeEnabled());
    expect(fetchMock).toHaveBeenCalledTimes(3);

    await user.click(
      screen.getByRole('button', { name: 'Remove London, England, United Kingdom, Celsius' }),
    );
    expect(screen.getByText('No saved locations yet')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save location' })).toBeEnabled();
  });

  it('restores an interrupted refresh as idle and does not refetch on load', () => {
    const fetchMock = mockFetch(openMeteo);
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([savedLocation({ status: 'loading' })]),
    );

    renderApp();

    expect(savedList().getByText('8°C')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('ignores corrupted data in localStorage', () => {
    window.localStorage.setItem(STORAGE_KEY, '[{"broken":true}]');
    renderApp();
    expect(screen.getByText('No saved locations yet')).toBeInTheDocument();
  });

  it('catches a render error in the dashboard and keeps saved locations', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify([savedLocation()]));
    const { user } = renderApp();

    await user.click(screen.getByRole('button', { name: 'Test error boundary' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Something went wrong');

    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(savedList().getByText('8°C')).toBeInTheDocument();
  });
});
