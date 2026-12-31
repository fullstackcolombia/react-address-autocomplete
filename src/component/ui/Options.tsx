/** The listbox of suggestions (AA-07, AA-08, AA-10). */
import { useEffect, useRef } from 'react';
import type { Suggestion } from '../../core/types';
import { highlight } from '../highlight';
import type { AddressAutocompleteProps } from '../types';

interface OptionsProps {
  id: string;
  label: string;
  items: Suggestion[];
  active: number;
  query: string;
  render: AddressAutocompleteProps['renderSuggestion'];
  onActive: (index: number) => void;
  onChoose: (suggestion: Suggestion) => void;
}

export const optionId = (listId: string, index: number) => `${listId}-${index}`;

function Marked({ text, query }: { text: string; query: string }) {
  return highlight(text, query).map((segment, index) =>
    segment.match ? <mark key={index}>{segment.text}</mark> : segment.text,
  );
}

export function Options(props: OptionsProps) {
  const { id, items, active, query, render } = props;
  const list = useRef<HTMLUListElement>(null);

  // Scrolls only the list; `scrollIntoView` could move the whole page.
  useEffect(() => {
    const box = list.current;
    const option = box?.children[active] as HTMLElement | undefined;
    if (!box || !option) return;
    const bottom = option.offsetTop + option.offsetHeight;
    if (option.offsetTop < box.scrollTop) box.scrollTop = option.offsetTop;
    else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
  }, [active]);

  return (
    <ul ref={list} id={id} role="listbox" aria-label={props.label} className="raa-list">
      {items.map((suggestion, index) => (
        <li
          key={`${index}-${suggestion.id}`}
          id={optionId(id, index)}
          role="option"
          aria-selected={index === active}
          className="raa-option"
          onPointerMove={(event) => {
            if (event.pointerType !== 'touch' && index !== active) props.onActive(index);
          }}
          onClick={() => props.onChoose(suggestion)}
        >
          {render ? (
            render(suggestion, { active: index === active })
          ) : (
            <>
              <span className="raa-primary">
                <Marked text={suggestion.primary} query={query} />
              </span>
              <span className="raa-secondary">
                <Marked text={suggestion.secondary} query={query} />
              </span>
            </>
          )}
        </li>
      ))}
    </ul>
  );
}
