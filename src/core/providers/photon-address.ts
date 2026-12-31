/** Maps a Photon GeoJSON feature to `Suggestion` and `Address` (AA-04). */
import { coordinates, joinParts, streetLine } from '../address';
import { invalidResponse, record, text, type JsonRecord } from '../json';
import type { Address, Suggestion } from '../types';

export function toPhotonAddress(feature: JsonRecord): Address {
  const properties = record(feature.properties);
  const read = (key: string) => text(properties[key]);
  const name = read('name');
  // Street results carry their own name in `name` and have no `street`.
  const street = read('street') ?? (read('type') === 'street' ? name : null);
  const houseNumber = read('housenumber');
  const countryCode = read('countrycode')?.toUpperCase() ?? null;
  const line = streetLine(street, houseNumber, countryCode);
  const city = read('city');
  const region = read('state');
  const postalCode = read('postcode');
  const country = read('country');
  const line1 = line ?? name ?? city ?? region ?? country;
  if (!line1) throw invalidResponse('photon');
  const point = record(feature.geometry).coordinates;
  const [lng, lat] = Array.isArray(point) ? point : [];
  const { osm_type: osmType, osm_id: osmId } = properties;

  return {
    formatted: joinParts(name, line, postalCode, city, region, country) || line1,
    line1,
    street,
    houseNumber,
    neighborhood: read('locality') ?? read('district'),
    city,
    region,
    regionCode: null,
    postalCode,
    country,
    countryCode,
    location: coordinates(lat, lng),
    placeId: typeof osmId === 'number' ? `${text(osmType) ?? ''}${osmId}` : null,
    provider: 'photon',
    raw: feature,
  };
}

export function toPhotonSuggestion(feature: JsonRecord): Suggestion {
  const address = toPhotonAddress(feature);
  // Named places (shops, buildings) show the name first and the street below.
  const primary = text(record(feature.properties).name) ?? address.line1;
  const secondary = joinParts(
    address.line1 === primary ? null : address.line1,
    address.city === primary ? null : address.city,
    address.region,
    address.country,
  );
  return { id: address.placeId ?? `${primary}|${secondary}`, primary, secondary, data: feature };
}
