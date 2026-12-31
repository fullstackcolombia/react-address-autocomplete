import { afterEach, describe, expect, it, vi } from 'vitest';
import { photon } from '../src/core/providers/photon';
import { call, context, failure, mockFetch } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const feature = (osmId: number, properties: Record<string, unknown>) => ({
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-74.056, 4.654] },
  properties: { osm_type: 'N', osm_id: osmId, type: 'house', ...properties },
});

const place = (code: string, street: string, housenumber: string, city: string) => ({
  street,
  housenumber,
  city,
  state: 'State',
  country: 'Country',
  postcode: '110231',
  countrycode: code,
});

const search = async (features: unknown[], overrides = {}) => {
  const mock = mockFetch({ type: 'FeatureCollection', features });
  const provider = photon();
  const suggestions = await provider.suggest('query', context(overrides));
  return { mock, provider, suggestions };
};

describe('photon', () => {
  it.each([
    ['CO', 'Avenida Carrera 7', '71-21', 'Bogotá', 'Avenida Carrera 7 #71-21'],
    ['US', 'Main Street', '10', 'Springfield', '10 Main Street'],
    ['GB', 'Downing Street', '10', 'London', '10 Downing Street'],
    ['ES', 'Calle Mayor', '10', 'Madrid', 'Calle Mayor 10'],
  ])('builds a %s address without a second request', async (code, street, number, city, line1) => {
    const { mock, provider, suggestions } = await search([
      feature(1, place(code, street, number, city)),
    ]);
    const address = await provider.retrieve(suggestions[0]!, context());

    expect(suggestions[0]).toMatchObject({ id: 'N1', primary: line1 });
    expect(address).toMatchObject({
      line1,
      street,
      houseNumber: number,
      city,
      neighborhood: null,
      countryCode: code,
      location: { lat: 4.654, lng: -74.056 },
      placeId: 'N1',
      provider: 'photon',
    });
    expect(mock).toHaveBeenCalledTimes(1);
  });

  it('shows the name first and the street below for named places', async () => {
    const { suggestions } = await search([
      feature(1, { ...place('CO', 'Carrera 7', '71-21', 'Bogotá'), name: 'Café' }),
    ]);
    expect(suggestions[0]).toMatchObject({
      primary: 'Café',
      secondary: 'Carrera 7 #71-21, Bogotá, State, Country',
    });
  });

  it('removes identical results', async () => {
    const same = place('CO', 'Carrera 7', '71-21', 'Bogotá');
    const { suggestions } = await search([feature(1, same), feature(2, same)]);
    expect(suggestions.map(({ id }) => id)).toEqual(['N1']);
  });

  it('sends country, proximity and an encoded query, and filters by country', async () => {
    const mock = mockFetch({
      features: [
        feature(1, place('CO', 'Carrera 7', '1', 'Bogotá')),
        feature(2, place('VE', 'Carrera 7', '1', 'Mérida')),
      ],
    });
    const result = await photon({ endpoint: 'https://geo.example.test/' }).suggest(
      'Cra 7 # 71-21 Bogota',
      context({ countries: ['CO', 'es'], near: { lat: 4.6, lng: -74 }, language: 'es-CO' }),
    );
    const { url, href } = call(mock);
    expect(result.map(({ id }) => id)).toEqual(['N1']);
    expect(href.startsWith('https://geo.example.test/api/?')).toBe(true);
    expect(href).toContain('%23');
    expect(url.searchParams.get('q')).toBe('Cra 7 # 71-21 Bogota');
    expect(url.searchParams.getAll('countrycode')).toEqual(['CO', 'ES']);
    expect(url.searchParams.get('lat')).toBe('4.6');
    expect(url.searchParams.get('lon')).toBe('-74');
    expect(url.searchParams.get('lang')).toBe('default');
  });

  it('keeps a supported language', async () => {
    const { mock } = await search([], { language: 'fr-FR' });
    expect(call(mock).url.searchParams.get('lang')).toBe('fr');
  });

  it('rejects an unexpected shape and foreign suggestions', async () => {
    mockFetch({ message: 'x' });
    const provider = photon();
    expect((await failure(provider.suggest('x', context()))).code).toBe('invalid-response');
    const foreign = { id: 'x', primary: 'x', secondary: '' };
    expect((await failure(provider.retrieve(foreign, context()))).code).toBe('invalid-request');
  });

  it('credits OpenStreetMap', () => {
    expect(photon().attribution).toMatchObject({ href: 'https://www.openstreetmap.org/copyright' });
  });
});
