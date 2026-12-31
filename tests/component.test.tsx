// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AddressAutocomplete } from '../src';
import { fakeProvider } from './fake-provider';

afterEach(cleanup);

describe('<AddressAutocomplete>', () => {
  it('keeps its own class next to the one it receives', () => {
    const { container } = render(
      <AddressAutocomplete provider={fakeProvider()} className="mine" />,
    );
    expect(container.querySelector('.raa-root.mine')).not.toBeNull();
  });
});
