/**
 * Photon (OpenStreetMap), no key needed (AA-04).
 * The search already returns complete places, so `retrieve` does not use the network.
 */
import { AddressAutocompleteError } from '../errors';
import { abortError, requestJson } from '../http';
import { isRecord, record, requireArray, requireRecord, text } from '../json';
import type { AddressProvider, SearchContext, Suggestion } from '../types';
import { toPhotonAddress, toPhotonSuggestion } from './photon-address';

const NAME = 'photon';
const ENDPOINT = 'https://photon.komoot.io';
/** Languages of the public server; any other value is rejected with a 400. */
const LANGUAGES = new Set(['default', 'de', 'en', 'fr']);

function searchParams(query: string, ctx: SearchContext): URLSearchParams {
  const language = ctx.language.split('-')[0]?.toLowerCase() ?? '';
  const params = new URLSearchParams({
    q: query,
    limit: String(ctx.limit),
    lang: LANGUAGES.has(language) ? language : 'default',
  });
  if (ctx.near) {
    params.set('lat', String(ctx.near.lat));
    params.set('lon', String(ctx.near.lng));
  }
  for (const country of ctx.countries) params.append('countrycode', country.toUpperCase());
  return params;
}

/** Filters by country again, for self hosted servers that ignore `countrycode`. */
function toSuggestions(response: unknown, countries: string[]): Suggestion[] {
  const allowed = new Set(countries.map((country) => country.toUpperCase()));
  const unique = new Map<string, Suggestion>();
  for (const item of requireArray(requireRecord(response, NAME).features, NAME)) {
    const feature = requireRecord(item, NAME);
    const code = text(record(feature.properties).countrycode)?.toUpperCase() ?? '';
    if (allowed.size && !allowed.has(code)) continue;
    const suggestion = toPhotonSuggestion(feature);
    const key = `${suggestion.primary}|${suggestion.secondary}`;
    if (!unique.has(key)) unique.set(key, suggestion);
  }
  return [...unique.values()];
}

/**
 * Provider backed by Photon.
 * The public server is meant for light use and gives no availability guarantee.
 * @param options.endpoint Base URL of your own Photon server.
 */
export function photon(options: { endpoint?: string } = {}): AddressProvider {
  const base = (options.endpoint ?? ENDPOINT).replace(/\/+$/, '');

  return {
    name: NAME,
    attribution: {
      text: '© OpenStreetMap contributors',
      href: 'https://www.openstreetmap.org/copyright',
    },
    async suggest(query, ctx) {
      const url = `${base}/api/?${searchParams(query, ctx)}`;
      const response = await requestJson(url, { provider: NAME, signal: ctx.signal });
      return toSuggestions(response, ctx.countries).slice(0, ctx.limit);
    },
    async retrieve(suggestion, ctx) {
      if (ctx.signal.aborted) throw abortError();
      if (!isRecord(suggestion.data)) {
        throw new AddressAutocompleteError(
          'invalid-request',
          'The suggestion was not created by the photon provider.',
        );
      }
      return toPhotonAddress(suggestion.data);
    },
  };
}
