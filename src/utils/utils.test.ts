import { buildLocationName } from './locationName.ts';
import {
  celsiusToFahrenheit,
  fahrenheitToCelsius,
  formatTemperature,
  toCelsius,
  unitsLabel,
} from './temperature.ts';
import { formatTime } from './time.ts';
import { getWeatherCodeInfo } from './weatherCodes.ts';

describe('temperature', () => {
  it('converts between Celsius and Fahrenheit', () => {
    expect(fahrenheitToCelsius(212)).toBe(100);
    expect(celsiusToFahrenheit(0)).toBe(32);
    expect(fahrenheitToCelsius(celsiusToFahrenheit(18.3))).toBeCloseTo(18.3);
  });

  it('normalizes API values to Celsius depending on the requested units', () => {
    expect(toCelsius(64.4, 'imperial')).toBeCloseTo(18);
    expect(toCelsius(18, 'metric')).toBe(18);
  });

  it('rounds only when formatting for display', () => {
    expect(formatTemperature(18.3, 'metric')).toBe('18°C');
    expect(formatTemperature(18.3, 'imperial')).toBe('65°F');
    expect(formatTemperature(-0.6, 'metric')).toBe('-1°C');
  });

  it('names units for accessible labels', () => {
    expect(unitsLabel('metric')).toBe('Celsius');
    expect(unitsLabel('imperial')).toBe('Fahrenheit');
  });
});

describe('buildLocationName', () => {
  it('adds the region when it tells places apart', () => {
    expect(
      buildLocationName({ name: 'Springfield', admin1: 'Illinois', country: 'United States' }),
    ).toBe('Springfield, Illinois, United States');
  });

  it('skips a region that repeats the city or the country', () => {
    expect(buildLocationName({ name: 'Madrid', admin1: 'Madrid', country: 'Spain' })).toBe(
      'Madrid, Spain',
    );
    expect(buildLocationName({ name: 'Monaco', admin1: 'Monaco', country: 'Monaco' })).toBe(
      'Monaco',
    );
  });

  it('works without region and country', () => {
    expect(buildLocationName({ name: 'Nowhere' })).toBe('Nowhere');
  });
});

describe('getWeatherCodeInfo', () => {
  it('describes known WMO codes with a matching icon', () => {
    expect(getWeatherCodeInfo(0)).toEqual({ description: 'Clear sky', icon: 'clear' });
    expect(getWeatherCodeInfo(2)).toEqual({ description: 'Partly cloudy', icon: 'partly-cloudy' });
    expect(getWeatherCodeInfo(63).icon).toBe('rain');
    expect(getWeatherCodeInfo(75).icon).toBe('snow');
    expect(getWeatherCodeInfo(95).icon).toBe('thunderstorm');
  });

  it('falls back for unknown codes', () => {
    expect(getWeatherCodeInfo(42)).toEqual({ description: 'Unknown conditions', icon: 'unknown' });
  });
});

describe('formatTime', () => {
  const timestamp = Date.UTC(2026, 0, 1, 10, 30);

  it('uses 24-hour HH:MM in the test time zone (UTC)', () => {
    expect(formatTime(timestamp)).toBe('10:30');
    expect(formatTime(Date.UTC(2026, 0, 1, 22, 5))).toBe('22:05');
  });

  it('converts to the given time zone, including summer time', () => {
    expect(formatTime(timestamp, 'Asia/Tokyo')).toBe('19:30');
    expect(formatTime(timestamp, 'Europe/Madrid')).toBe('11:30');
    expect(formatTime(Date.UTC(2026, 6, 1, 10, 30), 'Europe/Madrid')).toBe('12:30');
  });
});
