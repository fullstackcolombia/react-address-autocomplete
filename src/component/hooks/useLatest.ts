import { useLayoutEffect, useRef } from 'react';

/** A ref with the last rendered value, so inline objects never restart effects or requests. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
