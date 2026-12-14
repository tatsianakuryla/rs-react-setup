import type { CachedWeather, Units } from '../types/weather.ts';
import { formatTime } from '../utils/time.ts';
import { BookmarkIcon, CheckIcon } from './icons.tsx';
import { WeatherInfo } from './WeatherInfo.tsx';

interface SearchWeatherCardProps {
  name: string;
  units: Units;
  weather: CachedWeather;
  isSaved: boolean;
  onSave: () => void;
}

export function SearchWeatherCard({
  name,
  units,
  weather,
  isSaved,
  onSave,
}: SearchWeatherCardProps) {
  return (
    <article className="current" aria-label={`Current weather in ${name}`}>
      <p className="current__eyebrow">Current weather</p>
      <WeatherInfo name={name} units={units} weather={weather} size="large" />
      <div className="current__footer">
        <p className="current__updated">Updated at {formatTime(weather.fetchedAt)}</p>
        <button className="button button--save" type="button" onClick={onSave} disabled={isSaved}>
          {isSaved ? <CheckIcon /> : <BookmarkIcon />}
          {isSaved ? 'Location saved' : 'Save location'}
        </button>
      </div>
    </article>
  );
}
