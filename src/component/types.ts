/** Public types of `<AddressAutocomplete>` (AA-06 to AA-11). */
import type { CSSProperties, FocusEventHandler, ReactNode } from 'react';
import type { AddressAutocompleteError } from '../core/errors';
import type { Address, AddressProvider, Coordinates, Suggestion } from '../core/types';
import type { Labels, Locale } from './labels';

export interface AddressAutocompleteProps {
  /**
   * Source of suggestions. It may be created inline: a provider is only treated as a different
   * one, discarding the current search, when its `name` changes. The latest instance is always
   * the one that gets called.
   */
  provider: AddressProvider;
  /** Text of the field (controlled). Changing it never searches or opens the list. */
  value?: string;
  defaultValue?: string;
  onChange?: (text: string) => void;
  onSelect?: (address: Address) => void;
  onError?: (error: AddressAutocompleteError) => void;
  /** ISO 3166-1 alpha-2 codes. */
  countries?: string[];
  near?: Coordinates;
  /** BCP 47 tag sent to the provider; defaults to `locale`. */
  language?: string;
  minLength?: number;
  /** Milliseconds of silence before searching. */
  debounce?: number;
  limit?: number;
  /** Changes the query sent to the provider, not the text of the field. */
  transformQuery?: (text: string) => string;
  /** Replaces the content of an option; the `<li role="option">` stays. */
  renderSuggestion?: (suggestion: Suggestion, state: { active: boolean }) => ReactNode;
  /**
   * Credit required by the provider terms. Set it to `false` only if you show the same
   * attribution somewhere else.
   */
  showAttribution?: boolean;
  theme?: 'light' | 'dark' | 'auto';
  locale?: Locale;
  labels?: Partial<Labels>;
  disabled?: boolean;
  readOnly?: boolean;
  required?: boolean;
  invalid?: boolean;
  id?: string;
  name?: string;
  placeholder?: string;
  autoFocus?: boolean;
  'aria-label'?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  /** Fires when focus leaves the whole component; `target` is always the input. */
  onBlur?: FocusEventHandler<HTMLInputElement>;
  className?: string;
  style?: CSSProperties;
}

export interface AddressAutocompleteHandle {
  focus(): void;
  /** Empties the field and starts a new billing session. */
  clear(): void;
  close(): void;
  readonly input: HTMLInputElement | null;
}
