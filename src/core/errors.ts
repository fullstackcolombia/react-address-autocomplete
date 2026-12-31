export type AddressAutocompleteErrorCode =
  'network' | 'unauthorized' | 'rate-limited' | 'invalid-request' | 'invalid-response' | 'provider';

/**
 * Every failure raised by the library (AA-01); branch on `code`, not on the message.
 * Neither the message nor `cause` carries request URLs or credentials, so both are safe to log.
 */
export class AddressAutocompleteError extends Error {
  readonly code: AddressAutocompleteErrorCode;
  readonly cause?: unknown;

  constructor(code: AddressAutocompleteErrorCode, message: string, cause?: unknown) {
    super(message);
    this.name = 'AddressAutocompleteError';
    this.code = code;
    this.cause = cause;
  }
}
