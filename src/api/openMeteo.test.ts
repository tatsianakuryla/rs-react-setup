import { LONDON, VALENCIA, VALENCIA_VENEZUELA } from '../test/fixtures.ts';
import {
  forecastBody,
  geocodingBody,
  jsonResponse,
  mockFetch,
  requestUrl,
} from '../test/fetchMock.ts';
import {
  ApiError,
  fetchCurrentWeather,
  getApiErrorKind,
  isAbortError,
  searchLocations,
} from './openMeteo.ts';

async function caught(promise: Promise<unknown>): Promise<unknown> {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  throw new Error('Expected the promise to reject');
}

describe('searchLocations', () => {
  it('asks the geocoding API for up to 10 matches', async () => {
    const fetchMock = mockFetch(() => jsonResponse(geocodingBody([VALENCIA, VALENCIA_VENEZUELA])));

    await expect(searchLocations('Valencia')).resolves.toEqual([VALENCIA, VALENCIA_VENEZUELA]);

    const url = requestUrl(fetchMock, 0);
    expect(url.hostname).toBe('geocoding-api.open-meteo.com');
    expect(url.searchParams.get('name')).toBe('Valencia');
    expect(url.searchParams.get('count')).toBe('10');
  });

  it('returns an empty list when nothing matches', async () => {
    mockFetch(() => jsonResponse(geocodingBody([])));
    await expect(searchLocations('Atlantis')).resolves.toEqual([]);
  });

  it('keeps optional fields optional', async () => {
    mockFetch(() =>
      jsonResponse({ results: [{ id: 1, name: 'Tiny', latitude: 1, longitude: 2 }] }),
    );
    await expect(searchLocations('Tiny')).resolves.toEqual([
      { id: 1, name: 'Tiny', latitude: 1, longitude: 2, admin1: undefined, country: undefined },
    ]);
  });

  it('reports an HTTP error', async () => {
    mockFetch(() => jsonResponse({ error: true }, 500));
    const error = await caught(searchLocations('Valencia'));
    expect(error).toBeInstanceOf(ApiError);
    expect(getApiErrorKind(error)).toBe('http');
  });

  it('reports a network error', async () => {
    mockFetch(() => Promise.reject(new TypeError('Failed to fetch')));
    expect(getApiErrorKind(await caught(searchLocations('Valencia')))).toBe('network');
  });

  it.each([
    ['a non-object body', 'oops'],
    ['results that are not a list', { results: 'many' }],
    ['a result without coordinates', { results: [{ id: 1, name: 'X' }] }],
  ])('reports an invalid response for %s', async (_label, body) => {
    mockFetch(() => jsonResponse(body));
    expect(getApiErrorKind(await caught(searchLocations('X')))).toBe('invalid-response');
  });

  it('reports invalid JSON', async () => {
    mockFetch(() => new Response('<html>', { status: 200 }));
    expect(getApiErrorKind(await caught(searchLocations('X')))).toBe('invalid-response');
  });

  it('rethrows an abort as is, so callers can ignore it', async () => {
    mockFetch(() => jsonResponse(geocodingBody([LONDON])));
    const controller = new AbortController();
    controller.abort();
    expect(isAbortError(await caught(searchLocations('London', controller.signal)))).toBe(true);
  });
});

describe('fetchCurrentWeather', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(Date.UTC(2026, 2, 10, 14, 7));
  });

  it('requests Celsius for metric and stores the value as is', async () => {
    const fetchMock = mockFetch(() => jsonResponse(forecastBody(18.3, 2)));

    await expect(fetchCurrentWeather(39.47, -0.38, 'metric')).resolves.toEqual({
      tempC: 18.3,
      code: 2,
      fetchedAt: Date.UTC(2026, 2, 10, 14, 7),
    });

    const url = requestUrl(fetchMock, 0);
    expect(url.hostname).toBe('api.open-meteo.com');
    expect(url.searchParams.get('latitude')).toBe('39.47');
    expect(url.searchParams.get('longitude')).toBe('-0.38');
    expect(url.searchParams.get('temperature_unit')).toBe('celsius');
  });

  it('requests Fahrenheit for imperial and normalizes the value to Celsius', async () => {
    const fetchMock = mockFetch(() => jsonResponse(forecastBody(64.4, 2)));
    const weather = await fetchCurrentWeather(39.47, -0.38, 'imperial');
    expect(weather.tempC).toBeCloseTo(18);
    expect(requestUrl(fetchMock, 0).searchParams.get('temperature_unit')).toBe('fahrenheit');
  });

  it('reports an HTTP error and an invalid response', async () => {
    mockFetch(() => jsonResponse({}, 503));
    expect(getApiErrorKind(await caught(fetchCurrentWeather(1, 2, 'metric')))).toBe('http');

    mockFetch(() => jsonResponse({ current: { temperature_2m: 'warm' } }));
    expect(getApiErrorKind(await caught(fetchCurrentWeather(1, 2, 'metric')))).toBe(
      'invalid-response',
    );
  });
});

describe('error helpers', () => {
  it('treats unknown errors as network errors', () => {
    expect(getApiErrorKind(new Error('?'))).toBe('network');
  });

  it('recognizes only abort errors', () => {
    expect(isAbortError(new DOMException('x', 'AbortError'))).toBe(true);
    expect(isAbortError(new Error('x'))).toBe(false);
    expect(isAbortError('AbortError')).toBe(false);
  });
});
