import { describe, expect, it } from 'vitest';
import { AddressAutocompleteError, createProvider, type AddressProvider } from '../src';
import { context } from './helpers';

const local: AddressProvider = {
  name: 'local',
  suggest: async () => [{ id: '1', primary: 'Calle 10 #5-51', secondary: 'Cali' }],
  retrieve: async () => {
    throw new Error('unused');
  },
};

describe('createProvider', () => {
  it('returns a valid provider untouched', async () => {
    expect(createProvider(local)).toBe(local);
    await expect(local.suggest('ca', context())).resolves.toHaveLength(1);
  });

  it.each([
    [null, 'object'],
    [{ ...local, name: ' ' }, '"name"'],
    [{ ...local, suggest: undefined }, '"suggest"'],
    [{ ...local, retrieve: 'x' }, '"retrieve"'],
  ])('rejects %j', (provider, message) => {
    const create = () => createProvider(provider as unknown as AddressProvider);
    expect(create).toThrow(message);
    expect(create).toThrow(AddressAutocompleteError);
  });
});
