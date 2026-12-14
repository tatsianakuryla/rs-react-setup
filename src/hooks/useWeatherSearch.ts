import { useCallback, useEffect, useReducer } from 'react';
import {
  fetchCurrentWeather,
  getApiErrorKind,
  isAbortError,
  searchLocations,
} from '../api/openMeteo.ts';
import { initialSearchState, searchReducer } from '../state/searchState.ts';
import type { GeoLocation, SearchParams } from '../types/weather.ts';

/**
 * The search flow: handlers only change state; the effect sees "searching" or "fetching" and
 * synchronizes with the API. Cleanup aborts the request, and an aborted request never
 * dispatches, so StrictMode double effects, unmount and stale answers are all harmless.
 */
export function useWeatherSearch() {
  const [state, dispatch] = useReducer(searchReducer, initialSearchState);

  useEffect(() => {
    if (state.status !== 'searching' && state.status !== 'fetching') {
      return undefined;
    }
    const controller = new AbortController();
    const { signal } = controller;

    const onError = (error: unknown) => {
      if (!signal.aborted && !isAbortError(error)) {
        dispatch({ type: 'failed', kind: getApiErrorKind(error) });
      }
    };

    if (state.status === 'searching') {
      searchLocations(state.params.query, signal).then((matches) => {
        if (!signal.aborted) {
          dispatch({ type: 'locationsFound', matches });
        }
      }, onError);
    } else {
      const { location, params } = state;
      fetchCurrentWeather(location.latitude, location.longitude, params.units, signal).then(
        (weather) => {
          if (!signal.aborted) {
            dispatch({ type: 'weatherLoaded', weather });
          }
        },
        onError,
      );
    }

    return () => controller.abort();
  }, [state]);

  const search = useCallback((params: SearchParams) => {
    dispatch({ type: 'submitted', params });
  }, []);

  const selectLocation = useCallback((location: GeoLocation) => {
    dispatch({ type: 'locationSelected', location });
  }, []);

  const retry = useCallback(() => {
    dispatch({ type: 'retried' });
  }, []);

  return { state, search, selectLocation, retry };
}
