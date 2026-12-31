/** The combobox input and its clear button (AA-08, AA-09). */
import type { ComponentPropsWithoutRef, RefObject } from 'react';
import type { AddressAutocompleteProps } from '../types';

/**
 * Chrome ignores `autocomplete="off"` for address autofill, so an unknown token is used.
 * The data attributes opt out of the common password managers.
 */
const NO_AUTOFILL = {
  autoComplete: 'raa-no-autofill',
  autoCorrect: 'off',
  autoCapitalize: 'off',
  spellCheck: false,
  'data-1p-ignore': true,
  'data-lpignore': 'true',
  'data-bwignore': true,
  'data-form-type': 'other',
};

interface FieldProps extends ComponentPropsWithoutRef<'input'> {
  input: RefObject<HTMLInputElement | null>;
  field: AddressAutocompleteProps;
  value: string;
  clearLabel: string;
  onClear: () => void;
}

export function Field({ input, field, value, clearLabel, onClear, ...handlers }: FieldProps) {
  const editable = !field.disabled && !field.readOnly;
  return (
    <div className="raa-field">
      <input
        {...NO_AUTOFILL}
        {...handlers}
        ref={input}
        className="raa-input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        value={value}
        id={field.id}
        name={field.name}
        placeholder={field.placeholder}
        autoFocus={field.autoFocus}
        disabled={field.disabled}
        readOnly={field.readOnly}
        required={field.required}
        aria-invalid={field.invalid || undefined}
        aria-label={field['aria-label']}
        aria-labelledby={field['aria-labelledby']}
        aria-describedby={field['aria-describedby']}
      />
      {editable && value !== '' && (
        <button
          type="button"
          className="raa-clear"
          aria-label={clearLabel}
          // Keeps the focus in the input.
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClear}
        >
          <span aria-hidden="true">×</span>
        </button>
      )}
    </div>
  );
}
