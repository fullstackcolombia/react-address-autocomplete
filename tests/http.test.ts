import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestJson } from '../src/core/http';
import { createSessionToken } from '../src/core/session';
import { failure, mockFetch } from './helpers';

const SECRET_URL = 'https://example.test/search?access_token=SECRET';
const get = (signal = new AbortController().signal) =>
  requestJson(SECRET_URL, { provider: 'demo', signal });

const respond = (status: number, body = '{}') =>
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body, { status })));

const serialized = (error: Error & { cause?: unknown }) =>
  JSON.stringify([error.message, error.cause, error.stack]);

afterEach(() => vi.unstubAllGlobals());

describe('requestJson', () => {
  it('returns the parsed body', async () => {
    mockFetch({ ok: true });
    await expect(get()).resolves.toEqual({ ok: true });
  });

  it.each([
    [401, 'unauthorized'],
    [403, 'unauthorized'],
    [429, 'rate-limited'],
    [400, 'invalid-request'],
    [404, 'invalid-request'],
    [500, 'provider'],
    [503, 'provider'],
  ])('maps status %i to %s', async (status, code) => {
    respond(status, 'not json');
    expect((await failure(get())).code).toBe(code);
  });

  it('treats a Google 400 for an invalid key as unauthorized', async () => {
    respond(400, JSON.stringify({ error: { details: [{ reason: 'API_KEY_INVALID' }] } }));
    expect((await failure(get())).code).toBe('unauthorized');
  });

  it('reports a network failure without leaking the URL', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError(`failed ${SECRET_URL}`)));
    const error = await failure(get());
    expect(error.code).toBe('network');
    expect(serialized(error)).not.toContain('SECRET');
  });

  it('reports invalid JSON', async () => {
    respond(200, '<html>SECRET</html>');
    const error = await failure(get());
    expect(error.code).toBe('invalid-response');
    expect(serialized(error)).not.toContain('SECRET');
  });

  it('rethrows a cancellation as AbortError', async () => {
    const controller = new AbortController();
    vi.stubGlobal(
      'fetch',
      vi.fn(() => {
        controller.abort('superseded');
        return Promise.reject(new Error('superseded'));
      }),
    );
    await expect(get(controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });

  it('does not send a request that was already cancelled', async () => {
    const mock = mockFetch();
    const controller = new AbortController();
    controller.abort();
    await expect(get(controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(mock).not.toHaveBeenCalled();
  });

  it('rethrows a cancellation that happens while reading the body', async () => {
    const controller = new AbortController();
    const response = new Response('{}');
    vi.spyOn(response, 'json').mockImplementation(async () => {
      controller.abort();
      return {};
    });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
    await expect(get(controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
  });
});

describe('createSessionToken', () => {
  it('creates unique UUIDv4 values without crypto.randomUUID', () => {
    const real = globalThis.crypto;
    vi.stubGlobal('crypto', { getRandomValues: real.getRandomValues.bind(real) });
    const tokens = Array.from({ length: 50 }, createSessionToken);
    expect(new Set(tokens).size).toBe(50);
    for (const token of tokens) {
      expect(token).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
    }
  });
});
