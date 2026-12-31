// @vitest-environment jsdom
import { act, fireEvent, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { highlight } from '../src/component/highlight';
import { input, options, popup, press, setup, status, type, useFakeTimers, wait } from './dom';

useFakeTimers();

const activeIndex = () =>
  options().findIndex((option) => option.id === input().getAttribute('aria-activedescendant'));

describe('combobox', () => {
  it('wires ARIA only while the listbox exists', async () => {
    setup();
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().hasAttribute('aria-controls')).toBe(false);
    await type('Carrera');
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(input().getAttribute('aria-controls')).toBe(screen.getByRole('listbox').id);
    expect(status()).toBe('3 suggestions available');
  });

  it('moves with arrows, Home and End', async () => {
    setup();
    await type('Carrera');
    expect(await press('Home')).toBe(true);
    for (const [key, index] of [
      ['ArrowUp', 2],
      ['ArrowDown', 0],
      ['ArrowDown', 1],
      ['End', 2],
      ['ArrowDown', 0],
      ['ArrowUp', 2],
      ['Home', 0],
    ] as const) {
      expect(await press(key)).toBe(false);
      expect(activeIndex()).toBe(index);
    }
    expect(options()[0]!.getAttribute('aria-selected')).toBe('true');
  });

  it('chooses with Enter without submitting, and lets Enter through otherwise', async () => {
    const { provider } = setup();
    await type('Carrera');
    expect(await press('Enter')).toBe(true);
    expect(popup()).toBeNull();
    await type('Carrera 7');
    await press('ArrowDown');
    expect(await press('Enter')).toBe(false);
    expect(provider.retrieve).toHaveBeenCalledTimes(1);
  });

  it('keeps Escape to itself only while open, and ArrowDown reopens', async () => {
    const outside = vi.fn();
    const listen = (event: KeyboardEvent) => event.key === 'Escape' && outside();
    document.addEventListener('keydown', listen);
    const { provider } = setup();
    await type('Carrera');
    await press('Escape');
    expect(outside).not.toHaveBeenCalled();
    await press('ArrowDown');
    expect(options()).toHaveLength(3);
    expect(provider.suggest).toHaveBeenCalledTimes(1);
    await press('Escape');
    await press('Escape');
    expect(outside).toHaveBeenCalledTimes(1);
    document.removeEventListener('keydown', listen);
  });

  it('closes on Tab without choosing', async () => {
    const { provider } = setup();
    await type('Carrera');
    await press('ArrowDown');
    await press('Tab');
    expect(popup()).toBeNull();
    expect(provider.retrieve).not.toHaveBeenCalled();
  });

  it('stays open on Tab so that the attribution link can be reached', async () => {
    const { provider } = setup();
    Object.assign(provider, { attribution: { text: '© Maps', href: 'https://example.test' } });
    await type('Carrera');
    await press('Tab');
    const link = screen.getByRole('link');
    act(() => input().focus());
    act(() => link.focus());
    expect(popup()).not.toBeNull();
    expect(screen.getByRole('listbox').contains(link)).toBe(false);
    fireEvent.keyDown(link, { key: 'Escape' });
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(input());
  });

  it('searches while composing, as Android keyboards do, but ignores the keys', async () => {
    const { provider } = setup();
    fireEvent.compositionStart(input());
    await type('とうきょう');
    expect(provider.suggest).toHaveBeenCalledTimes(1);
    expect(await press('ArrowDown', { isComposing: true })).toBe(true);
    expect(input().hasAttribute('aria-activedescendant')).toBe(false);
    fireEvent.compositionEnd(input());
    await wait();
    expect(provider.suggest).toHaveBeenCalledTimes(1);
  });

  it('keeps the focus on the input when the list is pressed', async () => {
    const { provider } = setup();
    await type('Carrera');
    expect(fireEvent.mouseDown(options()[0]!)).toBe(false);
    fireEvent.pointerDown(options()[0]!, { pointerType: 'touch' });
    expect(provider.retrieve).not.toHaveBeenCalled();
    fireEvent.pointerMove(options()[1]!, { pointerType: 'mouse' });
    expect(options()[1]!.getAttribute('aria-selected')).toBe('true');
  });

  it('scrolls the list to the active option', async () => {
    setup();
    await type('Carrera');
    const list = screen.getByRole('listbox');
    Object.defineProperty(list, 'clientHeight', { value: 50 });
    options().forEach((option, index) => {
      Object.defineProperties(option, {
        offsetTop: { value: index * 50 },
        offsetHeight: { value: 50 },
      });
    });
    await press('ArrowUp');
    expect(list.scrollTop).toBe(100);
    await press('Home');
    expect(list.scrollTop).toBe(0);
  });

  it('opens upwards when there is no room below', async () => {
    const rect = vi
      .spyOn(Element.prototype, 'getBoundingClientRect')
      .mockReturnValue({ top: 600, bottom: 640 } as DOMRect);
    const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(300);
    vi.stubGlobal('innerHeight', 700);
    const { container } = setup();
    await type('Carrera');
    expect(container.querySelector('.raa-root')!.getAttribute('data-placement')).toBe('top');
    rect.mockRestore();
    height.mockRestore();
    vi.unstubAllGlobals();
  });
});

