/** Floating panel: status messages, suggestions and attribution (AA-07, AA-11). */
import type { RefObject } from 'react';
import type { Search } from '../hooks/useSearch';
import { resultCount, type Labels } from '../labels';
import type { AddressAutocompleteProps } from '../types';
import { Credits } from './Credits';
import { Options } from './Options';

interface PopupProps {
  popup: RefObject<HTMLDivElement | null>;
  field: AddressAutocompleteProps;
  listId: string;
  labels: Labels;
  search: Search;
  text: string;
}

/** The suggestions on screen; empty while the popup only shows a message. */
export function visibleItems({ state }: Search) {
  return state.open && (state.phase === 'ready' || state.phase === 'loading') ? state.items : [];
}

/** Text of the live region. */
export function announcement(search: Search, labels: Labels): string {
  const { open, phase, items, failed } = search.state;
  if (!open || phase === 'loading' || phase === 'idle') return '';
  if (phase === 'retrieving') return labels.retrieving;
  if (phase === 'error') return failed ? labels.retrieveError : labels.searchError;
  return items.length ? resultCount(labels, items.length) : labels.noResults;
}

function message({ state }: Search, labels: Labels): string | null {
  if (state.phase === 'loading') return state.items.length ? null : labels.searching;
  if (state.phase === 'retrieving') return labels.retrieving;
  if (state.phase === 'error') return state.failed ? labels.retrieveError : labels.searchError;
  return state.items.length ? null : labels.noResults;
}

export function Popup({ popup, field, listId, labels, search, text }: PopupProps) {
  const { state } = search;
  const items = visibleItems(search);
  const status = message(search, labels);
  const { attribution } = field.provider;
  return (
    <div ref={popup} className="raa-popup" onMouseDown={(event) => event.preventDefault()}>
      {status && (
        <div className="raa-status" data-phase={state.phase}>
          <span>{status}</span>
          {state.phase === 'error' && (
            <button
              type="button"
              className="raa-retry"
              onClick={(event) => {
                // The button disappears, so the focus goes back to the input first.
                event.currentTarget.closest('.raa-root')?.querySelector('input')?.focus();
                search.retry(text, state.failed);
              }}
            >
              {labels.retry}
            </button>
          )}
        </div>
      )}
      {items.length > 0 && (
        <Options
          id={listId}
          label={labels.suggestions}
          items={items}
          active={state.active}
          query={text}
          render={field.renderSuggestion}
          onActive={search.setActive}
          onChoose={(suggestion) => void search.select(suggestion)}
        />
      )}
      {items.length > 0 && attribution && field.showAttribution !== false && (
        <Credits items={[attribution].flat()} />
      )}
    </div>
  );
}
