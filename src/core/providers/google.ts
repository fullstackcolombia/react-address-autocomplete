/**
 * Google Places API (New) over REST, without the Maps JavaScript SDK (AA-02).
 * The session token is sent with every call so a whole search is billed as one session.
 */
import { AddressAutocompleteError } from '../errors';
import { requestJson } from '../http';
import { record, requireArray, requireRecord, requireText, text } from '../json';
import type { AddressProvider, SearchContext, Suggestion } from '../types';
import { toGoogleAddress } from './google-address';

const NAME = 'google';
const ENDPOINT = 'https://places.googleapis.com';
const SUGGEST_FIELDS =
  'suggestions.placePrediction.placeId,suggestions.placePrediction.text.text,suggestions.placePrediction.structuredFormat';
const DETAIL_FIELDS = 'id,formattedAddress,addressComponents,location';
const MAX_TYPES = 5;
const MAX_COUNTRIES = 15;
/** Largest radius accepted by `locationBias.circle`, in metres. */
const BIAS_RADIUS = 50_000;

function assertMax(values: string[], max: number, label: string): void {
  if (values.length > max) {
    throw new AddressAutocompleteError(
      'invalid-request',
      `Google Places accepts at most ${max} ${label}.`,
    );
  }
}

/** Google filters by ccTLD, which differs from ISO 3166 for the United Kingdom. */
function regionCode(country: string): string {
  const code = country.toLowerCase();
  return code === 'gb' ? 'uk' : code;
}

function suggestBody(input: string, ctx: SearchContext, types: string[]) {
  assertMax(ctx.countries, MAX_COUNTRIES, 'countries');
  const { near } = ctx;
  return {
    input,
    sessionToken: ctx.sessionToken,
    languageCode: ctx.language || undefined,
    includedRegionCodes: ctx.countries.length ? ctx.countries.map(regionCode) : undefined,
    includedPrimaryTypes: types.length ? types : undefined,
    locationBias: near
      ? { circle: { center: { latitude: near.lat, longitude: near.lng }, radius: BIAS_RADIUS } }
      : undefined,
  };
}

function toSuggestions(response: unknown): Suggestion[] {
  // Google omits `suggestions` altogether when nothing matches.
  const { suggestions = [] } = requireRecord(response, NAME);
  return requireArray(suggestions, NAME).map((item) => {
    const prediction = requireRecord(record(item).placePrediction, NAME);
    const format = record(prediction.structuredFormat);
    const primary = text(record(format.mainText).text) ?? text(record(prediction.text).text);
    return {
      id: requireText(prediction.placeId, NAME),
      primary: requireText(primary, NAME),
      secondary: text(record(format.secondaryText).text) ?? '',
    };
  });
}

/**
 * Provider backed by Google Places API (New).
 * The key is visible in the browser: restrict it by referrer or point `endpoint` to your proxy.
 * @param options.types Up to 5 primary types used to filter suggestions.
 * @param options.endpoint Base URL that replaces `https://places.googleapis.com`.
 */
export function googlePlaces(options: {
  apiKey: string;
  types?: string[];
  endpoint?: string;
}): AddressProvider {
  const { apiKey, types = [], endpoint = ENDPOINT } = options;
  assertMax(types, MAX_TYPES, 'types');
  const base = `${endpoint.replace(/\/+$/, '')}/v1`;

  return {
    name: NAME,
    attribution: { text: 'Google Maps' },
    async suggest(query, ctx) {
      const response = await requestJson(`${base}/places:autocomplete`, {
        provider: NAME,
        signal: ctx.signal,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask': SUGGEST_FIELDS,
        },
        body: suggestBody(query, ctx, types),
      });
      return toSuggestions(response).slice(0, ctx.limit);
    },
    async retrieve(suggestion, ctx) {
      const params = new URLSearchParams({ sessionToken: ctx.sessionToken });
      if (ctx.language) params.set('languageCode', ctx.language);
      const url = `${base}/places/${encodeURIComponent(suggestion.id)}?${params}`;
      const response = await requestJson(url, {
        provider: NAME,
        signal: ctx.signal,
        headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': DETAIL_FIELDS },
      });
      return toGoogleAddress(requireRecord(response, NAME), suggestion);
    },
  };
}
