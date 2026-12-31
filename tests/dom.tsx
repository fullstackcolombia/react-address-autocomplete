/** Helpers for the component tests; they need fake timers. */
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';
import { AddressAutocomplete, type AddressAutocompleteProps } from '../src';
import { fakeProvider } from './fake-provider';

export function useFakeTimers() {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });
}

export function setup(props: Partial<AddressAutocompleteProps> = {}) {
  const provider = fakeProvider();
  const view = render(<AddressAutocomplete provider={provider} aria-label="Address" {...props} />);
  return { provider, ...view };
}

export const input = () => screen.getByRole<HTMLInputElement>('combobox');
export const options = () => screen.queryAllByRole('option');
export const status = () => screen.getByRole('status').textContent;
export const popup = () => document.querySelector('.raa-popup');

export async function wait(ms = 250) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

export async function type(text: string, ms = 250) {
  fireEvent.change(input(), { target: { value: text } });
  await wait(ms);
}

export async function press(key: string, extra: object = {}) {
  let allowed = true;
  await act(async () => {
    allowed = fireEvent.keyDown(input(), { key, ...extra });
  });
  return allowed;
}

export async function click(element: Element) {
  await act(async () => {
    fireEvent.click(element);
  });
}
