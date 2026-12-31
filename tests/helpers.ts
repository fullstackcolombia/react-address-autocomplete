import { vi } from 'vitest';
import { AddressAutocompleteError } from '../src/core/errors';
import type { SearchContext } from '../src/core/types';

export function context(overrides: Partial<SearchContext> = {}): SearchContext {
  return {
    signal: new AbortController().signal,
    sessionToken: '11111111-2222-4333-8444-555555555555',
    language: 'en',
    countries: [],
    near: null,
    limit: 5,
    ...overrides,
  };
}

/** Replaces `fetch` with one that answers the given bodies in order. */
export function mockFetch(...bodies: unknown[]) {
  const mock = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
  for (const body of bodies) mock.mockResolvedValueOnce(new Response(JSON.stringify(body)));
  vi.stubGlobal('fetch', mock);
  return mock;
}

export function call(mock: ReturnType<typeof mockFetch>, index = 0) {
  const [url, init] = mock.mock.calls[index]!;
  return {
    url: new URL(url),
    href: url,
    method: init.method,
    headers: (init.headers ?? {}) as Record<string, string>,
    body: typeof init.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined,
  };
}

export async function failure(promise: Promise<unknown>): Promise<AddressAutocompleteError> {
  const error: unknown = await promise.then(
    () => null,
    (reason: unknown) => reason,
  );
  if (!(error instanceof AddressAutocompleteError)) throw new Error(`Unexpected: ${String(error)}`);
  return error;
}
