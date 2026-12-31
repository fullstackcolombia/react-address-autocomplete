import { afterEach, describe, expect, it, vi } from 'vitest';
import { googlePlaces } from '../src/core/providers/google';
import { call, context, failure, mockFetch } from './helpers';

afterEach(() => vi.unstubAllGlobals());

const component = (type: string, longText: string, shortText = longText) => ({
  longText,
  shortText,
  types: [type, 'political'],
});

const prediction = (placeId: string) => ({
  placePrediction: {
    placeId,
    text: { text: 'Cra. 7 #71-21, Bogotá' },
    structuredFormat: {
      mainText: { text: 'Cra. 7 #71-21' },
      secondaryText: { text: 'Bogotá, Colombia' },
    },
  },
});

const SAMPLES = [
  {
    code: 'CO',
    formattedAddress: 'Cra. 7 #71-21, Bogotá, Colombia',
    components: [
      component('route', 'Carrera 7', 'Cra. 7'),
      component('street_number', '71-21'),
      component('neighborhood', 'Chapinero'),
      component('locality', 'Bogotá'),
      component('administrative_area_level_1', 'Bogotá'),
      component('country', 'Colombia', 'CO'),
    ],
    expected: { line1: 'Cra. 7 #71-21', city: 'Bogotá', regionCode: null, postalCode: null },
  },
  {
    code: 'US',
    formattedAddress: '10 Main St, Springfield, IL 62701, USA',
    components: [
      component('street_number', '10'),
      component('route', 'Main Street', 'Main St'),
      component('locality', 'Springfield'),
      component('administrative_area_level_1', 'Illinois', 'IL'),
      component('postal_code', '62701'),
      component('country', 'United States', 'US'),
    ],
    expected: {
      line1: '10 Main Street',
      city: 'Springfield',
      regionCode: 'IL',
      postalCode: '62701',
    },
  },
  {
    code: 'GB',
    formattedAddress: '10 Downing St, London SW1A 2AA, UK',
    components: [
      component('street_number', '10'),
      component('route', 'Downing Street'),
      component('postal_town', 'London'),
      component('administrative_area_level_1', 'England'),
      component('postal_code', 'SW1A 2AA'),
      component('country', 'United Kingdom', 'GB'),
    ],
    expected: {
      line1: '10 Downing Street',
      city: 'London',
      regionCode: null,
      postalCode: 'SW1A 2AA',
    },
  },
  {
    code: 'ES',
    formattedAddress: 'C. Mayor, 10, Centro, 28013 Madrid, España',
    components: [
      component('street_number', '10'),
      component('route', 'Calle Mayor', 'C. Mayor'),
      component('locality', 'Madrid'),
      component('administrative_area_level_1', 'Comunidad de Madrid', 'MD'),
      component('postal_code', '28013'),
      component('country', 'España', 'ES'),
    ],
    expected: { line1: 'Calle Mayor 10', city: 'Madrid', regionCode: 'MD', postalCode: '28013' },
  },
];

describe('googlePlaces', () => {
  it.each(SAMPLES)('builds a complete address for $code', async (sample) => {
    const mock = mockFetch(
      { suggestions: [prediction('abc')] },
      {
        id: 'abc',
        formattedAddress: sample.formattedAddress,
        addressComponents: sample.components,
        location: { latitude: 4.65, longitude: -74.05 },
      },
    );
    const provider = googlePlaces({ apiKey: 'KEY' });
    const ctx = context();
    const [suggestion] = await provider.suggest('10', ctx);
    const address = await provider.retrieve(suggestion!, ctx);

    expect(address).toMatchObject({
      ...sample.expected,
      countryCode: sample.code,
      location: { lat: 4.65, lng: -74.05 },
      placeId: 'abc',
      provider: 'google',
    });
    expect(Object.values(address)).not.toContain(undefined);
    expect(Object.values(address)).not.toContain('');
    expect((call(mock, 0).body as { sessionToken: string }).sessionToken).toBe(ctx.sessionToken);
    expect(call(mock, 1).url.searchParams.get('sessionToken')).toBe(ctx.sessionToken);
    expect(call(mock, 1).headers['X-Goog-FieldMask']).toBe(
      'id,formattedAddress,addressComponents,location',
    );
  });

  it('sends the documented request and trims to the limit', async () => {
    const mock = mockFetch({ suggestions: [prediction('a'), prediction('b')] });
    const provider = googlePlaces({ apiKey: 'KEY', types: ['street_address'] });
    const result = await provider.suggest(
      'Cra 7',
      context({ language: 'es', countries: ['CO', 'GB'], near: { lat: 4.6, lng: -74 }, limit: 1 }),
    );

    expect(result).toEqual([{ id: 'a', primary: 'Cra. 7 #71-21', secondary: 'Bogotá, Colombia' }]);
    const request = call(mock);
    expect(request.href).toBe('https://places.googleapis.com/v1/places:autocomplete');
    expect(request.method).toBe('POST');
    expect(request.headers['X-Goog-Api-Key']).toBe('KEY');
    expect(request.body).toMatchObject({
      input: 'Cra 7',
      languageCode: 'es',
      includedRegionCodes: ['co', 'uk'],
      includedPrimaryTypes: ['street_address'],
      locationBias: { circle: { center: { latitude: 4.6, longitude: -74 }, radius: 50000 } },
    });
  });

  it('returns an empty list when Google omits suggestions', async () => {
    mockFetch({});
    await expect(googlePlaces({ apiKey: 'KEY' }).suggest('zz', context())).resolves.toEqual([]);
  });

  it('rejects an unexpected shape', async () => {
    mockFetch({ suggestions: 'nope' }, { id: 'a' });
    const provider = googlePlaces({ apiKey: 'KEY' });
    expect((await failure(provider.suggest('a', context()))).code).toBe('invalid-response');
    const suggestion = { id: 'a', primary: 'a', secondary: '' };
    expect((await failure(provider.retrieve(suggestion, context()))).code).toBe('invalid-response');
  });

  it('enforces the limits of the API', async () => {
    expect(() => googlePlaces({ apiKey: 'K', types: Array(6).fill('route') })).toThrow(/5 types/);
    const countries = Array<string>(16).fill('CO');
    const provider = googlePlaces({ apiKey: 'K' });
    expect((await failure(provider.suggest('a', context({ countries })))).code).toBe(
      'invalid-request',
    );
  });

  it('asks for the Google Maps attribution', () => {
    expect(googlePlaces({ apiKey: 'K' }).attribution).toEqual({ text: 'Google Maps' });
  });
});
