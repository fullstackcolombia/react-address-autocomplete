import { afterEach, describe, expect, it, vi } from 'vitest';
import { mapbox } from '../src/core/providers/mapbox';
import { call, context, failure, mockFetch } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const SAMPLES = [
  // As the live service answers: without the "#" of the plate.
  ['CO', 'Carrera 7 71-21', 'Carrera 7', '71-21', 'Bogotá', 'DC', '110231'],
  ['US', '10 Main Street', 'Main Street', '10', 'Springfield', 'IL', '62701'],
  ['GB', '10 Downing Street', 'Downing Street', '10', 'London', 'ENG', 'SW1A 2AA'],
  ['ES', 'Calle Mayor 10', 'Calle Mayor', '10', 'Madrid', 'MD', '28013'],
] as const;

const suggestion = { mapbox_id: 'dXJuOm1ieA', name: 'n', place_formatted: 'City, Country' };

describe('mapbox', () => {
  it.each(SAMPLES)(
    'builds a complete address for %s',
    async (code, name, street, number, city, region, postcode) => {
      const mock = mockFetch(
        { suggestions: [{ ...suggestion, name }] },
        {
          type: 'FeatureCollection',
          features: [
            {
              type: 'Feature',
              geometry: { type: 'Point', coordinates: [-74.05, 4.65] },
              properties: {
                name,
                mapbox_id: suggestion.mapbox_id,
                feature_type: 'address',
                full_address: `${name}, ${city}`,
                context: {
                  country: { name: 'Country', country_code: code.toLowerCase() },
                  region: { name: 'Region', region_code: region },
                  postcode: { name: postcode },
                  place: { name: city },
                  neighborhood: { name: 'Centre' },
                  address: { name, address_number: number, street_name: street },
                },
              },
            },
          ],
        },
      );
      const provider = mapbox({ accessToken: 'TOKEN' });
      const ctx = context();
      const [first] = await provider.suggest(name, ctx);
      const address = await provider.retrieve(first!, ctx);

      expect(address).toMatchObject({
        line1: code === 'CO' ? 'Carrera 7 #71-21' : name,
        street,
        houseNumber: number,
        neighborhood: 'Centre',
        city,
        regionCode: region,
        postalCode: postcode,
        countryCode: code,
        location: { lat: 4.65, lng: -74.05 },
        provider: 'mapbox',
      });
      expect(call(mock, 0).url.searchParams.get('session_token')).toBe(ctx.sessionToken);
      expect(call(mock, 1).url.searchParams.get('session_token')).toBe(ctx.sessionToken);
      expect(call(mock, 1).url.pathname).toBe('/search/searchbox/v1/retrieve/dXJuOm1ieA');
    },
  );

  it('encodes the query and sends proximity as lng,lat', async () => {
    const mock = mockFetch({ suggestions: [] });
    await mapbox({ accessToken: 'TOKEN' }).suggest(
      'Cra 7 # 71-21',
      context({ countries: ['CO', 'US'], near: { lat: 4.6, lng: -74 }, limit: 50 }),
    );
    const { url, href } = call(mock);
    expect(href).toContain('q=Cra+7+%23+71-21');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      q: 'Cra 7 # 71-21',
      proximity: '-74,4.6',
      country: 'CO,US',
      types: 'address,street',
      limit: '10',
      language: 'en',
      access_token: 'TOKEN',
    });
  });

  it('cuts long queries to 256 characters', async () => {
    const mock = mockFetch({ suggestions: [] });
    await mapbox({ accessToken: 'T' }).suggest('a'.repeat(300), context());
    expect(call(mock).url.searchParams.get('q')).toHaveLength(256);
  });

  it('uses null for what is missing', async () => {
    mockFetch({ features: [{ properties: { name: 'Bogotá', feature_type: 'place' } }] });
    const address = await mapbox({ accessToken: 'T' }).retrieve(
      { id: 'x', primary: 'Bogotá', secondary: '' },
      context(),
    );
    expect(address).toMatchObject({
      line1: 'Bogotá',
      street: null,
      city: null,
      countryCode: null,
      location: null,
    });
  });

  it('rejects an unexpected shape', async () => {
    mockFetch({ features: [] }, {});
    const provider = mapbox({ accessToken: 'T' });
    const item = { id: 'x', primary: 'x', secondary: '' };
    expect((await failure(provider.retrieve(item, context()))).code).toBe('invalid-response');
    expect((await failure(provider.suggest('x', context()))).code).toBe('invalid-response');
  });
});
