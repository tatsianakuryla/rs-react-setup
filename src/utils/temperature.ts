import type { Units } from '../types/weather.ts';

export function fahrenheitToCelsius(fahrenheit: number): number {
  return ((fahrenheit - 32) * 5) / 9;
}

export function celsiusToFahrenheit(celsius: number): number {
  return (celsius * 9) / 5 + 32;
}

/** Converts a value received from the API (in `units`) to Celsius for storage. */
export function toCelsius(value: number, units: Units): number {
  return units === 'imperial' ? fahrenheitToCelsius(value) : value;
}

/** Rounds only at display time, so no precision is lost in storage. */
export function formatTemperature(tempC: number, units: Units): string {
  if (units === 'imperial') {
    return `${Math.round(celsiusToFahrenheit(tempC))}°F`;
  }
  return `${Math.round(tempC)}°C`;
}

export function unitsLabel(units: Units): string {
  return units === 'imperial' ? 'Fahrenheit' : 'Celsius';
}
