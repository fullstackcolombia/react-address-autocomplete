# react-address-autocomplete

**An address field for React that returns structured data.** People type, pick a suggestion, and you
get the street, number, city, region, postal code, country and coordinates. Use Google Places (New),
Mapbox, OpenStreetMap or your own backend, and switch between them by changing one line.

[![npm version](https://img.shields.io/npm/v/@fullstackcolombia/react-address-autocomplete)](https://www.npmjs.com/package/@fullstackcolombia/react-address-autocomplete)
[![license](https://img.shields.io/npm/l/@fullstackcolombia/react-address-autocomplete)](https://www.npmjs.com/package/@fullstackcolombia/react-address-autocomplete)
![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue)
![React](https://img.shields.io/badge/React-18%20%7C%2019-61dafb)
![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen)

![Address field with a list of suggestions, the matching text in bold](https://unpkg.com/@fullstackcolombia/react-address-autocomplete@0.1.0/docs/preview.png)

MIT licensed. No account with us, no runtime dependencies.
Documentación en español: [README.es.md](https://github.com/fullstackcolombia/react-address-autocomplete/blob/main/README.es.md)

## 🎮 DEMO

Try it in your browser: **[probar-plugins.vercel.app/react-address-autocomplete](https://probar-plugins.vercel.app/react-address-autocomplete)**

## 📚 Contents

- [DEMO](#-demo)
- [Features](#-features)
- [Installation](#-installation)
- [Quick start](#-quick-start)
- [Choosing a provider](#-choosing-a-provider)
- [Usage examples](#-usage-examples)
- [Next.js](#-nextjs-app-router)
- [API reference](#-api-reference)
- [Keys, costs and provider terms](#-keys-costs-and-provider-terms)
- [Theming](#-theming)
- [Languages](#-languages)
- [Keyboard and accessibility](#-keyboard-and-accessibility)
- [Troubleshooting](#-troubleshooting)
- [Migrating from other libraries](#-migrating-from-other-libraries)

## ✨ Features

- 🔌 **Several providers, one result**: Google, Mapbox, Photon (OpenStreetMap) or your own API all return the same `Address`
- 🆕 **Google Places API (New)**, called over REST: there is no Maps script to load
- 🧩 **Structured addresses**: street, number, neighborhood, city, region, postal code, country and coordinates
- 💳 **Billing sessions handled for you**: one token from the first suggestion to the final selection
- 🏁 **No stale results**: typing debounces and cancels the previous request
- ✍️ **Free text is fine**: people can keep an address that the provider does not know
- 📝 **Ready for forms**: `name`, `required`, native reset, `ref` and React Hook Form
- ⌨️ **Accessible combobox**: full keyboard support and screen reader announcements
- 🎨 **Light, dark and automatic themes**, with CSS variables
- 🌍 **English and Spanish** included, and every text can be replaced
- ⚡ **SSR safe**, with TypeScript types, ESM and CommonJS builds

Common uses: checkout and shipping forms, customer records, invoicing, store locators and delivery apps.

## 📦 Installation

```bash
npm install @fullstackcolombia/react-address-autocomplete
```

```bash
yarn add @fullstackcolombia/react-address-autocomplete
```

```bash
pnpm add @fullstackcolombia/react-address-autocomplete
```

Then import the stylesheet **once** in your app, for example in `main.tsx` or `app/layout.tsx`:

```tsx
import '@fullstackcolombia/react-address-autocomplete/styles.css';
```

## 🚀 Quick start

This example works without a key, because Photon uses OpenStreetMap data:

```tsx
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';
import '@fullstackcolombia/react-address-autocomplete/styles.css';

const provider = photon();

export function QuickStart() {
  return (
    <AddressAutocomplete
      provider={provider}
      aria-label="Address"
      placeholder="Start typing an address"
      onSelect={(address) => console.log(address.city, address.location)}
    />
  );
}
```

Selecting "10 Downing Street" gives you an object like this one:

```json
{
  "line1": "10 Downing Street",
  "street": "Downing Street",
  "houseNumber": "10",
  "neighborhood": "Westminster",
  "city": "London",
  "region": "England",
  "regionCode": null,
  "postalCode": "SW1A 2AA",
  "country": "United Kingdom",
  "countryCode": "GB",
  "location": { "lat": 51.5034878, "lng": -0.1276965 },
  "provider": "photon"
}
```

It also includes `formatted`, `placeId` and `raw`, the untouched response of the provider.

## 🧭 Choosing a provider

| | `googlePlaces` | `mapbox` | `photon` | `createProvider` |
|---|---|---|---|---|
| Data | Google | Mapbox | OpenStreetMap | Yours |
| Key | Yes | Yes | No | Up to you |
| Good for | Production | Production | Prototypes, small projects, self-hosting | Internal data or a proxy |
| Requests per selection | Suggestions + 1 | Suggestions + 1 | Suggestions only | Up to you |

The public Photon server is a free community service: heavy use is throttled and availability is not
guaranteed. For production, [host your own](https://github.com/komoot/photon) and pass its `endpoint`.

Nominatim is not included because its [usage policy](https://operations.osmfoundation.org/policies/nominatim/)
does not allow autocomplete.

## 📖 Usage examples

### 1. Google Places

Enable **Places API (New)** in your Google Cloud project and restrict the key to your domains.

```tsx
import { AddressAutocomplete, googlePlaces } from '@fullstackcolombia/react-address-autocomplete';

const provider = googlePlaces({ apiKey: 'YOUR_GOOGLE_KEY' });

export function GoogleAddress() {
  return <AddressAutocomplete provider={provider} aria-label="Address" />;
}
```

### 2. Mapbox

```tsx
import { AddressAutocomplete, mapbox } from '@fullstackcolombia/react-address-autocomplete';

const provider = mapbox({ accessToken: 'YOUR_MAPBOX_TOKEN' });

export function MapboxAddress() {
  return <AddressAutocomplete provider={provider} aria-label="Address" />;
}
```

### 3. Fill in the rest of a form

```tsx
import { useState } from 'react';
import { AddressAutocomplete, photon, type Address } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function ShippingForm() {
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  function fill(address: Address) {
    setCity(address.city ?? '');
    setPostalCode(address.postalCode ?? '');
  }

  return (
    <form>
      <label htmlFor="address">Address</label>
      <AddressAutocomplete id="address" name="address" required provider={provider} onSelect={fill} />
      <label>
        City <input name="city" value={city} onChange={(event) => setCity(event.target.value)} />
      </label>
      <label>
        Postal code{' '}
        <input
          name="postalCode"
          value={postalCode}
          onChange={(event) => setPostalCode(event.target.value)}
        />
      </label>
      <button>Continue</button>
    </form>
  );
}
```

### 4. Limit the search to some countries and prefer nearby results

```tsx
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function LocalAddress() {
  return (
    <AddressAutocomplete
      provider={provider}
      aria-label="Address"
      countries={['US', 'CA']}
      near={{ lat: 40.7128, lng: -74.006 }}
    />
  );
}
```

`countries` is a filter. `near` only changes the order.

### 5. Controlled value

`value` is the text of the field. Changing it from outside never searches or opens the list.

```tsx
import { useState } from 'react';
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function ControlledAddress() {
  const [text, setText] = useState('');
  return (
    <>
      <AddressAutocomplete provider={provider} aria-label="Address" value={text} onChange={setText} />
      <button type="button" onClick={() => setText('221B Baker Street, London')}>
        Use the sample address
      </button>
    </>
  );
}
```

### 6. Know whether the text is a verified address

`onSelect` runs only when somebody picks a suggestion, so forget the selection when the text changes.

```tsx
import { useState } from 'react';
import { AddressAutocomplete, photon, type Address } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function VerifiedAddress() {
  const [text, setText] = useState('');
  const [selected, setSelected] = useState<Address | null>(null);
  const verified = selected !== null && selected.formatted === text;

  return (
    <>
      <AddressAutocomplete
        provider={provider}
        aria-label="Address"
        value={text}
        onChange={setText}
        onSelect={setSelected}
      />
      <p>{verified ? 'Address found on the map' : 'Typed by hand'}</p>
    </>
  );
}
```

### 7. React Hook Form

```jsx
import { Controller, useForm } from 'react-hook-form';
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function CustomerForm() {
  const { control, handleSubmit, setValue } = useForm({ defaultValues: { address: '', city: '' } });

  return (
    <form onSubmit={handleSubmit((data) => console.log(data))}>
      <Controller
        name="address"
        control={control}
        rules={{ required: true }}
        render={({ field, fieldState }) => (
          <AddressAutocomplete
            {...field}
            provider={provider}
            aria-label="Address"
            invalid={fieldState.invalid}
            onSelect={(address) => setValue('city', address.city ?? '')}
          />
        )}
      />
      <button>Save</button>
    </form>
  );
}
```

### 8. Your own backend

A provider is an object with two functions. Pass `signal` to `fetch` so that old requests are cancelled.

```tsx
import {
  AddressAutocomplete,
  AddressAutocompleteError,
  createProvider,
  type Address,
  type Suggestion,
} from '@fullstackcolombia/react-address-autocomplete';

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new AddressAutocompleteError('provider', 'The address service failed.');
  return (await response.json()) as T;
}

const provider = createProvider({
  name: 'my-company',
  suggest(query, { signal, limit }) {
    const params = new URLSearchParams({ q: query, limit: String(limit) });
    return getJson<Suggestion[]>(`/api/addresses?${params}`, signal);
  },
  retrieve(suggestion, { signal }) {
    return getJson<Address>(`/api/addresses/${encodeURIComponent(suggestion.id)}`, signal);
  },
});

export function CompanyAddress() {
  return <AddressAutocomplete provider={provider} aria-label="Address" />;
}
```

### 9. Expand abbreviations before searching

`transformQuery` changes what is sent to the provider. The text in the field stays as typed.

```tsx
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

const expand = (text: string) =>
  text.replace(/\b(cra|kr|cr)\b\.?/gi, 'Carrera').replace(/\b(cll|cl)\b\.?/gi, 'Calle');

export function ColombianAddress() {
  return (
    <AddressAutocomplete
      provider={provider}
      aria-label="Dirección"
      countries={['CO']}
      locale="es"
      transformQuery={expand}
      placeholder="Cra 7 # 71-21, Bogotá"
    />
  );
}
```

### 10. Draw the suggestions your way

```tsx
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function CustomOptions() {
  return (
    <AddressAutocomplete
      provider={provider}
      aria-label="Address"
      renderSuggestion={(suggestion, { active }) => (
        <span>
          {active ? '➡️' : '📍'} <strong>{suggestion.primary}</strong> {suggestion.secondary}
        </span>
      )}
    />
  );
}
```

### 11. Handle errors

The field already shows a message and a retry button. Use `onError` to log the failure or switch provider.

```tsx
import { useState } from 'react';
import { AddressAutocomplete, googlePlaces, photon } from '@fullstackcolombia/react-address-autocomplete';

const main = googlePlaces({ apiKey: 'YOUR_GOOGLE_KEY' });
const backup = photon();

export function AddressWithBackup() {
  const [provider, setProvider] = useState(main);
  return (
    <AddressAutocomplete
      provider={provider}
      aria-label="Address"
      onError={(error) => {
        if (error.code === 'unauthorized' || error.code === 'rate-limited') setProvider(backup);
      }}
    />
  );
}
```

### 12. Control the field from your own buttons

```tsx
import { useRef } from 'react';
import {
  AddressAutocomplete,
  photon,
  type AddressAutocompleteHandle,
} from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

export function AddressWithButtons() {
  const field = useRef<AddressAutocompleteHandle>(null);
  return (
    <>
      <AddressAutocomplete ref={field} provider={provider} aria-label="Address" />
      <button type="button" onClick={() => field.current?.focus()}>Edit</button>
      <button type="button" onClick={() => field.current?.clear()}>Clear</button>
    </>
  );
}
```

## ▲ Next.js (App Router)

Import the stylesheet in `app/layout.tsx` and use the component from a client component:

```tsx
'use client';

import { AddressAutocomplete, googlePlaces } from '@fullstackcolombia/react-address-autocomplete';

// The key is added on the server by the route below.
const provider = googlePlaces({ apiKey: '', endpoint: '/api/places' });

export function CheckoutAddress() {
  return <AddressAutocomplete provider={provider} aria-label="Address" />;
}
```

To keep the Google key out of the browser, forward the two calls from
`app/api/places/v1/[...path]/route.ts`:

```ts
const GOOGLE = 'https://places.googleapis.com/v1';

async function forward(request: Request, path: string, body?: string) {
  const response = await fetch(`${GOOGLE}/${path}${new URL(request.url).search}`, {
    method: request.method,
    body,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': process.env.GOOGLE_PLACES_KEY ?? '',
      'X-Goog-FieldMask': request.headers.get('X-Goog-FieldMask') ?? '',
    },
  });
  return new Response(response.body, {
    status: response.status,
    headers: { 'Content-Type': 'application/json' },
  });
}

const notFound = () => new Response(null, { status: 404 });
type Context = { params: Promise<{ path: string[] }> };

export async function POST(request: Request, { params }: Context) {
  const path = decodeURIComponent((await params).path.join('/'));
  if (path !== 'places:autocomplete') return notFound();
  return forward(request, path, await request.text());
}

export async function GET(request: Request, { params }: Context) {
  const path = (await params).path.join('/');
  if (!/^places\/[\w-]+$/.test(path)) return notFound();
  return forward(request, path);
}
```

Anyone who can call that route spends your quota: check the user's session and limit the rate.

## 📋 API reference

### `<AddressAutocomplete>` props

| Prop | Type | Default | Description |
|---|---|---|---|
| `provider` | `AddressProvider` | **required** | Source of the suggestions. Another provider is detected by its `name` |
| `value` | `string` | – | Text of the field (controlled) |
| `defaultValue` | `string` | `''` | Initial text (uncontrolled) |
| `onChange` | `(text: string) => void` | – | The text changed: typed, cleared or selected |
| `onSelect` | `(address: Address) => void` | – | A suggestion was chosen and its details are ready |
| `onError` | `(error: AddressAutocompleteError) => void` | – | A search or a selection failed |
| `countries` | `string[]` | all | ISO 3166-1 alpha-2 codes, such as `['US', 'CA']` |
| `near` | `{ lat, lng }` | – | Ranks close results first |
| `language` | `string` | `locale` | Language of the results, such as `'pt-BR'` |
| `minLength` | `number` | `3` | Characters needed to search |
| `debounce` | `number` | `250` | Milliseconds of silence before searching |
| `limit` | `number` | `5` | Maximum number of suggestions |
| `transformQuery` | `(text: string) => string` | – | Changes the query, not the field |
| `renderSuggestion` | `(suggestion, { active }) => ReactNode` | – | Content of each option |
| `showAttribution` | `boolean` | `true` | Provider credit. Hide it only if you show it elsewhere |
| `theme` | `'light' \| 'dark' \| 'auto'` | `'light'` | `auto` follows the system |
| `locale` | `'en' \| 'es'` | `'en'` | Language of the interface |
| `labels` | `Partial<Labels>` | – | Replaces individual texts |
| `disabled`, `readOnly`, `required` | `boolean` | `false` | Same as in a native input |
| `invalid` | `boolean` | `false` | Error style and `aria-invalid` |
| `id`, `name`, `placeholder`, `autoFocus` | | – | Passed to the input |
| `aria-label`, `aria-labelledby`, `aria-describedby` | `string` | – | Passed to the input |
| `onBlur` | `FocusEventHandler` | – | Focus left the whole component |
| `className`, `style` | | – | Applied to the root element |

### Ref methods

| Member | Description |
|---|---|
| `focus()` | Moves the focus to the field |
| `clear()` | Empties the field and starts a new billing session |
| `close()` | Closes the list |
| `input` | The `<input>` element, or `null` |

### Providers

| Function | Options |
|---|---|
| `googlePlaces(options)` | `apiKey` (required), `types` (up to 5 [primary types](https://developers.google.com/maps/documentation/places/web-service/place-types)), `endpoint` |
| `mapbox(options)` | `accessToken` (required), `types` (default `['address', 'street']`), `endpoint` |
| `photon(options?)` | `endpoint` |
| `createProvider(provider)` | Checks and types your own provider |

Google accepts up to 15 `countries`. Mapbox returns up to 10 suggestions.

### `Address`

| Field | Type | Description |
|---|---|---|
| `formatted` | `string` | Full address, used as the text of the field |
| `line1` | `string` | Street and number, in the order used by the country |
| `street`, `houseNumber` | `string \| null` | |
| `neighborhood`, `city` | `string \| null` | |
| `region`, `regionCode` | `string \| null` | State, department or province |
| `postalCode` | `string \| null` | |
| `country`, `countryCode` | `string \| null` | `countryCode` is ISO 3166-1 alpha-2 |
| `location` | `{ lat, lng } \| null` | |
| `placeId` | `string \| null` | Identifier inside the provider |
| `provider` | `string` | Name of the provider |
| `raw` | `unknown` | Untouched response |

What a provider does not know is `null`, never an empty string.

### Writing a provider

| Member | Description |
|---|---|
| `name` | Unique name |
| `suggest(query, context)` | Returns `Suggestion[]`: `id`, `primary`, `secondary` and an optional private `data` |
| `retrieve(suggestion, context)` | Returns the `Address` |
| `attribution` | Optional `{ text, href? }`, or an array of them |

`context` has `signal`, `sessionToken`, `language`, `countries`, `near` and `limit`.

### Error codes

`AddressAutocompleteError` has a `code`:

| Code | Meaning |
|---|---|
| `network` | The provider could not be reached |
| `unauthorized` | Missing, wrong or restricted key |
| `rate-limited` | Too many requests |
| `invalid-request` | The provider rejected the request, or an option is wrong |
| `invalid-response` | The response is not what the provider documents |
| `provider` | The provider failed, or your own provider threw another error |

### Types

`AddressAutocompleteProps`, `AddressAutocompleteHandle`, `Address`, `AddressProvider`, `Attribution`,
`Coordinates`, `SearchContext`, `Suggestion`, `AddressAutocompleteErrorCode`, `Labels` and `Locale`.

## 🔑 Keys, costs and provider terms

- **Keys are visible in the browser.** Restrict them to your domains in the provider's console, or use a
  proxy like the one in [Next.js](#-nextjs-app-router).
- **Google bills by session** when the same token is used from the first suggestion to the details. The
  component does this for you and starts a new session after every selection.
- **Storing addresses may be restricted.** Mapbox says that Search Box results are
  [for temporary use only](https://docs.mapbox.com/api/search/search-box/). Google
  [limits what you can cache](https://developers.google.com/maps/documentation/places/web-service/policies),
  except for the place ID, which has no time limit; coordinates may be kept for up to 30 days. Read the
  terms before saving results in your database.
- **Attribution is required.** It is shown under the suggestions. Google and Mapbox publish their own
  brand rules, including the use of logos, and Google has separate terms for Europe: check that the
  default credit covers your case.

This section is a summary, not legal advice. The terms of each provider are the ones that apply.

## 🎨 Theming

Set `theme`, and override the variables from `style` or from your stylesheet:

```css
.raa-root {
  --raa-accent: #0f766e;
  --raa-radius: 4px;
}
```

| Variable | Light | Dark | Used for |
|---|---|---|---|
| `--raa-bg` | `#ffffff` | `#15181d` | Background |
| `--raa-fg` | `#1f2328` | `#e6edf3` | Text |
| `--raa-muted` | `#59636e` | `#a3adba` | Secondary text and placeholder |
| `--raa-border` | `#848d97` | `#6e7681` | Field border |
| `--raa-divider` | `#d8dee4` | `#30363d` | List border |
| `--raa-active` | `#e7eefc` | `#26303f` | Active option |
| `--raa-accent` | `#1d4ed8` | `#8ab4ff` | Focus ring and active mark |
| `--raa-danger` | `#b42318` | `#ff9a9d` | Errors |
| `--raa-radius` | `10px` | `10px` | Corners |
| `--raa-z` | `1000` | `1000` | `z-index` while the list is open |

![The same field in the dark theme](https://unpkg.com/@fullstackcolombia/react-address-autocomplete@0.1.0/docs/dark.png)

## 🌍 Languages

`locale` accepts `'en'` and `'es'`. For any other language, replace the texts with `labels`:

```tsx
import { AddressAutocomplete, photon, type Labels } from '@fullstackcolombia/react-address-autocomplete';

const provider = photon();

const french: Labels = {
  clear: "Effacer l'adresse",
  suggestions: "Suggestions d'adresses",
  searching: 'Recherche…',
  retrieving: "Chargement de l'adresse…",
  noResults: 'Aucune adresse trouvée',
  searchError: 'Impossible de charger les suggestions',
  retrieveError: "Impossible de charger l'adresse",
  retry: 'Réessayer',
  resultsOne: '{count} suggestion disponible',
  resultsOther: '{count} suggestions disponibles',
};

export function FrenchAddress() {
  return <AddressAutocomplete provider={provider} aria-label="Adresse" labels={french} language="fr" />;
}
```

`language` is the language of the results. The public Photon server supports English, German and French;
with any other language it returns local names.

## ⌨ Keyboard and accessibility

| Key | Action |
|---|---|
| `↓` `↑` | Move through the suggestions, or open the last results again |
| `Home` `End` | First and last suggestion, once one is active |
| `Enter` | Chooses the active suggestion. Without one, it submits the form |
| `Esc` | Closes the list and keeps the text |
| `Tab` | Goes to the clear button and the links of the list, then leaves the field |

The field follows the ARIA combobox pattern and announces the number of results. Give it a name with a
`<label htmlFor>`, `aria-label` or `aria-labelledby`.

## 🛠 Troubleshooting

| Problem | Solution |
|---|---|
| The list has no styles | Import `@fullstackcolombia/react-address-autocomplete/styles.css` once |
| `unauthorized` with Google | Enable **Places API (New)**, not only "Places API", and check the key's domain restriction |
| No suggestions appear | Type at least `minLength` characters and check `countries` |
| The list is cut off | A parent has `overflow: hidden`. The list is rendered inside the field, not in a portal |
| Another element covers the list | Raise `--raa-z` |
| The browser shows its own address menu | Chrome decides from the `name` and the label of the field. Try a `name` that does not contain "address" |
| Photon does not find a house number | OpenStreetMap does not have every number. Keep the typed text or use another provider |
| Results in the wrong language with Photon | See [Languages](#-languages) |

## 🔁 Migrating from other libraries

`use-places-autocomplete`, `react-google-autocomplete`, `react-places-autocomplete` and
`react-google-places-autocomplete` use the previous Google service, which is
[not available to new customers](https://github.com/visgl/react-google-maps/issues/736) since March 2025.

1. Enable **Places API (New)** in Google Cloud.
2. Remove the Google Maps `<script>` if you only used it for this field.
3. Replace the component or hook:

| Before | Now |
|---|---|
| `usePlacesAutocomplete()` and your own list | `<AddressAutocomplete provider={googlePlaces({ apiKey })} />` |
| `getGeocode()`, `getLatLng()` | `address.location` in `onSelect` |
| `getZipCode()` | `address.postalCode` |
| `requestOptions.componentRestrictions`, `options.componentRestrictions` | `countries` |
| `options.types` | `googlePlaces({ apiKey, types })` |
| `onPlaceSelected(place)` | `onSelect(address)`; the original response is in `address.raw` |
| Reading `address_components` | `address.city`, `address.region`, `address.postalCode`… |

## 🤝 Contributing

Report bugs and suggest ideas in [GitHub issues](https://github.com/fullstackcolombia/react-address-autocomplete/issues).
To work on the code:

```bash
npm install
npm test
npm run build
```

## 📄 License

MIT © [FullStack Colombia](https://fullstackcolombia.com)

---

<div align="center">
  <p>Made with ❤️ by <a href="https://fullstackcolombia.com">FullStack Colombia</a></p>
  <p>Also by us: <a href="https://www.npmjs.com/package/@fullstackcolombia/react-image-markup">react-image-markup</a>, an image annotation editor for React · <a href="https://www.npmjs.com/package/@fullstackcolombia/roseselect">RoseSelector</a>, an azimuth and compass selector</p>
</div>
