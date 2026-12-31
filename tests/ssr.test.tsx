import { renderToString } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AddressAutocomplete } from '../src';
import { fakeProvider } from './fake-provider';

describe('server rendering', () => {
  it('renders without a DOM', () => {
    expect(typeof window).toBe('undefined');
    const html = renderToString(
      <AddressAutocomplete provider={fakeProvider()} defaultValue="Calle 1" />,
    );
    expect(html).toContain('raa-root');
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('aria-controls');
  });
});
