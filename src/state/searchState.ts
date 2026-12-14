import type { ApiErrorKind } from '../api/openMeteo.ts';
import type { CachedWeather, GeoLocation, SearchParams } from '../types/weather.ts';

export type SearchErrorKind = ApiErrorKind | 'not-found';

/**
 * The six states of the result area. Each variant carries exactly the data it needs, so
 * impossible combinations (success without weather, loading and error at once) cannot be built.
 */
export type SearchState =
  | { status: 'initial' }
  | { status: 'searching'; params: SearchParams }
  | { status: 'select'; params: SearchParams; matches: GeoLocation[] }
  | { status: 'fetching'; params: SearchParams; location: GeoLocation }
  | { status: 'success'; params: SearchParams; location: GeoLocation; weather: CachedWeather }
  | { status: 'error'; stage: 'geocoding'; params: SearchParams; kind: SearchErrorKind }
  | {
      status: 'error';
      stage: 'weather';
      params: SearchParams;
      location: GeoLocation;
      kind: ApiErrorKind;
    };

export type SearchAction =
  | { type: 'submitted'; params: SearchParams }
  | { type: 'locationsFound'; matches: GeoLocation[] }
  | { type: 'locationSelected'; location: GeoLocation }
  | { type: 'weatherLoaded'; weather: CachedWeather }
  | { type: 'failed'; kind: ApiErrorKind }
  | { type: 'retried' };

export const initialSearchState: SearchState = { status: 'initial' };

export function isSearchInProgress(state: SearchState): boolean {
  return state.status === 'searching' || state.status === 'fetching';
}

/**
 * Pure transitions of the search flow. Results that arrive in the wrong state (for example a
 * late geocoding answer after a new search started) are ignored by returning the same state.
 */
export function searchReducer(state: SearchState, action: SearchAction): SearchState {
  switch (action.type) {
    case 'submitted':
      return isSearchInProgress(state) ? state : { status: 'searching', params: action.params };

    case 'locationsFound': {
      if (state.status !== 'searching') {
        return state;
      }
      const { params } = state;
      const [first] = action.matches;
      if (first === undefined) {
        return { status: 'error', stage: 'geocoding', params, kind: 'not-found' };
      }
      if (action.matches.length === 1) {
        return { status: 'fetching', params, location: first };
      }
      return { status: 'select', params, matches: action.matches };
    }

    case 'locationSelected':
      return state.status === 'select'
        ? { status: 'fetching', params: state.params, location: action.location }
        : state;

    case 'weatherLoaded':
      return state.status === 'fetching'
        ? {
            status: 'success',
            params: state.params,
            location: state.location,
            weather: action.weather,
          }
        : state;

    case 'failed':
      if (state.status === 'searching') {
        return { status: 'error', stage: 'geocoding', params: state.params, kind: action.kind };
      }
      if (state.status === 'fetching') {
        return {
          status: 'error',
          stage: 'weather',
          params: state.params,
          location: state.location,
          kind: action.kind,
        };
      }
      return state;

    case 'retried':
      if (state.status !== 'error') {
        return state;
      }
      // Retry repeats only the failed step, with the parameters of the failed request.
      return state.stage === 'geocoding'
        ? { status: 'searching', params: state.params }
        : { status: 'fetching', params: state.params, location: state.location };

    default:
      return state;
  }
}

export interface SearchErrorText {
  title: string;
  description: string;
  canRetry: boolean;
}

/** User-facing text for a failed search. No technical details are shown. */
export function describeSearchError(
  stage: 'geocoding' | 'weather',
  kind: SearchErrorKind,
): SearchErrorText {
  if (kind === 'not-found') {
    return {
      title: 'City not found',
      description: 'Check the city name and try again.',
      canRetry: false,
    };
  }
  if (kind === 'network') {
    return {
      title: 'Unable to load weather',
      description: 'Check your internet connection and try again.',
      canRetry: true,
    };
  }
  if (stage === 'geocoding') {
    return {
      title: 'Location search is unavailable',
      description: 'The location service is not responding right now. Please try again later.',
      canRetry: true,
    };
  }
  return {
    title: 'Weather data is unavailable',
    description: 'The weather service is not responding right now. Please try again later.',
    canRetry: true,
  };
}
