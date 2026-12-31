/** Keys of the ARIA 1.2 combobox pattern and IME composition (AA-08). */
import { useRef, type KeyboardEvent, type RefObject } from 'react';
import type { Search } from './useSearch';

interface KeyboardOptions {
  search: Search;
  text: string;
  popup: RefObject<HTMLDivElement | null>;
  locked: boolean;
}

export function useKeyboard({ search, text, popup, locked }: KeyboardOptions) {
  const composing = useRef(false);
  const { state } = search;
  const count = state.open && state.phase !== 'retrieving' ? state.items.length : 0;

  function move(event: KeyboardEvent, index: number) {
    event.preventDefault();
    search.setActive(index);
  }

  function arrow(event: KeyboardEvent, step: 1 | -1) {
    if (!state.open) {
      if (locked || !state.items.length || state.itemsText !== text) return;
      event.preventDefault();
      search.reopen(text);
    } else if (count) {
      const from = state.active < 0 && step < 0 ? 0 : state.active;
      move(event, (from + step + count) % count);
    }
  }

  function enter(event: KeyboardEvent) {
    const chosen = count ? state.items[state.active] : undefined;
    if (chosen) {
      event.preventDefault();
      void search.select(chosen);
    } else if (state.open && state.phase === 'retrieving') {
      // The form must not be submitted with a half chosen address.
      event.preventDefault();
    } else if (state.open) {
      search.close();
    }
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const { key } = event;
    if (key === 'ArrowDown') arrow(event, 1);
    else if (key === 'ArrowUp') arrow(event, -1);
    else if (key === 'Enter') enter(event);
    else if ((key === 'Home' || key === 'End') && count && state.active >= 0) {
      move(event, key === 'Home' ? 0 : count - 1);
    } else if (key === 'Tab' && state.open) {
      // With a link or a retry button in the popup, Tab has to be able to reach it.
      if (!popup.current?.querySelector('a[href], button')) search.close();
    }
  }

  return { composing, onKeyDown };
}
