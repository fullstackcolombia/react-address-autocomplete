/**
 * Connects the text value, the search machine and the focus of the component (AA-06 to AA-10).
 */
import { useEffect, useImperativeHandle, useRef, type FocusEvent, type ForwardedRef } from 'react';
import type { Address } from '../../core/types';
import type { AddressAutocompleteHandle, AddressAutocompleteProps } from '../types';
import { useLatest } from './useLatest';
import { useSearch, type SearchOptions } from './useSearch';
import { useTextValue } from './useTextValue';

/** Parents may reformat what was typed (upper case, trim); that is not an outside change. */
const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export function useAutocomplete(
  props: AddressAutocompleteProps,
  ref: ForwardedRef<AddressAutocompleteHandle>,
) {
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useTextValue(
    input,
    props.value,
    props.defaultValue ?? '',
    props.onChange,
  );
  const shown = useLatest(text);
  const expected = useRef(text);
  const locked = Boolean(props.disabled || props.readOnly);

  const options = useLatest<SearchOptions>({
    provider: props.provider,
    countries: props.countries ?? [],
    near: props.near ?? null,
    language: props.language ?? props.locale ?? 'en',
    minLength: props.minLength ?? 3,
    debounce: props.debounce ?? 250,
    limit: props.limit ?? 5,
    transformQuery: props.transformQuery,
    onError: props.onError,
    isCurrent: (typed) => sameText(typed, shown.current),
    onAddress(address: Address) {
      expected.current = address.formatted;
      setText(address.formatted);
      props.onSelect?.(address);
    },
  });
  const search = useSearch(options);
  const { reset, close, endSession } = search;

  useEffect(() => {
    if (sameText(text, expected.current)) return;
    expected.current = text;
    if (text === '') endSession();
    reset();
  }, [text, reset, endSession]);

  // Also runs on unmount, so nothing stays pending.
  useEffect(
    () => () => {
      reset();
      endSession();
    },
    [props.provider.name, locked, reset, endSession],
  );

  /** Also searches during IME composition: Android keyboards compose every single word. */
  function type(value: string) {
    expected.current = value;
    setText(value);
    if (!locked) search.search(value);
  }

  function clear() {
    reset();
    endSession();
    expected.current = '';
    if (shown.current !== '') setText('');
  }

  useImperativeHandle(ref, () => ({
    focus: () => input.current?.focus(),
    clear,
    close,
    get input() {
      return input.current;
    },
  }));

  /** Closes and reports the blur only when focus leaves the whole component. */
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget)) return;
    close();
    // Form libraries read `target.name`, even if focus left from a button.
    const fromInput = Object.assign(Object.create(event) as FocusEvent<HTMLInputElement>, {
      target: input.current,
      currentTarget: input.current,
    });
    props.onBlur?.(fromInput);
  }

  return { input, text, locked, search, type, clear, onBlur };
}
