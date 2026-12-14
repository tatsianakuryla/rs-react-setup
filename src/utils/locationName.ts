import type { GeoLocation } from '../types/weather.ts';

/**
 * "City, Region, Country". The region (admin1) is added only when it differs from the other
 * parts, so "Madrid, Madrid, Spain" becomes "Madrid, Spain" while
 * "Springfield, Illinois, United States" keeps the region that tells two Springfields apart.
 */
export function buildLocationName(location: Pick<GeoLocation, 'name' | 'admin1' | 'country'>) {
  const { name, admin1, country } = location;
  const parts = [name];
  if (admin1 && admin1 !== name && admin1 !== country) {
    parts.push(admin1);
  }
  if (country && country !== name) {
    parts.push(country);
  }
  return parts.join(', ');
}
