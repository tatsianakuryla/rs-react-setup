import { act, renderHook, waitFor } from '@testing-library/react';
import { ApiError, fetchCurrentWeather, searchLocations } from '../api/openMeteo.ts';
import { LONDON, VALENCIA, VALENCIA_VENEZUELA, WEATHER } from '../test/fixtures.ts';
import { deferred } from '../test/fetchMock.ts';
import type { GeoLocation } from '../types/weather.ts';
import { useWeatherSearch } from './useWeatherSearch.ts';

// Isolated hook test: our own API module is mocked; the real one is covered in openMeteo.test.
vi.mock('../api/openMeteo', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/openMeteo.ts')>();
  return { ...actual, searchLocations: vi.fn(), fetchCurrentWeather: vi.fn() };
});

const searchLocationsMock = vi.mocked(searchLocations);
const fetchWeatherMock = vi.mocked(fetchCurrentWeather);

beforeEach(() => {
  searchLocationsMock.mockReset();
  fetchWeatherMock.mockReset();
});

describe('useWeatherSearch', () => {
  it('starts in the initial state without requests', () => {
    const { result } = renderHook(() => useWeatherSearch());
    expect(result.current.state).toEqual({ status: 'initial' });
    expect(searchLocationsMock).not.toHaveBeenCalled();
  });

  it('geocodes, then fetches weather in the submitted units for a single match', async () => {
    searchLocationsMock.mockResolvedValue([VALENCIA]);
    fetchWeatherMock.mockResolvedValue(WEATHER);
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search({ query: 'Valencia', units: 'imperial' }));
    expect(result.current.state.status).toBe('searching');

    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(searchLocationsMock).toHaveBeenCalledWith('Valencia', expect.any(AbortSignal));
    expect(fetchWeatherMock).toHaveBeenCalledWith(
      VALENCIA.latitude,
      VALENCIA.longitude,
      'imperial',
      expect.any(AbortSignal),
    );
  });

  it('waits for the user to pick one of several matches', async () => {
    searchLocationsMock.mockResolvedValue([VALENCIA, VALENCIA_VENEZUELA]);
    fetchWeatherMock.mockResolvedValue(WEATHER);
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search({ query: 'Valencia', units: 'metric' }));
    await waitFor(() => expect(result.current.state.status).toBe('select'));
    expect(fetchWeatherMock).not.toHaveBeenCalled();

    act(() => result.current.selectLocation(VALENCIA_VENEZUELA));
    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(fetchWeatherMock).toHaveBeenCalledWith(
      VALENCIA_VENEZUELA.latitude,
      VALENCIA_VENEZUELA.longitude,
      'metric',
      expect.any(AbortSignal),
    );
  });

  it('retries only the weather request after a weather error', async () => {
    searchLocationsMock.mockResolvedValue([LONDON]);
    fetchWeatherMock.mockRejectedValueOnce(new ApiError('http', 'HTTP 500', 500));
    fetchWeatherMock.mockResolvedValueOnce(WEATHER);
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search({ query: 'London', units: 'metric' }));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({
        status: 'error',
        stage: 'weather',
        kind: 'http',
      }),
    );

    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state.status).toBe('success'));
    expect(searchLocationsMock).toHaveBeenCalledTimes(1);
    expect(fetchWeatherMock).toHaveBeenCalledTimes(2);
  });

  it('aborts the request on unmount and does not update state afterwards', async () => {
    const pending = deferred<GeoLocation[]>();
    searchLocationsMock.mockReturnValue(pending.promise);
    const { result, unmount } = renderHook(() => useWeatherSearch());

    act(() => result.current.search({ query: 'Valencia', units: 'metric' }));
    const signal = searchLocationsMock.mock.calls[0][1];
    unmount();

    expect(signal?.aborted).toBe(true);
    pending.resolve([VALENCIA]);
    await Promise.resolve();
    expect(fetchWeatherMock).not.toHaveBeenCalled();
  });

  it('does not send a second request when Search is submitted during a request', async () => {
    const pending = deferred<GeoLocation[]>();
    searchLocationsMock.mockReturnValue(pending.promise);
    fetchWeatherMock.mockResolvedValue(WEATHER);
    const { result } = renderHook(() => useWeatherSearch());

    act(() => result.current.search({ query: 'Valencia', units: 'metric' }));
    act(() => result.current.search({ query: 'London', units: 'metric' }));
    expect(searchLocationsMock).toHaveBeenCalledTimes(1);

    act(() => pending.resolve([VALENCIA]));
    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'success', location: VALENCIA }),
    );
  });
});
