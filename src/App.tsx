import { useCallback } from 'react';
import './App.css';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { Footer } from './components/Footer.tsx';
import { Header } from './components/Header.tsx';
import { SavedLocationsList } from './components/SavedLocationsList.tsx';
import { SearchBar } from './components/SearchBar.tsx';
import { SearchResult } from './components/SearchResult.tsx';
import { useLocalStorage } from './hooks/useLocalStorage.ts';
import { useWeatherSearch } from './hooks/useWeatherSearch.ts';
import {
  createSavedLocation,
  isSameLocation,
  parseSavedLocations,
  savedLocationsReducer,
} from './state/savedLocations.ts';
import type { SavedLocationsAction } from './state/savedLocations.ts';
import { isSearchInProgress } from './state/searchState.ts';
import type { CachedWeather, SavedLocation } from './types/weather.ts';

export const STORAGE_KEY = 'weather-dashboard:saved-locations';

const NO_LOCATIONS: SavedLocation[] = [];

interface AppProps {
  /** Injected in tests; the app uses crypto.randomUUID(). */
  createId?: () => string;
}

const defaultCreateId = () => crypto.randomUUID();

export function App({ createId = defaultCreateId }: AppProps) {
  const { state: searchState, search, selectLocation, retry } = useWeatherSearch();

  // One source of truth: the list lives in useLocalStorage, and every change goes through the
  // pure reducer. There is no second copy of the list to keep in sync.
  const [savedLocations, setSavedLocations] = useLocalStorage(
    STORAGE_KEY,
    NO_LOCATIONS,
    parseSavedLocations,
  );
  const dispatch = useCallback(
    (action: SavedLocationsAction) => {
      setSavedLocations((previous) => savedLocationsReducer(previous, action));
    },
    [setSavedLocations],
  );

  // Stable callbacks: a refresh effect of one card must not restart when another card changes.
  const handleRefresh = useCallback(
    (id: string) => dispatch({ type: 'refreshStarted', id }),
    [dispatch],
  );
  const handleRemove = useCallback((id: string) => dispatch({ type: 'removed', id }), [dispatch]);
  const handleRefreshSucceeded = useCallback(
    (id: string, weather: CachedWeather) => dispatch({ type: 'refreshSucceeded', id, weather }),
    [dispatch],
  );
  const handleRefreshFailed = useCallback(
    (id: string, error: string) => dispatch({ type: 'refreshFailed', id, error }),
    [dispatch],
  );

  const isSaved =
    searchState.status === 'success' &&
    savedLocations.some((location) =>
      isSameLocation(location, {
        latitude: searchState.location.latitude,
        longitude: searchState.location.longitude,
        units: searchState.params.units,
      }),
    );

  const handleSave = () => {
    if (searchState.status !== 'success') {
      return;
    }
    dispatch({
      type: 'added',
      location: createSavedLocation({
        id: createId(),
        location: searchState.location,
        // Units of the result, not the current position of the switch.
        units: searchState.params.units,
        weather: searchState.weather,
      }),
    });
  };

  return (
    <div className="page">
      <div className="app">
        <Header />
        <ErrorBoundary>
          <main className="main">
            <section className="hero" aria-labelledby="hero-title">
              <h1 className="hero__title" id="hero-title">
                Find your forecast.
              </h1>
              <p className="hero__subtitle">Search for a city to discover its current weather.</p>
              <SearchBar isSearching={isSearchInProgress(searchState)} onSearch={search} />
            </section>

            <SearchResult
              state={searchState}
              isSaved={isSaved}
              onSave={handleSave}
              onSelect={selectLocation}
              onRetry={retry}
            />

            <SavedLocationsList
              locations={savedLocations}
              onRefresh={handleRefresh}
              onRemove={handleRemove}
              onRefreshSucceeded={handleRefreshSucceeded}
              onRefreshFailed={handleRefreshFailed}
            />
          </main>
          <Footer />
        </ErrorBoundary>
      </div>
    </div>
  );
}
