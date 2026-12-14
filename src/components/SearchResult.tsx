import type { SearchState } from '../state/searchState.ts';
import { describeSearchError } from '../state/searchState.ts';
import type { GeoLocation } from '../types/weather.ts';
import { buildLocationName } from '../utils/locationName.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { LoadingIndicator } from './LoadingIndicator.tsx';
import { LocationSelector } from './LocationSelector.tsx';
import { SearchWeatherCard } from './SearchWeatherCard.tsx';
import { WeatherIcon } from './WeatherIcon.tsx';

interface SearchResultProps {
  state: SearchState;
  isSaved: boolean;
  onSave: () => void;
  onSelect: (location: GeoLocation) => void;
  onRetry: () => void;
}

/** Chooses what the result area shows; all six states are handled in one place. */
function SearchResultContent({ state, isSaved, onSave, onSelect, onRetry }: SearchResultProps) {
  switch (state.status) {
    case 'initial':
      return (
        <div className="placeholder">
          <WeatherIcon kind="partly-cloudy" size={44} />
          <h2 className="placeholder__title">Explore the weather</h2>
          <p className="placeholder__text">Search for a city to see its current weather.</p>
        </div>
      );
    case 'searching':
      return (
        <LoadingIndicator title="Searching for locations..." description="Please wait a moment." />
      );
    case 'select':
      return <LocationSelector matches={state.matches} onSelect={onSelect} />;
    case 'fetching':
      return <LoadingIndicator title="Fetching weather..." description="Please wait a moment." />;
    case 'success':
      return (
        <SearchWeatherCard
          name={buildLocationName(state.location)}
          units={state.params.units}
          weather={state.weather}
          isSaved={isSaved}
          onSave={onSave}
        />
      );
    case 'error': {
      const text = describeSearchError(state.stage, state.kind);
      return (
        <ErrorMessage
          title={text.title}
          description={text.description}
          icon={state.kind === 'network' ? 'offline' : 'alert'}
          onRetry={text.canRetry ? onRetry : undefined}
        />
      );
    }
    default:
      return null;
  }
}

export function SearchResult(props: SearchResultProps) {
  return (
    <section className="result" aria-label="Search result">
      <SearchResultContent {...props} />
    </section>
  );
}
