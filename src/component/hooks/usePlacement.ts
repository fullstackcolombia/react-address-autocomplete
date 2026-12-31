/**
 * Opens the popup upwards when it does not fit below the field (AA-07).
 * The result is written straight to the DOM, so measuring causes no extra render.
 */
import { useLayoutEffect, type RefObject } from 'react';

const MAX_HEIGHT = 320;
const MIN_HEIGHT = 132;
const GAP = 8;

export function usePlacement(
  root: RefObject<HTMLElement | null>,
  popup: RefObject<HTMLElement | null>,
  open: boolean,
  content: unknown,
) {
  useLayoutEffect(() => {
    const host = root.current;
    const panel = popup.current;
    if (!open || !host || !panel) return;
    const rect = host.getBoundingClientRect();
    const viewport = window.visualViewport?.height ?? window.innerHeight;
    const below = viewport - rect.bottom - GAP;
    const over = rect.top - GAP;
    // The list shrinks to fit, so its hidden part is added back to know the natural height.
    const list = panel.querySelector('ul');
    const hidden = list ? list.scrollHeight - list.clientHeight : 0;
    const wanted = Math.min(panel.scrollHeight + hidden, MAX_HEIGHT);
    const above = wanted > below && over > below;
    host.setAttribute('data-placement', above ? 'top' : 'bottom');
    const space = Math.max(MIN_HEIGHT, Math.floor(above ? over : below));
    host.style.setProperty('--raa-space', `${space}px`);
  }, [root, popup, open, content]);
}
