/**
 * Search and selection state machine (AA-06, AA-07). Only explicit calls reach the provider,
 * and a response is applied only while its own signal is alive.
 */
import { useMemo, useRef, useState, type RefObject } from 'react';
import { AddressAutocompleteError } from '../../core/errors';
import type { Address, AddressProvider, Coordinates, SearchContext } from '../../core/types';
import type { Suggestion } from '../../core/types';
import { useRequestSlot } from './useRequestSlot';

export interface SearchOptions {
  provider: AddressProvider;
  countries: string[];
  near: Coordinates | null;
  language: string;
  minLength: number;
  debounce: number;
  limit: number;
  transformQuery?: (text: string) => string;
  onError?: (error: AddressAutocompleteError) => void;
  /** Whether the field still shows the text that was typed. */
  isCurrent: (text: string) => boolean;
  onAddress: (address: Address) => void;
}

export interface SearchState {
  open: boolean;
  phase: 'idle' | 'loading' | 'ready' | 'retrieving' | 'error';
  items: Suggestion[];
  /** Text that produced `items`. */
  itemsText: string;
  /** Suggestion whose details failed; `null` when the search itself failed. */
  failed: Suggestion | null;
  active: number;
}

const IDLE: SearchState = {
  open: false,
  phase: 'idle',
  items: [],
  itemsText: '',
  failed: null,
  active: -1,
};

const isAbort = (error: unknown) => (error as { name?: unknown } | null)?.name === 'AbortError';

export function useSearch(options: RefObject<SearchOptions>) {
  const slot = useRequestSlot();
  const [state, setState] = useState(IDLE);
  const retrieving = useRef(false);

  const actions = useMemo(() => {
    const patch = (changes: Partial<SearchState>) =>
      setState((previous) => ({ ...previous, ...changes }));

    const context = (signal: AbortSignal): SearchContext => {
      const { language, countries, near, limit } = options.current;
      return { signal, sessionToken: slot.token(), language, countries, near, limit };
    };

    function reset() {
      slot.cancel();
      retrieving.current = false;
      setState(IDLE);
    }

    function fail(error: unknown, failed: Suggestion | null) {
      if (isAbort(error)) return reset();
      patch({ open: true, phase: 'error', failed, active: -1, ...(failed ? {} : { items: [] }) });
      options.current.onError?.(
        error instanceof AddressAutocompleteError
          ? error
          : new AddressAutocompleteError('provider', 'The address provider failed.', error),
      );
    }

    async function run(text: string) {
      if (!options.current.isCurrent(text)) return reset();
      const signal = slot.start();
      try {
        const { provider, transformQuery, limit } = options.current;
        const query = transformQuery ? transformQuery(text.trim()) : text.trim();
        const items = await provider.suggest(query, context(signal));
        if (signal.aborted) return;
        patch({ phase: 'ready', items: items.slice(0, limit), itemsText: text, active: -1 });
      } catch (error) {
        if (!signal.aborted) fail(error, null);
      }
    }

    async function select(suggestion: Suggestion) {
      // A double click or a repeated Enter must not ask twice.
      if (retrieving.current) return;
      retrieving.current = true;
      const signal = slot.start();
      patch({ open: true, phase: 'retrieving', failed: null, active: -1 });
      let address: Address;
      try {
        address = await options.current.provider.retrieve(suggestion, context(signal));
        if (signal.aborted) return;
      } catch (error) {
        if (signal.aborted) return;
        retrieving.current = false;
        return fail(error, suggestion);
      }
      slot.endSession();
      reset();
      // Outside the `try`: errors thrown by the host callbacks are not provider failures.
      options.current.onAddress(address);
    }

    return {
      reset,
      select,
      /** Called for text typed by the user, never for programmatic changes. */
      search(text: string) {
        retrieving.current = false;
        const { minLength, debounce } = options.current;
        if (text.trim() === '') slot.endSession();
        if (text.trim() === '' || text.trim().length < minLength) return reset();
        slot.schedule(() => void run(text), debounce);
        patch({ open: true, phase: 'loading', failed: null, active: -1 });
      },
      retry(text: string, failed: Suggestion | null) {
        if (failed) return void select(failed);
        patch({ phase: 'loading' });
        void run(text);
      },
      close() {
        slot.cancel();
        retrieving.current = false;
        setState((previous) => ({
          ...previous,
          open: false,
          active: -1,
          phase: previous.phase === 'error' ? 'error' : previous.items.length ? 'ready' : 'idle',
        }));
      },
      /** Shows the previous results again when they still belong to `text`. */
      reopen(text: string) {
        setState((previous) =>
          previous.items.length && previous.itemsText === text
            ? { ...previous, open: true }
            : previous,
        );
      },
      setActive(active: number) {
        patch({ active });
      },
      /** Forgets the billing session, for a cleared field or another provider. */
      endSession: () => slot.endSession(),
    };
  }, [options, slot]);

  return { state, ...actions };
}

export type Search = ReturnType<typeof useSearch>;
