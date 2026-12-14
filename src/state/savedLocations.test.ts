import { FETCHED_AT, VALENCIA, WEATHER, savedLocation } from '../test/fixtures.ts';
import type { SavedLocation } from '../types/weather.ts';
import {
  REFRESH_ERROR_WITH_DATA,
  createSavedLocation,
  isSameLocation,
  parseSavedLocations,
  savedLocationsReducer,
} from './savedLocations.ts';

const newWeather = { tempC: 11, code: 3, fetchedAt: FETCHED_AT + 60_000 };

describe('savedLocationsReducer', () => {
  it('adds a location', () => {
    const london = savedLocation();
    expect(savedLocationsReducer([], { type: 'added', location: london })).toEqual([london]);
  });

  it('does not add a duplicate (same coordinates and units)', () => {
    const state = [savedLocation()];
    const duplicate = savedLocation({ id: 'other-id' });
    expect(savedLocationsReducer(state, { type: 'added', location: duplicate })).toBe(state);
  });

  it('allows the same city in other units', () => {
    const state = [savedLocation()];
    const imperial = savedLocation({ id: 'london-imperial', units: 'imperial' });
    expect(savedLocationsReducer(state, { type: 'added', location: imperial })).toHaveLength(2);
  });

  it('removes a location and ignores unknown ids', () => {
    const state = [savedLocation({ id: 'a' }), savedLocation({ id: 'b', units: 'imperial' })];
    expect(savedLocationsReducer(state, { type: 'removed', id: 'a' }).map((l) => l.id)).toEqual([
      'b',
    ]);
    expect(savedLocationsReducer(state, { type: 'removed', id: 'missing' })).toBe(state);
  });

  it('starts a refresh: loading, error cleared, previous weather kept', () => {
    const state = [savedLocation({ status: 'error', error: REFRESH_ERROR_WITH_DATA })];
    const [next] = savedLocationsReducer(state, { type: 'refreshStarted', id: 'london-metric' });
    expect(next.status).toBe('loading');
    expect(next.error).toBeUndefined();
    expect(next.weather).toEqual(state[0].weather);
  });

  it('ignores a second refresh while loading (no duplicate request)', () => {
    const state = [savedLocation({ status: 'loading' })];
    expect(savedLocationsReducer(state, { type: 'refreshStarted', id: 'london-metric' })).toBe(
      state,
    );
  });

  it('stores new weather on success without touching other items', () => {
    const other = savedLocation({ id: 'other', units: 'imperial' });
    const state = [savedLocation({ status: 'loading' }), other];
    const next = savedLocationsReducer(state, {
      type: 'refreshSucceeded',
      id: 'london-metric',
      weather: newWeather,
    });
    expect(next[0]).toMatchObject({ status: 'success', weather: newWeather });
    expect(next[1]).toBe(other);
  });

  it('keeps old weather and fetchedAt on failure', () => {
    const state = [savedLocation({ status: 'loading' })];
    const [next] = savedLocationsReducer(state, {
      type: 'refreshFailed',
      id: 'london-metric',
      error: REFRESH_ERROR_WITH_DATA,
    });
    expect(next).toMatchObject({ status: 'error', error: REFRESH_ERROR_WITH_DATA });
    expect(next.weather).toEqual(state[0].weather);
  });

  it('ignores a late result for a removed location', () => {
    const state = [savedLocation({ id: 'still-here' })];
    expect(
      savedLocationsReducer(state, { type: 'refreshSucceeded', id: 'gone', weather: newWeather }),
    ).toBe(state);
    expect(savedLocationsReducer(state, { type: 'refreshFailed', id: 'gone', error: 'x' })).toBe(
      state,
    );
  });

  it('ignores results for an item that is not loading', () => {
    const state = [savedLocation({ status: 'success' })];
    expect(
      savedLocationsReducer(state, {
        type: 'refreshSucceeded',
        id: 'london-metric',
        weather: newWeather,
      }),
    ).toBe(state);
  });

  it('does not mutate the previous state', () => {
    const state: readonly SavedLocation[] = Object.freeze([Object.freeze(savedLocation())]);
    expect(() =>
      savedLocationsReducer([...state], { type: 'refreshStarted', id: 'london-metric' }),
    ).not.toThrow();
    expect(state[0].status).toBe('success');
  });
});

describe('createSavedLocation', () => {
  it('builds an item from a search result with the result units and fresh weather', () => {
    expect(
      createSavedLocation({
        id: 'uuid-1',
        location: VALENCIA,
        units: 'imperial',
        weather: WEATHER,
      }),
    ).toEqual({
      id: 'uuid-1',
      name: 'Valencia, Spain',
      latitude: VALENCIA.latitude,
      longitude: VALENCIA.longitude,
      units: 'imperial',
      weather: WEATHER,
      status: 'success',
    });
  });
});

describe('isSameLocation', () => {
  it('compares coordinates and units', () => {
    const a = { latitude: 1, longitude: 2, units: 'metric' as const };
    expect(isSameLocation(a, { ...a })).toBe(true);
    expect(isSameLocation(a, { ...a, units: 'imperial' })).toBe(false);
    expect(isSameLocation(a, { ...a, latitude: 1.5 })).toBe(false);
  });
});

describe('parseSavedLocations', () => {
  it('accepts valid data and restores "loading" as "idle" with its last data', () => {
    const loading = savedLocation({ status: 'loading' });
    const noData = savedLocation({
      id: 'x',
      units: 'imperial',
      weather: undefined,
      status: 'idle',
    });
    expect(parseSavedLocations([loading, noData])).toEqual([
      { ...loading, status: 'idle' },
      noData,
    ]);
  });

  it.each([
    ['not an array', { id: 1 }],
    ['a broken item', [{ id: 'a' }]],
    ['unknown units', [{ ...savedLocation(), units: 'kelvin' }]],
    ['unknown status', [{ ...savedLocation(), status: 'done' }]],
    ['broken weather', [{ ...savedLocation(), weather: { tempC: 'warm' } }]],
    [
      'a string fetchedAt',
      [{ ...savedLocation(), weather: { tempC: 1, code: 1, fetchedAt: 'x' } }],
    ],
    ['a non-string error', [{ ...savedLocation(), error: 500 }]],
  ])('rejects %s', (_label, value) => {
    expect(parseSavedLocations(value)).toBeUndefined();
  });
});
