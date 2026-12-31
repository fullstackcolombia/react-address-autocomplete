/** Root component: composes the hooks and the interface (AA-06 to AA-11). */
import { forwardRef, useId, useRef } from 'react';
import { useAutocomplete } from './hooks/useAutocomplete';
import { useKeyboard } from './hooks/useKeyboard';
import { usePlacement } from './hooks/usePlacement';
import { resolveLabels } from './labels';
import type { AddressAutocompleteHandle, AddressAutocompleteProps } from './types';
import { Field } from './ui/Field';
import { optionId } from './ui/Options';
import { announcement, Popup, visibleItems } from './ui/Popup';

export const AddressAutocomplete = forwardRef<AddressAutocompleteHandle, AddressAutocompleteProps>(
  function AddressAutocomplete(props, ref) {
    const { className, style, theme = 'light', locale = 'en' } = props;
    const root = useRef<HTMLDivElement>(null);
    const popup = useRef<HTMLDivElement>(null);
    const listId = `raa-${useId()}`;
    const labels = resolveLabels(locale, props.labels);
    const { input, text, locked, search, type, clear, onBlur } = useAutocomplete(props, ref);
    const { composing, onKeyDown } = useKeyboard({ search, text, popup, locked });

    const { open, active, items: all, phase } = search.state;
    const items = visibleItems(search);
    const expanded = items.length > 0;
    usePlacement(root, popup, open, `${phase}:${all.length}`);

    return (
      <div
        ref={root}
        className={['raa-root', className].filter(Boolean).join(' ')}
        style={style}
        data-theme={theme}
        data-open={open || undefined}
        onBlur={onBlur}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !open || composing.current) return;
          event.preventDefault();
          event.stopPropagation();
          input.current?.focus();
          search.close();
        }}
      >
        <Field
          input={input}
          field={props}
          value={text}
          clearLabel={labels.clear}
          onClear={() => {
            clear();
            input.current?.focus();
          }}
          aria-expanded={expanded}
          aria-controls={expanded ? listId : undefined}
          aria-activedescendant={expanded && active >= 0 ? optionId(listId, active) : undefined}
          aria-busy={open && (phase === 'loading' || phase === 'retrieving')}
          onKeyDown={onKeyDown}
          onChange={(event) => type(event.target.value)}
          onCompositionStart={() => {
            composing.current = true;
          }}
          onCompositionEnd={() => {
            composing.current = false;
          }}
        />
        {open && (
          <Popup
            popup={popup}
            field={props}
            listId={listId}
            labels={labels}
            search={search}
            text={text}
          />
        )}
        <div className="raa-live" role="status" aria-live="polite">
          {announcement(search, labels)}
        </div>
      </div>
    );
  },
);
