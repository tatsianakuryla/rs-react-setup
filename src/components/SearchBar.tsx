import { useId, useState } from 'react';
import type { SearchParams, Units } from '../types/weather';
import { SearchIcon } from './icons';
import { UnitsSelector } from './UnitsSelector';

interface SearchBarProps {
  isSearching: boolean;
  onSearch: (params: SearchParams) => void;
}

/**
 * Owns the form state (query and units): nobody else needs it before submit.
 * On submit the values are handed to the parent and frozen in the search state.
 */
export function SearchBar({ isSearching, onSearch }: SearchBarProps) {
  const [query, setQuery] = useState('');
  const [units, setUnits] = useState<Units>('metric');
  const inputId = useId();

  const trimmedQuery = query.trim();
  const canSubmit = trimmedQuery !== '' && !isSearching;

  return (
    <search className="search">
      <form
        className="search-bar"
        aria-label="City search"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSubmit) {
            onSearch({ query: trimmedQuery, units });
          }
        }}
      >
        <div className="search-bar__field">
          <SearchIcon className="search-bar__icon" />
          <label className="visually-hidden" htmlFor={inputId}>
            City
          </label>
          <input
            id={inputId}
            className="search-bar__input"
            type="text"
            placeholder="Search for a city…"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <div className="search-bar__actions">
          <UnitsSelector value={units} onChange={setUnits} />
          <button className="button button--primary" type="submit" disabled={!canSubmit}>
            {isSearching ? 'Searching...' : 'Search'}
          </button>
        </div>
      </form>
    </search>
  );
}
