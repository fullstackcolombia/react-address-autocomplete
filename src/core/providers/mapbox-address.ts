/** Maps a Mapbox Search Box `/retrieve` response to `Address` (AA-03). */
import { coordinates, joinParts, streetLine } from '../address';
import { record, requireArray, requireRecord, text } from '../json';
import type { Address, Suggestion } from '../types';

export function toMapboxAddress(response: unknown, suggestion: Suggestion): Address {
  const features = requireArray(requireRecord(response, 'mapbox').features, 'mapbox');
  const feature = requireRecord(features[0], 'mapbox');
  const properties = requireRecord(feature.properties, 'mapbox');
  const context = record(properties.context);
  const part = (key: string) => record(context[key]);
  const address = part('address');
  const country = part('country');
  const region = part('region');

  const name = text(properties.name) ?? suggestion.primary;
  const type = text(properties.feature_type);
  const street =
    text(address.street_name) ?? text(part('street').name) ?? (type === 'street' ? name : null);
  const houseNumber = text(address.address_number);
  const countryCode = text(country.country_code)?.toUpperCase() ?? null;
  // Mapbox already writes the line in local order, so it wins over rebuilding it, except in
  // Colombia: it answers "Carrera 7 71-38" without the "#" of the plate.
  const plate = countryCode === 'CO' && houseNumber ? streetLine(street, houseNumber, 'CO') : null;
  const readyLine = plate ?? (type === 'address' ? name : text(address.name));
  const city = text(part('place').name);
  const locality = text(part('locality').name);
  // GeoJSON order is longitude, latitude.
  const point = record(feature.geometry).coordinates;
  const [lng, lat] = Array.isArray(point) ? point : [];

  return {
    formatted: text(properties.full_address) ?? joinParts(name, text(properties.place_formatted)),
    line1: readyLine ?? streetLine(street, houseNumber, countryCode) ?? name,
    street,
    houseNumber,
    neighborhood: text(part('neighborhood').name) ?? (city ? locality : null),
    city: city ?? locality,
    region: text(region.name),
    regionCode: text(region.region_code),
    postalCode: text(part('postcode').name),
    country: text(country.name),
    countryCode,
    location: coordinates(lat, lng),
    placeId: text(properties.mapbox_id) ?? suggestion.id,
    provider: 'mapbox',
    raw: response,
  };
}
