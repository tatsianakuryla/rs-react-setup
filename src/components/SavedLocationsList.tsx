import { useId } from 'react';
import type { RefreshFailed, RefreshSucceeded } from '../hooks/useLocationRefresh.ts';
import type { SavedLocation } from '../types/weather.ts';
import { BookmarkIcon } from './icons.tsx';
import { SavedLocationCard } from './SavedLocationCard.tsx';

interface SavedLocationsListProps {
  locations: SavedLocation[];
  onRefresh: (id: string) => void;
  onRemove: (id: string) => void;
  onRefreshSucceeded: RefreshSucceeded;
  onRefreshFailed: RefreshFailed;
}

export function SavedLocationsList({ locations, ...handlers }: SavedLocationsListProps) {
  const headingId = useId();
  const count = locations.length;

  return (
    <section className="saved" aria-labelledby={headingId}>
      <div className="saved__header">
        <h2 className="saved__title" id={headingId}>
          Saved locations
        </h2>
        <p className="saved__count">
          {count} {count === 1 ? 'location' : 'locations'}
        </p>
      </div>

      {count === 0 ? (
        <div className="saved__empty">
          <BookmarkIcon width={28} height={28} />
          <p className="saved__empty-title">No saved locations yet</p>
          <p className="saved__empty-text">Search for a city and save it to see it here.</p>
        </div>
      ) : (
        <ul className="saved__grid" aria-labelledby={headingId}>
          {locations.map((location) => (
            <SavedLocationCard key={location.id} location={location} {...handlers} />
          ))}
        </ul>
      )}
    </section>
  );
}
