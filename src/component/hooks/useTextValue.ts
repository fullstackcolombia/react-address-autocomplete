/** Controlled or uncontrolled text of the field (AA-06), following native form resets (AA-09). */
import { useCallback, useEffect, useState, type RefObject } from 'react';
import { useLatest } from './useLatest';

export function useTextValue(
  input: RefObject<HTMLInputElement | null>,
  value: string | undefined,
  defaultValue: string,
  onChange?: (text: string) => void,
) {
  const [internal, setInternal] = useState(defaultValue);
  const latest = useLatest({ controlled: value !== undefined, onChange, defaultValue });

  const setText = useCallback(
    (text: string) => {
      if (!latest.current.controlled) setInternal(text);
      latest.current.onChange?.(text);
    },
    [latest],
  );

  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const restore = () => {
      if (!latest.current.controlled) setInternal(latest.current.defaultValue);
    };
    form.addEventListener('reset', restore);
    return () => form.removeEventListener('reset', restore);
  }, [input, latest]);

  return [value ?? internal, setText] as const;
}
