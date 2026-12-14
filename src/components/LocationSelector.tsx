import { useId } from 'react';
import type { GeoLocation } from '../types/weather.ts';
import { buildLocationName } from '../utils/locationName.ts';

interface LocationSelectorProps {
  matches: GeoLocation[];
  onSelect: (location: GeoLocation) => void;
}

/** Shown when geocoding returns several places: the user picks one instead of a silent guess. */
export function LocationSelector({ matches, onSelect }: LocationSelectorProps) {
  const headingId = useId();

  return (
    <div className="selector">
      <h2 className="selector__title" id={headingId}>
        Select a location
      </h2>
      <ul className="selector__list" aria-labelledby={headingId}>
        {matches.map((match) => (
          <li key={match.id}>
            <button className="selector__option" type="button" onClick={() => onSelect(match)}>
              {buildLocationName(match)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
