import { useLocationRefresh } from '../hooks/useLocationRefresh.ts';
import type { RefreshFailed, RefreshSucceeded } from '../hooks/useLocationRefresh.ts';
import type { SavedLocation } from '../types/weather.ts';
import { unitsLabel } from '../utils/temperature.ts';
import { formatTime } from '../utils/time.ts';
import { ErrorMessage } from './ErrorMessage.tsx';
import { LoadingIndicator } from './LoadingIndicator.tsx';
import { RefreshIcon, TrashIcon } from './icons.tsx';
import { WeatherInfo } from './WeatherInfo.tsx';

interface SavedLocationCardProps {
  location: SavedLocation;
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
  onRefreshSucceeded: RefreshSucceeded;
  onRefreshFailed: RefreshFailed;
}

export function SavedLocationCard({
  location,
  onRefresh,
  onRemove,
  onRefreshSucceeded,
  onRefreshFailed,
}: SavedLocationCardProps) {
  useLocationRefresh(location, onRefreshSucceeded, onRefreshFailed);

  const { id, name, units, weather, status, error } = location;
  const isLoading = status === 'loading';
  // Includes the units: the same city can be saved once in °C and once in °F.
  const accessibleName = `${name}, ${unitsLabel(units)}`;

  return (
    <li className={`saved-card saved-card--${status}`} aria-busy={isLoading}>
      <div className="saved-card__actions">
        <button
          className="icon-button"
          type="button"
          aria-label={`Refresh ${accessibleName}`}
          disabled={isLoading}
          onClick={() => onRefresh(id)}
        >
          <RefreshIcon className={isLoading ? 'spin' : undefined} />
        </button>
        <button
          className="icon-button"
          type="button"
          aria-label={`Remove ${accessibleName}`}
          onClick={() => onRemove(id)}
        >
          <TrashIcon />
        </button>
      </div>

      <WeatherInfo name={name} units={units} weather={weather} />

      {weather && <p className="saved-card__updated">Updated at {formatTime(weather.fetchedAt)}</p>}
      {isLoading && <LoadingIndicator title="Updating..." variant="inline" />}
      {status === 'error' && error && <ErrorMessage title={error} variant="inline" />}
    </li>
  );
}
