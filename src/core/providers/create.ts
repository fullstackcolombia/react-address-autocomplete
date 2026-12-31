/** Validation of user supplied providers, such as a proxy to your own backend (AA-05). */
import { AddressAutocompleteError } from '../errors';
import { isRecord, text } from '../json';
import type { AddressProvider } from '../types';

function problem(provider: unknown): string | null {
  if (!isRecord(provider)) return 'it must be an object';
  if (!text(provider.name)) return '"name" must be a non-empty string';
  if (typeof provider.suggest !== 'function') return '"suggest" must be a function';
  if (typeof provider.retrieve !== 'function') return '"retrieve" must be a function';
  return null;
}

/**
 * Checks and types a custom provider.
 * @returns the same object, so class instances keep their methods and state.
 * @throws {AddressAutocompleteError} with code `invalid-request` when a member is missing.
 */
export function createProvider(provider: AddressProvider): AddressProvider {
  const reason = problem(provider);
  if (reason) {
    throw new AddressAutocompleteError('invalid-request', `Invalid address provider: ${reason}.`);
  }
  return provider;
}
