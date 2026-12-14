import { useEffect } from 'react';
import { fetchCurrentWeather, isAbortError } from '../api/openMeteo.ts';
import { REFRESH_ERROR_WITHOUT_DATA, REFRESH_ERROR_WITH_DATA } from '../state/savedLocations.ts';
import type { CachedWeather, SavedLocation } from '../types/weather.ts';

export type RefreshSucceeded = (id: string, weather: CachedWeather) => void;
export type RefreshFailed = (id: string, error: string) => void;

/**
 * Refetches one saved location while it is "loading". The request lives as long as the card:
 * removing the card (or leaving "loading") aborts it, so a late answer cannot update the list.
 * The callbacks must be stable (useCallback in the owner), otherwise every list update would
 * restart this effect and abort the request.
 */
export function useLocationRefresh(
  location: SavedLocation,
  onSucceeded: RefreshSucceeded,
  onFailed: RefreshFailed,
): void {
  const { id, latitude, longitude, units, status } = location;
  const hasWeather = location.weather !== undefined;

  useEffect(() => {
    if (status !== 'loading') {
      return undefined;
    }
    const controller = new AbortController();
    const { signal } = controller;

    fetchCurrentWeather(latitude, longitude, units, signal).then(
      (weather) => {
        if (!signal.aborted) {
          onSucceeded(id, weather);
        }
      },
      (error: unknown) => {
        if (!signal.aborted && !isAbortError(error)) {
          onFailed(id, hasWeather ? REFRESH_ERROR_WITH_DATA : REFRESH_ERROR_WITHOUT_DATA);
        }
      },
    );

    return () => controller.abort();
  }, [id, latitude, longitude, units, status, hasWeather, onSucceeded, onFailed]);
}
