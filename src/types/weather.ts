export type Units = 'metric' | 'imperial';

export type Status = 'idle' | 'loading' | 'success' | 'error';

/** Cached weather. `tempC` is always Celsius, whatever units were requested. */
export interface CachedWeather {
  tempC: number;
  code: number;
  /** Unix time in milliseconds. */
  fetchedAt: number;
}

/** Shape fixed by the task (Feature 4). */
export interface SavedLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  units: Units;
  weather?: CachedWeather;
  status: Status;
  error?: string;
}

/** One match returned by the Open-Meteo geocoding API. */
export interface GeoLocation {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  admin1?: string;
  country?: string;
}

/** Parameters of a submitted search: fixed at submit time, independent of the form. */
export interface SearchParams {
  query: string;
  units: Units;
}
