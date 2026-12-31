// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AddressAutocomplete, type AddressAutocompleteHandle, type Address } from '../src';
import { click, input, options, popup, press, setup, status, type, useFakeTimers } from './dom';
import { address, deferred, fakeProvider, SUGGESTIONS } from './fake-provider';

useFakeTimers();

const FORMATTED = 'Carrera 7 #71-21, Bogotá, Colombia';

describe('selection and session', () => {
  it('fills the field and notifies once', async () => {
    const onChange = vi.fn();
    const onSelect = vi.fn();
    const { provider } = setup({ onChange, onSelect });
    await type('Carrera');
    onChange.mockClear();
    await click(options()[0]!);
    expect(input().value).toBe(FORMATTED);
    expect(onChange.mock.calls).toEqual([[FORMATTED]]);
    expect(onSelect.mock.calls).toEqual([[address(SUGGESTIONS[0]!)]]);
    expect(popup()).toBeNull();
    expect(provider.suggest).toHaveBeenCalledTimes(1);
  });

  it('shares one token per session and renews it after choosing or clearing', async () => {
    const { provider } = setup();
    await type('Carr');
    await type('Carrera');
    await click(options()[0]!);
    await type('Calle');
    await click(screen.getByLabelText('Clear address'));
    await type('Downing');
    const tokens = provider.suggest.mock.calls.map(([, ctx]) => ctx.sessionToken);
    expect(tokens[0]).toBe(tokens[1]);
    expect(provider.retrieve.mock.calls[0]![1].sessionToken).toBe(tokens[0]);
    expect(new Set(tokens).size).toBe(3);
  });

  it('does not create a token while rendering', () => {
    const spy = vi.spyOn(crypto, 'getRandomValues');
    setup({ defaultValue: 'Carrera 7' });
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('shows progress and ignores repeated choices', async () => {
    const pending = deferred<Address>();
    const provider = fakeProvider({ retrieve: vi.fn(() => pending.promise) });
    setup({ provider });
    await type('Carrera');
    await press('ArrowDown');
    const option = options()[0]!;
    await act(async () => {
      fireEvent.click(option);
      fireEvent.click(option);
    });
    expect(await press('Enter')).toBe(false);
    expect(status()).toBe('Loading address…');
    expect(provider.retrieve).toHaveBeenCalledTimes(1);
  });

  it('lets typing win over a pending retrieve', async () => {
    const pending = deferred<Address>();
    const onSelect = vi.fn();
    const provider = fakeProvider({ retrieve: vi.fn(() => pending.promise) });
    setup({ provider, onSelect });
    await type('Carrera');
    await click(options()[0]!);
    await type('Calle');
    await act(async () => pending.resolve(address(SUGGESTIONS[0]!)));
    expect(input().value).toBe('Calle');
    expect(onSelect).not.toHaveBeenCalled();
    expect(options()).toHaveLength(3);
  });

  it('keeps the text and retries after a failed retrieve', async () => {
    const onError = vi.fn();
    const onSelect = vi.fn();
    const { provider } = setup({ onError, onSelect });
    provider.retrieve.mockRejectedValueOnce(new Error('boom'));
    await type('Carrera');
    await click(options()[0]!);
    expect(input().value).toBe('Carrera');
    expect(status()).toBe('Could not load the address');
    expect(onError).toHaveBeenCalledTimes(1);
    await click(screen.getByText('Retry'));
    expect(onSelect).toHaveBeenCalledTimes(1);
    expect(input().value).toBe(FORMATTED);
  });

  it('clears, closes and focuses through the ref', async () => {
    const ref = createRef<AddressAutocompleteHandle>();
    const onChange = vi.fn();
    render(<AddressAutocomplete ref={ref} provider={fakeProvider()} onChange={onChange} />);
    act(() => ref.current!.focus());
    expect(document.activeElement).toBe(ref.current!.input);
    await type('Carrera');
    act(() => ref.current!.close());
    expect(popup()).toBeNull();
    act(() => ref.current!.clear());
    expect(input().value).toBe('');
    expect(onChange).toHaveBeenLastCalledWith('');
  });
});

describe('forms', () => {
  it('submits, validates and resets as a native field', async () => {
    const { container } = render(
      <form>
        <AddressAutocomplete
          provider={fakeProvider()}
          id="a"
          name="address"
          placeholder="Where?"
          defaultValue="Initial"
          required
          invalid
          aria-describedby="hint"
        />
      </form>,
    );
    const form = container.querySelector('form')!;
    const field = input();
    expect(field.id).toBe('a');
    expect(field.required).toBe(true);
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(field.getAttribute('aria-describedby')).toBe('hint');
    expect(field.getAttribute('autocomplete')).toBe('raa-no-autofill');
    expect(field.getAttribute('spellcheck')).toBe('false');
    await type('Carrera');
    await click(options()[0]!);
    expect(new FormData(form).get('address')).toBe(FORMATTED);
    act(() => form.reset());
    expect(input().value).toBe('Initial');
  });

  it('blurs only when focus leaves the whole component', async () => {
    const onBlur = vi.fn((event: { target: HTMLInputElement }) => event.target.name);
    render(
      <>
        <AddressAutocomplete provider={fakeProvider()} name="address" onBlur={onBlur} />
        <button>next</button>
      </>,
    );
    act(() => input().focus());
    await type('Carrera');
    act(() => screen.getByLabelText('Clear address').focus());
    expect(onBlur).not.toHaveBeenCalled();
    expect(options()).toHaveLength(3);
    act(() => screen.getByText('next').focus());
    expect(onBlur).toHaveReturnedWith('address');
    expect(popup()).toBeNull();
  });

  it.each([{ disabled: true }, { readOnly: true }])('offers no clear button when %o', (props) => {
    setup({ defaultValue: 'Calle 1', ...props });
    expect(screen.queryByLabelText('Clear address')).toBeNull();
  });
});
