export type WeatherIconKind =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'thunderstorm'
  | 'unknown';

interface WeatherCodeInfo {
  description: string;
  icon: WeatherIconKind;
}

/** WMO weather interpretation codes used by Open-Meteo. */
const WEATHER_CODES: Record<number, WeatherCodeInfo> = {
  0: { description: 'Clear sky', icon: 'clear' },
  1: { description: 'Mainly clear', icon: 'clear' },
  2: { description: 'Partly cloudy', icon: 'partly-cloudy' },
  3: { description: 'Overcast', icon: 'cloudy' },
  45: { description: 'Fog', icon: 'fog' },
  48: { description: 'Rime fog', icon: 'fog' },
  51: { description: 'Light drizzle', icon: 'drizzle' },
  53: { description: 'Drizzle', icon: 'drizzle' },
  55: { description: 'Dense drizzle', icon: 'drizzle' },
  56: { description: 'Freezing drizzle', icon: 'drizzle' },
  57: { description: 'Dense freezing drizzle', icon: 'drizzle' },
  61: { description: 'Light rain', icon: 'rain' },
  63: { description: 'Rain', icon: 'rain' },
  65: { description: 'Heavy rain', icon: 'rain' },
  66: { description: 'Freezing rain', icon: 'rain' },
  67: { description: 'Heavy freezing rain', icon: 'rain' },
  71: { description: 'Light snow', icon: 'snow' },
  73: { description: 'Snow', icon: 'snow' },
  75: { description: 'Heavy snow', icon: 'snow' },
  77: { description: 'Snow grains', icon: 'snow' },
  80: { description: 'Light showers', icon: 'rain' },
  81: { description: 'Showers', icon: 'rain' },
  82: { description: 'Heavy showers', icon: 'rain' },
  85: { description: 'Light snow showers', icon: 'snow' },
  86: { description: 'Snow showers', icon: 'snow' },
  95: { description: 'Thunderstorm', icon: 'thunderstorm' },
  96: { description: 'Thunderstorm with hail', icon: 'thunderstorm' },
  99: { description: 'Thunderstorm with heavy hail', icon: 'thunderstorm' },
};

const UNKNOWN: WeatherCodeInfo = { description: 'Unknown conditions', icon: 'unknown' };

export function getWeatherCodeInfo(code: number): WeatherCodeInfo {
  return Object.hasOwn(WEATHER_CODES, code) ? WEATHER_CODES[code] : UNKNOWN;
}
