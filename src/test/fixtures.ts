import type { CachedWeather, GeoLocation, SavedLocation } from '../types/weather.ts';

export const VALENCIA: GeoLocation = {
  id: 2509954,
  name: 'Valencia',
  latitude: 39.47391,
  longitude: -0.37966,
  admin1: 'Valencia',
  country: 'Spain',
};

export const VALENCIA_VENEZUELA: GeoLocation = {
  id: 3625549,
  name: 'Valencia',
  latitude: 10.16202,
  longitude: -68.00765,
  admin1: 'Carabobo',
  country: 'Venezuela',
};

export const LONDON: GeoLocation = {
  id: 2643743,
  name: 'London',
  latitude: 51.50853,
  longitude: -0.12574,
  admin1: 'England',
  country: 'United Kingdom',
};

/** 2026-03-10 14:07 UTC */
export const FETCHED_AT = Date.UTC(2026, 2, 10, 14, 7);

export const WEATHER: CachedWeather = { tempC: 18.3, code: 2, fetchedAt: FETCHED_AT };

export function savedLocation(overrides: Partial<SavedLocation> = {}): SavedLocation {
  return {
    id: 'london-metric',
    name: 'London, England, United Kingdom',
    latitude: LONDON.latitude,
    longitude: LONDON.longitude,
    units: 'metric',
    weather: { tempC: 8, code: 61, fetchedAt: FETCHED_AT },
    status: 'success',
    ...overrides,
  };
}
