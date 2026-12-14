import type { CachedWeather, GeoLocation, Units } from '../types/weather';
import { toCelsius } from '../utils/temperature';

export const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
export const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
export const MAX_MATCHES = 10;

export type ApiErrorKind = 'network' | 'http' | 'invalid-response';

/** A failed request. The UI turns `kind` into a readable message; details stay out of the UI. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status?: number;

  constructor(kind: ApiErrorKind, message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function isAbortError(error: unknown): boolean {
  return isRecord(error) && error.name === 'AbortError';
}

/** Maps anything thrown by a request to an error kind; unknown errors count as network errors. */
export function getApiErrorKind(error: unknown): ApiErrorKind {
  return error instanceof ApiError ? error.kind : 'network';
}

/**
 * fetch() rejects only on network failure, so HTTP errors and invalid JSON are checked here.
 * Abort errors are rethrown unchanged so callers can ignore them.
 */
async function requestJson(url: URL, signal?: AbortSignal): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url.toString(), { signal });
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError('network', 'Network request failed');
  }

  if (!response.ok) {
    throw new ApiError('http', `HTTP ${response.status}`, response.status);
  }

  try {
    const body: unknown = await response.json();
    return body;
  } catch (error) {
    if (isAbortError(error)) {
      throw error;
    }
    throw new ApiError('invalid-response', 'Response is not valid JSON');
  }
}

function parseGeoLocation(value: unknown): GeoLocation {
  if (
    !isRecord(value) ||
    typeof value.id !== 'number' ||
    typeof value.name !== 'string' ||
    typeof value.latitude !== 'number' ||
    typeof value.longitude !== 'number'
  ) {
    throw new ApiError('invalid-response', 'Unexpected geocoding result');
  }
  return {
    id: value.id,
    name: value.name,
    latitude: value.latitude,
    longitude: value.longitude,
    admin1: typeof value.admin1 === 'string' ? value.admin1 : undefined,
    country: typeof value.country === 'string' ? value.country : undefined,
  };
}

/** Returns up to 10 matches. No matches is not an error here: the search flow decides. */
export async function searchLocations(query: string, signal?: AbortSignal): Promise<GeoLocation[]> {
  const url = new URL(GEOCODING_URL);
  url.searchParams.set('name', query);
  url.searchParams.set('count', String(MAX_MATCHES));
  url.searchParams.set('language', 'en');
  url.searchParams.set('format', 'json');

  const body = await requestJson(url, signal);
  if (!isRecord(body)) {
    throw new ApiError('invalid-response', 'Unexpected geocoding response');
  }
  // Open-Meteo omits `results` entirely when nothing matches.
  if (body.results === undefined) {
    return [];
  }
  if (!Array.isArray(body.results)) {
    throw new ApiError('invalid-response', 'Unexpected geocoding response');
  }
  const results: unknown[] = body.results;
  return results.slice(0, MAX_MATCHES).map((item) => parseGeoLocation(item));
}

/** Requests current weather in `units` (Feature 3) and normalizes the temperature to Celsius. */
export async function fetchCurrentWeather(
  latitude: number,
  longitude: number,
  units: Units,
  signal?: AbortSignal,
): Promise<CachedWeather> {
  const url = new URL(FORECAST_URL);
  url.searchParams.set('latitude', String(latitude));
  url.searchParams.set('longitude', String(longitude));
  url.searchParams.set('current', 'temperature_2m,weather_code');
  url.searchParams.set('temperature_unit', units === 'imperial' ? 'fahrenheit' : 'celsius');

  const body = await requestJson(url, signal);
  const current = isRecord(body) ? body.current : undefined;
  if (
    !isRecord(current) ||
    typeof current.temperature_2m !== 'number' ||
    typeof current.weather_code !== 'number'
  ) {
    throw new ApiError('invalid-response', 'Unexpected forecast response');
  }

  return {
    tempC: toCelsius(current.temperature_2m, units),
    code: current.weather_code,
    fetchedAt: Date.now(),
  };
}
