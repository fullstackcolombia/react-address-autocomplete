/** Country aware assembly of address lines shared by the providers (AA-02 to AA-04). */
import type { Coordinates } from './types';

/** Countries that write the house number before the street name. */
const NUMBER_FIRST = new Set([
  'US',
  'GB',
  'CA',
  'AU',
  'NZ',
  'IE',
  'FR',
  'IN',
  'ZA',
  'PH',
  'SG',
  'HK',
  'LU',
]);

/** Street and number in local order; `null` when there is no street. */
export function streetLine(
  street: string | null,
  houseNumber: string | null,
  countryCode: string | null,
): string | null {
  if (!street) return null;
  if (!houseNumber) return street;
  // Colombian plates are written "Carrera 7 #71-21".
  if (countryCode === 'CO') return `${street} #${houseNumber.replace(/^#\s*/, '')}`;
  return countryCode && NUMBER_FIRST.has(countryCode)
    ? `${houseNumber} ${street}`
    : `${street} ${houseNumber}`;
}

/** Comma separated list of the parts that exist, without repetitions. */
export function joinParts(...parts: (string | null)[]): string {
  return [...new Set(parts.filter((part): part is string => Boolean(part)))].join(', ');
}

export function coordinates(lat: unknown, lng: unknown): Coordinates | null {
  return Number.isFinite(lat) && Number.isFinite(lng)
    ? { lat: lat as number, lng: lng as number }
    : null;
}
