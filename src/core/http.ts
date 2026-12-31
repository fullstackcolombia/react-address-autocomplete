/**
 * JSON over `fetch` with cancellation and error classification (AA-01).
 * Original errors and URLs are never attached: they can contain the API key or access token.
 */
import { AddressAutocompleteError, type AddressAutocompleteErrorCode } from './errors';
import { record } from './json';

export interface JsonRequest {
  /** Provider name, used in error messages. */
  provider: string;
  signal: AbortSignal;
  method?: 'GET' | 'POST';
  headers?: Record<string, string>;
  body?: unknown;
}

export function abortError(): DOMException {
  return new DOMException('The operation was aborted.', 'AbortError');
}

function isCancellation(error: unknown, signal: AbortSignal): boolean {
  return signal.aborted || record(error).name === 'AbortError';
}

/** Machine readable reasons of a Google style error body; free text is left out on purpose. */
async function errorReasons(response: Response): Promise<string[]> {
  try {
    const details = record(record(await response.json()).error).details;
    if (!Array.isArray(details)) return [];
    return details
      .map((detail) => record(detail).reason)
      .filter((reason): reason is string => typeof reason === 'string' && /^[A-Z_]+$/.test(reason));
  } catch {
    return [];
  }
}

function codeFor(status: number, reasons: string[]): AddressAutocompleteErrorCode {
  // Google answers 400, not 401, to a key that does not exist.
  if (status === 401 || status === 403 || reasons.includes('API_KEY_INVALID'))
    return 'unauthorized';
  if (status === 429) return 'rate-limited';
  return status >= 400 && status < 500 ? 'invalid-request' : 'provider';
}

async function send(url: string, request: JsonRequest): Promise<Response> {
  const { signal, method = 'GET', headers, body } = request;
  try {
    return await fetch(url, {
      signal,
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (error) {
    if (isCancellation(error, signal)) throw abortError();
    throw new AddressAutocompleteError('network', `Could not reach ${request.provider}.`);
  }
}

/**
 * Performs a request and returns the parsed JSON body.
 * @throws {AddressAutocompleteError} on any failure.
 * @throws {DOMException} named `AbortError` when `signal` is aborted.
 */
export async function requestJson(url: string, request: JsonRequest): Promise<unknown> {
  const { provider, signal } = request;
  if (signal.aborted) throw abortError();
  const response = await send(url, request);
  if (!response.ok) {
    const reasons = await errorReasons(response);
    if (signal.aborted) throw abortError();
    const { status } = response;
    throw new AddressAutocompleteError(
      codeFor(status, reasons),
      `${provider} request failed with status ${status}.`,
      { status, reasons },
    );
  }
  try {
    const data: unknown = await response.json();
    if (signal.aborted) throw abortError();
    return data;
  } catch (error) {
    if (isCancellation(error, signal)) throw abortError();
    throw new AddressAutocompleteError(
      'invalid-response',
      `${provider} did not return valid JSON.`,
    );
  }
}
