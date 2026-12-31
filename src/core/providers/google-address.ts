/** Maps a Google Places (New) place resource to `Address` (AA-02). */
import { coordinates, streetLine } from '../address';
import { record, requireArray, requireText, text, type JsonRecord } from '../json';
import type { Address, Suggestion } from '../types';

type Component = { long: string | null; short: string | null };

/** First component matching any of the types, in the order of preference given. */
function finder(components: JsonRecord[]): (...types: string[]) => Component {
  return (...types) => {
    for (const type of types) {
      const found = components.find(
        (component) => Array.isArray(component.types) && component.types.includes(type),
      );
      if (found) return { long: text(found.longText), short: text(found.shortText) };
    }
    return { long: null, short: null };
  };
}

export function toGoogleAddress(place: JsonRecord, suggestion: Suggestion): Address {
  const formatted = requireText(place.formattedAddress, 'google');
  const find = finder(requireArray(place.addressComponents, 'google').map(record));
  const street = find('route').long;
  const houseNumber = find('street_number').long;
  const region = find('administrative_area_level_1');
  const country = find('country');
  const countryCode = country.short?.toUpperCase() ?? null;
  const firstSegment = formatted.split(',')[0]?.trim() ?? formatted;
  // Colombian results often arrive already assembled with the plate; keep Google's wording.
  const readyLine = countryCode === 'CO' && firstSegment.includes('#') ? firstSegment : null;
  const location = record(place.location);

  return {
    formatted,
    line1: readyLine ?? streetLine(street, houseNumber, countryCode) ?? suggestion.primary,
    street,
    houseNumber,
    neighborhood: find('neighborhood', 'sublocality_level_1', 'sublocality').long,
    // British addresses use `postal_town`; some municipalities only have level 2.
    city: find('locality', 'postal_town', 'administrative_area_level_2').long,
    region: region.long,
    // Outside a few countries the short name is just the long one, not a code.
    regionCode: region.short && /^[A-Z0-9]{1,3}$/.test(region.short) ? region.short : null,
    postalCode: find('postal_code').long,
    country: country.long,
    countryCode,
    location: coordinates(location.latitude, location.longitude),
    placeId: text(place.id) ?? suggestion.id,
    provider: 'google',
    raw: place,
  };
}
