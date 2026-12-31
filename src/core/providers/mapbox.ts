/**
 * Mapbox Search Box: `/suggest` while typing and `/retrieve` on selection (AA-03).
 * Both calls share the session token. Terms only allow temporary use of the results.
 */
import { requestJson } from '../http';
import { record, requireArray, requireRecord, requireText, text } from '../json';
import type { AddressProvider, SearchContext, Suggestion } from '../types';
import { toMapboxAddress } from './mapbox-address';

const NAME = 'mapbox';
const ENDPOINT = 'https://api.mapbox.com';
const DEFAULT_TYPES = ['address', 'street'];
const MAX_QUERY = 256;
const MAX_LIMIT = 10;

function suggestParams(query: string, ctx: SearchContext, types: string[]): URLSearchParams {
  const params = new URLSearchParams({
    // Cut by code points so a surrogate pair is never split.
    q: Array.from(query).slice(0, MAX_QUERY).join(''),
    limit: String(Math.min(Math.max(ctx.limit, 1), MAX_LIMIT)),
  });
  if (types.length) params.set('types', types.join(','));
  if (ctx.countries.length) params.set('country', ctx.countries.join(','));
  if (ctx.near) params.set('proximity', `${ctx.near.lng},${ctx.near.lat}`);
  return params;
}

function toSuggestions(response: unknown): Suggestion[] {
  const { suggestions } = requireRecord(response, NAME);
  return requireArray(suggestions, NAME).map((item) => {
    const suggestion = record(item);
    return {
      id: requireText(suggestion.mapbox_id, NAME),
      primary: requireText(suggestion.name, NAME),
      secondary: text(suggestion.place_formatted) ?? '',
    };
  });
}

/**
 * Provider backed by Mapbox Search Box.
 * @param options.types Feature types to search; addresses and streets by default.
 * @param options.endpoint Base URL that replaces `https://api.mapbox.com`.
 */
export function mapbox(options: {
  accessToken: string;
  types?: string[];
  endpoint?: string;
}): AddressProvider {
  const { accessToken, types = DEFAULT_TYPES, endpoint = ENDPOINT } = options;
  const base = `${endpoint.replace(/\/+$/, '')}/search/searchbox/v1`;

  function get(path: string, params: URLSearchParams, ctx: SearchContext): Promise<unknown> {
    if (ctx.language) params.set('language', ctx.language);
    params.set('session_token', ctx.sessionToken);
    params.set('access_token', accessToken);
    return requestJson(`${base}/${path}?${params}`, { provider: NAME, signal: ctx.signal });
  }

  return {
    name: NAME,
    // Model for Mapbox services shown without a map: docs.mapbox.com/help/how-mapbox-works/attribution/
    attribution: [
      { text: 'Powered by Mapbox', href: 'https://www.mapbox.com/' },
      { text: '© OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
    ],
    async suggest(query, ctx) {
      const response = await get('suggest', suggestParams(query, ctx, types), ctx);
      return toSuggestions(response).slice(0, ctx.limit);
    },
    async retrieve(suggestion, ctx) {
      const path = `retrieve/${encodeURIComponent(suggestion.id)}`;
      const response = await get(path, new URLSearchParams(), ctx);
      return toMapboxAddress(response, suggestion);
    },
  };
}
