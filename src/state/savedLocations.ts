import type { CachedWeather, GeoLocation, SavedLocation, Status, Units } from '../types/weather';
import { buildLocationName } from '../utils/locationName';

export type SavedLocationsAction =
  | { type: 'added'; location: SavedLocation }
  | { type: 'removed'; id: string }
  | { type: 'refreshStarted'; id: string }
  | { type: 'refreshSucceeded'; id: string; weather: CachedWeather }
  | { type: 'refreshFailed'; id: string; error: string };

export const REFRESH_ERROR_WITH_DATA = 'Update failed';
export const REFRESH_ERROR_WITHOUT_DATA = 'Unable to load weather. Please try again';

type LocationKey = Pick<SavedLocation, 'latitude' | 'longitude' | 'units'>;

/** Duplicate rule: the same place (geocoding coordinates) in the same units. */
export function isSameLocation(a: LocationKey, b: LocationKey): boolean {
  return a.latitude === b.latitude && a.longitude === b.longitude && a.units === b.units;
}

/** Applies `update` to one item; returns the same array when nothing changed. */
function updateItem(
  state: SavedLocation[],
  id: string,
  update: (location: SavedLocation) => SavedLocation,
): SavedLocation[] {
  let changed = false;
  const next = state.map((location) => {
    if (location.id !== id) {
      return location;
    }
    const updated = update(location);
    changed ||= updated !== location;
    return updated;
  });
  return changed ? next : state;
}

function startRefresh(location: SavedLocation): SavedLocation {
  if (location.status === 'loading') {
    return location;
  }
  return { ...location, status: 'loading', error: undefined };
}

/** Applies a refresh result only to an item that is still loading; otherwise it is stale. */
function finishRefresh(location: SavedLocation, result: Partial<SavedLocation>): SavedLocation {
  if (location.status !== 'loading') {
    return location;
  }
  return { ...location, ...result };
}

/**
 * Pure transitions of the saved-locations list. Results for an item that is not loading any more
 * (already removed, or a stale answer) are ignored.
 */
export function savedLocationsReducer(
  state: SavedLocation[],
  action: SavedLocationsAction,
): SavedLocation[] {
  switch (action.type) {
    case 'added':
      return state.some((location) => isSameLocation(location, action.location))
        ? state
        : [...state, action.location];

    case 'removed': {
      const next = state.filter((location) => location.id !== action.id);
      return next.length === state.length ? state : next;
    }

    case 'refreshStarted':
      // Previous weather stays visible while loading; a second refresh is ignored.
      return updateItem(state, action.id, startRefresh);

    case 'refreshSucceeded':
      return updateItem(state, action.id, (location) =>
        finishRefresh(location, { status: 'success', weather: action.weather, error: undefined }),
      );

    case 'refreshFailed':
      // Old weather and its fetchedAt are kept: the user still sees how fresh the data is.
      return updateItem(state, action.id, (location) =>
        finishRefresh(location, { status: 'error', error: action.error }),
      );

    default:
      return state;
  }
}

interface NewSavedLocation {
  id: string;
  location: GeoLocation;
  units: Units;
  weather: CachedWeather;
}

/** A saved location built from a successful search: no extra request, the data is fresh. */
export function createSavedLocation({ id, location, units, weather }: NewSavedLocation) {
  const saved: SavedLocation = {
    id,
    name: buildLocationName(location),
    latitude: location.latitude,
    longitude: location.longitude,
    units,
    weather,
    status: 'success',
  };
  return saved;
}

const STATUSES: readonly Status[] = ['idle', 'loading', 'success', 'error'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isCachedWeather(value: unknown): value is CachedWeather {
  return (
    isRecord(value) &&
    typeof value.tempC === 'number' &&
    typeof value.code === 'number' &&
    typeof value.fetchedAt === 'number'
  );
}

function isSavedLocation(value: unknown): value is SavedLocation {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.latitude === 'number' &&
    typeof value.longitude === 'number' &&
    (value.units === 'metric' || value.units === 'imperial') &&
    STATUSES.some((status) => status === value.status) &&
    (value.weather === undefined || isCachedWeather(value.weather)) &&
    (value.error === undefined || typeof value.error === 'string')
  );
}

/**
 * Parser for data read from localStorage (passed to useLocalStorage, which stays generic).
 * Returns undefined for corrupted data. A request cannot survive a reload, so "loading" items
 * come back as "idle" with their last data.
 */
export function parseSavedLocations(value: unknown): SavedLocation[] | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const items: unknown[] = value;
  if (!items.every(isSavedLocation)) {
    return undefined;
  }
  return items.map((location) => restoreAfterReload(location));
}

/** A request cannot survive a reload: "loading" comes back as "idle" with its last data. */
function restoreAfterReload(location: SavedLocation): SavedLocation {
  if (location.status === 'loading') {
    return { ...location, status: 'idle' };
  }
  return location;
}
