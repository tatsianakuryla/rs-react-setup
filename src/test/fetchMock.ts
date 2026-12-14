import type { GeoLocation } from '../types/weather.ts';

export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function geocodingBody(locations: GeoLocation[]) {
  // Open-Meteo leaves out `results` when nothing matches.
  return locations.length === 0 ? { generationtime_ms: 0.4 } : { results: locations };
}

export function forecastBody(temperature: number, code = 2) {
  return { current: { time: '2026-03-10T14:00', temperature_2m: temperature, weather_code: code } };
}

type Handler = (url: URL) => Response | Promise<Response>;

/**
 * Replaces global fetch. Like the real fetch, it rejects with an AbortError when the signal is
 * aborted, so tests can see that cleanup cancels requests.
 */
export function mockFetch(handler: Handler) {
  const fetchMock = vi.fn((input: string | URL | Request, init?: RequestInit) => {
    const url = new URL(input instanceof Request ? input.url : input.toString());
    const signal = init?.signal;

    return new Promise<Response>((resolve, reject) => {
      const abort = () => reject(new DOMException('The operation was aborted.', 'AbortError'));
      if (signal?.aborted) {
        abort();
        return;
      }
      signal?.addEventListener('abort', abort);
      Promise.resolve(handler(url)).then(resolve, reject);
    });
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

export type FetchMock = ReturnType<typeof mockFetch>;

export function requestUrl(fetchMock: FetchMock, index: number): URL {
  const [input] = fetchMock.mock.calls[index];
  return new URL(input instanceof Request ? input.url : input.toString());
}

export function requestSignal(fetchMock: FetchMock, index: number): AbortSignal | undefined {
  return fetchMock.mock.calls[index][1]?.signal ?? undefined;
}

export function isGeocoding(url: URL): boolean {
  return url.hostname.startsWith('geocoding');
}

/** A promise resolved by the test, to look at loading states and control response order. */
export function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
