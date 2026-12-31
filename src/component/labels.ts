/** Interface texts in English and Spanish (AA-11). `{count}` is replaced by a number. */

const en = {
  clear: 'Clear address',
  suggestions: 'Address suggestions',
  searching: 'Searching…',
  retrieving: 'Loading address…',
  noResults: 'No addresses found',
  searchError: 'Could not load suggestions',
  retrieveError: 'Could not load the address',
  retry: 'Retry',
  resultsOne: '{count} suggestion available',
  resultsOther: '{count} suggestions available',
};

export type Labels = typeof en;
export type Locale = 'en' | 'es';

const es: Labels = {
  clear: 'Borrar dirección',
  suggestions: 'Sugerencias de direcciones',
  searching: 'Buscando…',
  retrieving: 'Cargando dirección…',
  noResults: 'No se encontraron direcciones',
  searchError: 'No se pudieron cargar las sugerencias',
  retrieveError: 'No se pudo cargar la dirección',
  retry: 'Reintentar',
  resultsOne: '{count} sugerencia disponible',
  resultsOther: '{count} sugerencias disponibles',
};

export function resolveLabels(locale: Locale, overrides?: Partial<Labels>): Labels {
  return { ...(locale === 'es' ? es : en), ...overrides };
}

export function resultCount(labels: Labels, count: number): string {
  return (count === 1 ? labels.resultsOne : labels.resultsOther).replace('{count}', String(count));
}
