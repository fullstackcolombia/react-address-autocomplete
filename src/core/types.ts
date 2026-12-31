/**
 * Public data model shared by the component and every address provider (AA-01).
 * Anything a provider cannot supply is `null`, never an empty string or `undefined`.
 */

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface Address {
  /** Full line, ready to display. */
  formatted: string;
  /** Street and number in the order used by the country. */
  line1: string;
  street: string | null;
  houseNumber: string | null;
  neighborhood: string | null;
  city: string | null;
  /** State, department or province. */
  region: string | null;
  regionCode: string | null;
  postalCode: string | null;
  country: string | null;
  /** ISO 3166-1 alpha-2, upper case. */
  countryCode: string | null;
  location: Coordinates | null;
  /** Identifier of the place inside the provider. */
  placeId: string | null;
  provider: string;
  /** Untouched provider response. */
  raw: unknown;
}

export interface Suggestion {
  id: string;
  primary: string;
  secondary: string;
  /** Private to the provider that created the suggestion. */
  data?: unknown;
}

export interface SearchContext {
  signal: AbortSignal;
  /** Same value for every `suggest` and the final `retrieve` of one search. */
  sessionToken: string;
  /** BCP 47 tag. */
  language: string;
  /** ISO 3166-1 alpha-2 codes; empty means worldwide. */
  countries: string[];
  /** Results close to this point are ranked first. */
  near: Coordinates | null;
  limit: number;
}

/** One credit, optionally linked. */
export interface Attribution {
  text: string;
  href?: string;
}

export interface AddressProvider {
  name: string;
  /** Credit that the provider's terms ask to show next to the results. */
  attribution?: Attribution | Attribution[];
  suggest(query: string, ctx: SearchContext): Promise<Suggestion[]>;
  retrieve(suggestion: Suggestion, ctx: SearchContext): Promise<Address>;
}
