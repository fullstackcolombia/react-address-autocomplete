import { vi } from 'vitest';
import type { Address, AddressProvider, Suggestion } from '../src';

export const SUGGESTIONS: Suggestion[] = [
  { id: '1', primary: 'Carrera 7 #71-21', secondary: 'Bogotá, Colombia' },
  { id: '2', primary: 'Calle Mayor 10', secondary: 'Madrid, España' },
  { id: '3', primary: '10 Downing Street', secondary: 'London, United Kingdom' },
];

export function address(suggestion: Suggestion): Address {
  return {
    formatted: `${suggestion.primary}, ${suggestion.secondary}`,
    line1: suggestion.primary,
    street: null,
    houseNumber: null,
    neighborhood: null,
    city: 'Bogotá',
    region: null,
    regionCode: null,
    postalCode: '110231',
    country: null,
    countryCode: null,
    location: null,
    placeId: suggestion.id,
    provider: 'fake',
    raw: null,
  };
}

export function fakeProvider(overrides: Partial<AddressProvider> = {}) {
  const base = {
    name: 'fake',
    suggest: vi.fn<AddressProvider['suggest']>(async () => SUGGESTIONS),
    retrieve: vi.fn<AddressProvider['retrieve']>(async (item) => address(item)),
  };
  // Overrides are only inspected through the references the test already holds.
  return { ...base, ...overrides } as typeof base & Pick<AddressProvider, 'attribution'>;
}

/** A promise resolved by hand, to order responses. */
export function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
