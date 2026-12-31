/** Provider credits (AA-11). Brand names must not be translated by the browser. */
import type { Attribution } from '../../core/types';

export function Credits({ items }: { items: Attribution[] }) {
  return (
    <div className="raa-attribution" translate="no">
      {items.map(({ text, href }) =>
        href ? (
          <a key={text} href={href} target="_blank" rel="noopener noreferrer">
            {text}
          </a>
        ) : (
          <span key={text}>{text}</span>
        ),
      )}
    </div>
  );
}
