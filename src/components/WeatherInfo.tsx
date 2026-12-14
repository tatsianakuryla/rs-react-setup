import type { CachedWeather, Units } from '../types/weather.ts';
import { formatTemperature } from '../utils/temperature.ts';
import { getWeatherCodeInfo } from '../utils/weatherCodes.ts';
import { WeatherIcon } from './WeatherIcon.tsx';

interface WeatherInfoProps {
  name: string;
  units: Units;
  weather?: CachedWeather;
  size?: 'large' | 'compact';
}

/** The weather block shared by the search card and saved cards. Knows nothing about either. */
export function WeatherInfo({ name, units, weather, size = 'compact' }: WeatherInfoProps) {
  const Heading = size === 'large' ? 'h2' : 'h3';
  const info = weather ? getWeatherCodeInfo(weather.code) : undefined;

  return (
    <div className={`weather-info weather-info--${size}`}>
      <div className="weather-info__text">
        <Heading className="weather-info__name">{name}</Heading>
        <p className="weather-info__temperature">
          {weather ? formatTemperature(weather.tempC, units) : '—'}
        </p>
        {info && <p className="weather-info__description">{info.description}</p>}
      </div>
      {info && (
        <WeatherIcon
          className="weather-info__icon"
          kind={info.icon}
          size={size === 'large' ? 140 : 48}
        />
      )}
    </div>
  );
}
