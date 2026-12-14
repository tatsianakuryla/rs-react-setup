import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { ApiError, fetchCurrentWeather } from '../api/openMeteo';
import {
  REFRESH_ERROR_WITHOUT_DATA,
  REFRESH_ERROR_WITH_DATA,
  savedLocationsReducer,
} from '../state/savedLocations';
import type { SavedLocationsAction } from '../state/savedLocations';
import { FETCHED_AT, savedLocation } from '../test/fixtures';
import { deferred } from '../test/fetchMock';
import type { CachedWeather, SavedLocation } from '../types/weather';
import { SavedLocationsList } from './SavedLocationsList';

// Isolated component test: our own API module is mocked.
vi.mock('../api/openMeteo', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/openMeteo')>();
  return { ...actual, fetchCurrentWeather: vi.fn() };
});

const fetchWeatherMock = vi.mocked(fetchCurrentWeather);

beforeEach(() => {
  fetchWeatherMock.mockReset();
});

const london = savedLocation();
const paris = savedLocation({
  id: 'paris',
  name: 'Paris, Île-de-France, France',
  latitude: 48.85,
  longitude: 2.35,
  weather: { tempC: 10, code: 3, fetchedAt: FETCHED_AT },
});
const madridF = savedLocation({
  id: 'madrid-f',
  name: 'Madrid, Spain',
  latitude: 40.42,
  longitude: -3.7,
  units: 'imperial',
  weather: undefined,
  status: 'idle',
});

/** The list with the real reducer and stable callbacks, like App. */
function Harness({ initial }: { initial: SavedLocation[] }) {
  const [locations, setLocations] = useState(initial);
  const [handlers] = useState(() => {
    const dispatch = (action: SavedLocationsAction) =>
      setLocations((previous) => savedLocationsReducer(previous, action));
    return {
      onRefresh: (id: string) => dispatch({ type: 'refreshStarted', id }),
      onRemove: (id: string) => dispatch({ type: 'removed', id }),
      onRefreshSucceeded: (id: string, weather: CachedWeather) =>
        dispatch({ type: 'refreshSucceeded', id, weather }),
      onRefreshFailed: (id: string, error: string) =>
        dispatch({ type: 'refreshFailed', id, error }),
    };
  });
  return <SavedLocationsList locations={locations} {...handlers} />;
}

function card(name: string) {
  const item = screen
    .getAllByRole('listitem')
    .find((element) => within(element).queryByRole('heading', { name }));
  if (!item) {
    throw new Error(`No card for ${name}`);
  }
  return within(item);
}

describe('SavedLocationsList', () => {
  it('keeps the heading and shows an empty state with no items', () => {
    render(<Harness initial={[]} />);
    expect(screen.getByRole('heading', { name: 'Saved locations' })).toBeInTheDocument();
    expect(screen.getByText('0 locations')).toBeInTheDocument();
    expect(screen.getByText('No saved locations yet')).toBeInTheDocument();
  });

  it('shows each item with its own units, and a dash when there is no data', () => {
    render(<Harness initial={[london, paris, madridF]} />);
    expect(screen.getByText('3 locations')).toBeInTheDocument();
    expect(card('London, England, United Kingdom').getByText('8°C')).toBeInTheDocument();
    expect(card('London, England, United Kingdom').getByText('Light rain')).toBeInTheDocument();
    expect(
      card('London, England, United Kingdom').getByText('Updated at 14:07'),
    ).toBeInTheDocument();
    expect(card('Madrid, Spain').getByText('—')).toBeInTheDocument();
  });

  it('names icon buttons with city and units', () => {
    render(<Harness initial={[london]} />);
    expect(
      screen.getByRole('button', { name: 'Refresh London, England, United Kingdom, Celsius' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Remove London, England, United Kingdom, Celsius' }),
    ).toBeInTheDocument();
  });

  it('refreshes one item in its own units while the others stay usable', async () => {
    const pending = deferred<CachedWeather>();
    fetchWeatherMock.mockReturnValue(pending.promise);
    const user = userEvent.setup();
    render(<Harness initial={[london, madridF]} />);

    await user.click(screen.getByRole('button', { name: 'Refresh Madrid, Spain, Fahrenheit' }));

    expect(fetchWeatherMock).toHaveBeenCalledTimes(1);
    expect(fetchWeatherMock).toHaveBeenCalledWith(40.42, -3.7, 'imperial', expect.any(AbortSignal));
    expect(card('Madrid, Spain').getByRole('status')).toHaveTextContent('Updating...');
    expect(
      screen.getByRole('button', { name: 'Refresh Madrid, Spain, Fahrenheit' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Refresh London, England, United Kingdom, Celsius' }),
    ).toBeEnabled();

    pending.resolve({ tempC: 20, code: 0, fetchedAt: FETCHED_AT });
    expect(await card('Madrid, Spain').findByText('68°F')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('keeps old data and says "Update failed" when a refresh fails', async () => {
    fetchWeatherMock.mockRejectedValue(new ApiError('network', 'offline'));
    const user = userEvent.setup();
    render(<Harness initial={[london]} />);

    await user.click(
      screen.getByRole('button', { name: 'Refresh London, England, United Kingdom, Celsius' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(REFRESH_ERROR_WITH_DATA);
    expect(screen.getByText('8°C')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Refresh London, England, United Kingdom, Celsius' }),
    ).toBeEnabled();
  });

  it('asks to try again when an item without data fails', async () => {
    fetchWeatherMock.mockRejectedValue(new ApiError('http', 'HTTP 500', 500));
    const user = userEvent.setup();
    render(<Harness initial={[madridF]} />);

    await user.click(screen.getByRole('button', { name: 'Refresh Madrid, Spain, Fahrenheit' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(REFRESH_ERROR_WITHOUT_DATA);
  });

  it('aborts the request when the item is removed during a refresh', async () => {
    fetchWeatherMock.mockReturnValue(deferred<CachedWeather>().promise);
    const user = userEvent.setup();
    render(<Harness initial={[london]} />);

    await user.click(
      screen.getByRole('button', { name: 'Refresh London, England, United Kingdom, Celsius' }),
    );
    const signal = fetchWeatherMock.mock.calls[0][3];
    expect(signal?.aborted).toBe(false);

    await user.click(
      screen.getByRole('button', { name: 'Remove London, England, United Kingdom, Celsius' }),
    );
    expect(signal?.aborted).toBe(true);
    await waitFor(() => expect(screen.getByText('No saved locations yet')).toBeInTheDocument());
  });
});
