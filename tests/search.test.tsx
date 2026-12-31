// @vitest-environment jsdom
import { act, fireEvent, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { AddressAutocomplete, AddressAutocompleteError, type Suggestion } from '../src';
import { input, options, popup, press, setup, status, type, useFakeTimers, wait } from './dom';
import { deferred, fakeProvider, SUGGESTIONS } from './fake-provider';

useFakeTimers();

const signalOf = (provider: ReturnType<typeof fakeProvider>, call = 0) =>
  provider.suggest.mock.calls[call]![1].signal;

/** A provider whose searches stay pending until the test answers them. */
function slowProvider() {
  const pending: ReturnType<typeof deferred<Suggestion[]>>[] = [];
  const provider = fakeProvider({
    suggest: vi.fn(() => {
      pending.push(deferred<Suggestion[]>());
      return pending[pending.length - 1]!.promise;
    }),
  });
  return { provider, pending };
}

describe('searching', () => {
  it('sends a single request for fast typing', async () => {
    const { provider } = setup({ countries: ['CO'], language: 'es' });
    await type('Car', 100);
    await type('Carr', 100);
    await type('Carre');
    expect(provider.suggest).toHaveBeenCalledTimes(1);
    expect(provider.suggest.mock.calls[0]).toMatchObject([
      'Carre',
      { countries: ['CO'], language: 'es', limit: 5, near: null },
    ]);
    expect(options()).toHaveLength(3);
  });

  it('never searches on mount or on outside value changes', async () => {
    const provider = fakeProvider();
    const { rerender } = render(<AddressAutocomplete provider={provider} value="Carrera 7" />);
    await wait();
    rerender(<AddressAutocomplete provider={provider} value="Calle 100" />);
    await wait();
    expect(provider.suggest).not.toHaveBeenCalled();
    expect(popup()).toBeNull();
  });

  it('cancels and closes when the value is replaced from outside', async () => {
    const { provider, pending } = slowProvider();
    const { rerender } = render(<AddressAutocomplete provider={provider} value="" />);
    const view = (value: string) => <AddressAutocomplete provider={provider} value={value} />;
    fireEvent.change(input(), { target: { value: 'Carrera' } });
    rerender(view('Carrera'));
    await wait();
    rerender(view('Something else'));
    expect(popup()).toBeNull();
    await act(async () => pending[0]!.resolve(SUGGESTIONS));
    expect(options()).toHaveLength(0);
  });

  it('accepts a parent that reformats the text', async () => {
    const provider = fakeProvider();
    const view = (value: string) => <AddressAutocomplete provider={provider} value={value} />;
    const { rerender } = render(view(''));
    fireEvent.change(input(), { target: { value: 'carrera' } });
    rerender(view('CARRERA'));
    await wait();
    expect(options()).toHaveLength(3);
  });

  it('closes and cancels below the minimum length', async () => {
    const { provider, pending } = slowProvider();
    setup({ provider });
    await type('Carr');
    await type('  Ca ');
    expect(popup()).toBeNull();
    expect(provider.suggest).toHaveBeenCalledTimes(1);
    await act(async () => pending[0]!.resolve(SUGGESTIONS));
    expect(options()).toHaveLength(0);
  });

  it('transforms only the query', async () => {
    const { provider } = setup({ transformQuery: (text) => text.replace('Cra', 'Carrera') });
    await type('Cra 7');
    expect(provider.suggest.mock.calls[0]![0]).toBe('Carrera 7');
    expect(input().value).toBe('Cra 7');
  });

  it('never shows a late response', async () => {
    const { provider, pending } = slowProvider();
    setup({ provider });
    await type('Carrera');
    await type('Calle M');
    await act(async () => pending[1]!.resolve([SUGGESTIONS[1]!]));
    await act(async () => pending[0]!.resolve([SUGGESTIONS[0]!]));
    expect(options().map((option) => option.textContent)).toEqual(['Calle Mayor 10Madrid, España']);
  });

  it.each([
    ['Escape', () => press('Escape')],
    ['blur', async () => act(async () => input().blur())],
    ['clearing', async () => type('')],
  ])('aborts the pending request on %s', async (_name, stop) => {
    const { provider } = slowProvider();
    setup({ provider, autoFocus: true });
    await type('Carrera');
    await stop();
    expect(signalOf(provider).aborted).toBe(true);
    expect(popup()).toBeNull();
  });

  it.each([{ disabled: true }, { readOnly: true }, { provider: fakeProvider({ name: 'other' }) }])(
    'aborts when %o is applied',
    async (change) => {
      const { provider } = slowProvider();
      const { rerender } = render(<AddressAutocomplete provider={provider} />);
      await type('Carrera');
      rerender(<AddressAutocomplete provider={provider} {...change} />);
      expect(signalOf(provider).aborted).toBe(true);
      expect(popup()).toBeNull();
    },
  );

  it('leaves no request or timer alive after unmounting', async () => {
    const { provider } = slowProvider();
    const { unmount } = setup({ provider });
    await type('Carrera');
    fireEvent.change(input(), { target: { value: 'Carrera 7' } });
    unmount();
    expect(signalOf(provider).aborted).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('ignores inline objects created on every render', async () => {
    const source = fakeProvider();
    const view = () => (
      <AddressAutocomplete provider={{ ...source }} countries={['CO']} near={{ lat: 1, lng: 2 }} />
    );
    const { rerender } = render(view());
    await type('Carrera', 100);
    rerender(view());
    await wait(200);
    rerender(view());
    expect(source.suggest).toHaveBeenCalledTimes(1);
    expect(options()).toHaveLength(3);
  });

  it('works in StrictMode', async () => {
    const provider = fakeProvider();
    render(
      <StrictMode>
        <AddressAutocomplete provider={provider} />
      </StrictMode>,
    );
    await type('Carrera');
    expect(provider.suggest).toHaveBeenCalledTimes(1);
    expect(options()).toHaveLength(3);
  });

  it.each([
    [new Error('boom'), 'provider'],
    [new AddressAutocompleteError('rate-limited', 'slow down'), 'rate-limited'],
  ])('reports %s once and allows retrying', async (failure, code) => {
    const onError = vi.fn<(error: AddressAutocompleteError) => void>();
    const { provider, getByText } = setup({ onError });
    provider.suggest.mockRejectedValueOnce(failure);
    await type('Carrera');
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]![0].code).toBe(code);
    expect(status()).toBe('Could not load suggestions');
    await act(async () => fireEvent.click(getByText('Retry')));
    expect(options()).toHaveLength(3);
    expect(document.activeElement).toBe(input());
  });

  it('stays silent on AbortError', async () => {
    const onError = vi.fn();
    const { provider } = setup({ onError });
    provider.suggest.mockRejectedValueOnce(new DOMException('x', 'AbortError'));
    await type('Carrera');
    expect(onError).not.toHaveBeenCalled();
    expect(popup()).toBeNull();
  });
});
