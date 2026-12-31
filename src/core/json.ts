/** Narrowing helpers for untrusted provider responses (AA-01). */
import { AddressAutocompleteError } from './errors';

export type JsonRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** The value as a record, or an empty one, so optional branches can be read safely. */
export function record(value: unknown): JsonRecord {
  return isRecord(value) ? value : {};
}

/** A trimmed non-empty string, or `null`. */
export function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

/** Fails with `invalid-response` when a mandatory part of a response is missing. */
export function invalidResponse(provider: string): AddressAutocompleteError {
  return new AddressAutocompleteError(
    'invalid-response',
    `${provider} returned an unexpected response.`,
  );
}

export function requireRecord(value: unknown, provider: string): JsonRecord {
  if (!isRecord(value)) throw invalidResponse(provider);
  return value;
}

export function requireArray(value: unknown, provider: string): unknown[] {
  if (!Array.isArray(value)) throw invalidResponse(provider);
  return value;
}

export function requireText(value: unknown, provider: string): string {
  const result = text(value);
  if (result === null) throw invalidResponse(provider);
  return result;
}