describe('appearance', () => {
  it('highlights ignoring accents and case', async () => {
    expect(highlight('Bogotá D.C.', 'BOGOTA')).toEqual([
      { text: 'Bogotá', match: true },
      { text: ' D.C.', match: false },
    ]);
    expect(highlight('Medellín', 'medellin')).toEqual([{ text: 'Medellín', match: true }]);
    // Regression: the "7" of "Carrera 7" was marked in the middle of a postal code.
    expect(highlight('507021 San Martín', 'Carrera 7')).toEqual([
      { text: '507021 San Martín', match: false },
    ]);
    expect(highlight('東京都', '京都').some(({ match }) => match)).toBe(true);
    setup();
    await type('bogota');
    expect(options()[0]!.querySelector('mark')!.textContent).toBe('Bogotá');
  });

  it('replaces the option content with renderSuggestion', async () => {
    setup({ renderSuggestion: (s, { active }) => `${s.id}:${active}` });
    await type('Carrera');
    await press('ArrowDown');
    expect(options().map((option) => option.textContent)).toEqual(['1:true', '2:false', '3:false']);
  });

  it('translates, overrides labels and handles plurals', async () => {
    const { provider } = setup({ locale: 'es', labels: { noResults: 'Nada' } });
    provider.suggest.mockResolvedValueOnce([]);
    await type('zzz');
    expect(status()).toBe('Nada');
    provider.suggest.mockResolvedValueOnce([{ id: '1', primary: 'a', secondary: 'b' }]);
    await type('aaaa');
    expect(status()).toBe('1 sugerencia disponible');
    expect(screen.getByLabelText('Borrar dirección')).not.toBeNull();
    expect(provider.suggest.mock.calls[0]![1].language).toBe('es');
  });

  it.each([true, false])('shows the attribution when showAttribution is %s', async (show) => {
    const { provider } = setup({ showAttribution: show, theme: 'dark' });
    Object.assign(provider, { attribution: { text: 'Google Maps' } });
    await type('Carrera');
    const credit = document.querySelector('.raa-attribution');
    expect(credit?.textContent ?? null).toBe(show ? 'Google Maps' : null);
    expect(credit?.getAttribute('translate') ?? null).toBe(show ? 'no' : null);
    expect(document.querySelector('.raa-root')!.getAttribute('data-theme')).toBe('dark');
  });

  it('links every credit of a provider that has more than one', async () => {
    const { provider } = setup();
    Object.assign(provider, {
      attribution: [
        { text: 'One', href: 'https://one.test' },
        { text: 'Two', href: 'https://two.test' },
      ],
    });
    await type('Carrera');
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['One', 'Two']);
  });
});
