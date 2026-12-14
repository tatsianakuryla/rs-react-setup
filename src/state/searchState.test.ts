import { LONDON, VALENCIA, VALENCIA_VENEZUELA, WEATHER } from '../test/fixtures.ts';
import type { SearchParams } from '../types/weather.ts';
import type { SearchState } from './searchState.ts';
import {
  describeSearchError,
  initialSearchState,
  isSearchInProgress,
  searchReducer,
} from './searchState.ts';

const params: SearchParams = { query: 'Valencia', units: 'metric' };
const searching: SearchState = { status: 'searching', params };
const fetching: SearchState = { status: 'fetching', params, location: VALENCIA };

describe('searchReducer', () => {
  it('starts a search from any idle state', () => {
    expect(searchReducer(initialSearchState, { type: 'submitted', params })).toEqual(searching);
    const select: SearchState = { status: 'select', params, matches: [VALENCIA] };
    const next = { query: 'London', units: 'imperial' as const };
    expect(searchReducer(select, { type: 'submitted', params: next })).toEqual({
      status: 'searching',
      params: next,
    });
  });

  it('ignores a submit while a request is in progress', () => {
    expect(searchReducer(searching, { type: 'submitted', params })).toBe(searching);
    expect(searchReducer(fetching, { type: 'submitted', params })).toBe(fetching);
  });

  it('turns zero matches into a "not found" geocoding error', () => {
    expect(searchReducer(searching, { type: 'locationsFound', matches: [] })).toEqual({
      status: 'error',
      stage: 'geocoding',
      params,
      kind: 'not-found',
    });
  });

  it('fetches weather right away for a single match', () => {
    expect(searchReducer(searching, { type: 'locationsFound', matches: [VALENCIA] })).toEqual(
      fetching,
    );
  });

  it('asks the user to choose when there are several matches', () => {
    const matches = [VALENCIA, VALENCIA_VENEZUELA];
    expect(searchReducer(searching, { type: 'locationsFound', matches })).toEqual({
      status: 'select',
      params,
      matches,
    });
  });

  it('fetches weather for the selected match', () => {
    const select: SearchState = { status: 'select', params, matches: [VALENCIA, LONDON] };
    expect(searchReducer(select, { type: 'locationSelected', location: LONDON })).toEqual({
      status: 'fetching',
      params,
      location: LONDON,
    });
  });

  it('shows the weather when it arrives', () => {
    expect(searchReducer(fetching, { type: 'weatherLoaded', weather: WEATHER })).toEqual({
      status: 'success',
      params,
      location: VALENCIA,
      weather: WEATHER,
    });
  });

  it('records which step failed and with which parameters', () => {
    expect(searchReducer(searching, { type: 'failed', kind: 'network' })).toEqual({
      status: 'error',
      stage: 'geocoding',
      params,
      kind: 'network',
    });
    expect(searchReducer(fetching, { type: 'failed', kind: 'http' })).toEqual({
      status: 'error',
      stage: 'weather',
      params,
      location: VALENCIA,
      kind: 'http',
    });
  });

  it('retries only the failed step', () => {
    const geocodingError = searchReducer(searching, { type: 'failed', kind: 'network' });
    expect(searchReducer(geocodingError, { type: 'retried' })).toEqual(searching);

    const weatherError = searchReducer(fetching, { type: 'failed', kind: 'network' });
    expect(searchReducer(weatherError, { type: 'retried' })).toEqual(fetching);
  });

  it('ignores actions that do not fit the current state (stale results)', () => {
    const success = searchReducer(fetching, { type: 'weatherLoaded', weather: WEATHER });
    expect(searchReducer(success, { type: 'locationsFound', matches: [LONDON] })).toBe(success);
    expect(searchReducer(success, { type: 'weatherLoaded', weather: WEATHER })).toBe(success);
    expect(searchReducer(success, { type: 'failed', kind: 'http' })).toBe(success);
    expect(searchReducer(success, { type: 'locationSelected', location: LONDON })).toBe(success);
    expect(searchReducer(success, { type: 'retried' })).toBe(success);
  });

  it('knows when a request is in progress', () => {
    expect(isSearchInProgress(searching)).toBe(true);
    expect(isSearchInProgress(fetching)).toBe(true);
    expect(isSearchInProgress(initialSearchState)).toBe(false);
  });
});

describe('describeSearchError', () => {
  it('has no retry for "city not found"', () => {
    expect(describeSearchError('geocoding', 'not-found')).toEqual({
      title: 'City not found',
      description: 'Check the city name and try again.',
      canRetry: false,
    });
  });

  it('uses one network message for both steps', () => {
    expect(describeSearchError('geocoding', 'network').title).toBe('Unable to load weather');
    expect(describeSearchError('weather', 'network').title).toBe('Unable to load weather');
  });

  it('tells geocoding and forecast server errors apart', () => {
    expect(describeSearchError('geocoding', 'http').title).toBe('Location search is unavailable');
    expect(describeSearchError('weather', 'invalid-response').title).toBe(
      'Weather data is unavailable',
    );
    expect(describeSearchError('weather', 'http').canRetry).toBe(true);
  });
});
