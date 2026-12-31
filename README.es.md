# react-address-autocomplete

Campo de direcciones para React que sugiere mientras se escribe y devuelve la dirección ya separada:
calle, número, ciudad, departamento, código postal, país y coordenadas. Funciona con Google Places (New),
Mapbox, OpenStreetMap o tu propio backend, y no tiene dependencias.

[English](./README.md)

![Campo de dirección con la lista de sugerencias abierta](https://unpkg.com/@fullstackcolombia/react-address-autocomplete@0.1.0/docs/preview.png)

## DEMO

Pruébalo en tu navegador: **[probar-plugins.vercel.app/react-address-autocomplete](https://probar-plugins.vercel.app/react-address-autocomplete)**

## Instalación

```bash
npm install @fullstackcolombia/react-address-autocomplete
```

## Inicio rápido

Este ejemplo funciona sin clave, porque Photon usa datos de OpenStreetMap:

```tsx
import { AddressAutocomplete, photon } from '@fullstackcolombia/react-address-autocomplete';
import '@fullstackcolombia/react-address-autocomplete/styles.css';

const proveedor = photon();

export function Direccion() {
  return (
    <AddressAutocomplete
      provider={proveedor}
      locale="es"
      countries={['CO']}
      aria-label="Dirección"
      placeholder="Carrera 7 # 71-21, Bogotá"
      onSelect={(direccion) => console.log(direccion.city, direccion.location)}
    />
  );
}
```

El servidor público de Photon sirve para pruebas y proyectos pequeños: limita el uso intensivo y no
garantiza disponibilidad.

## Cambiar de proveedor

```tsx
import { googlePlaces, mapbox } from '@fullstackcolombia/react-address-autocomplete';

export const google = googlePlaces({ apiKey: 'TU_CLAVE' }); // activa "Places API (New)"
export const conMapbox = mapbox({ accessToken: 'TU_TOKEN' });
```

Con `createProvider` puedes conectar tu propio backend.

## Ten en cuenta

- `value` es el texto del campo; `onSelect` solo se llama al elegir una sugerencia. Así se pueden guardar
  direcciones que el proveedor no conoce, algo frecuente en Colombia.
- La clave queda visible en el navegador: restríngela a tus dominios o usa el proxy del README en inglés.
- Google y Mapbox limitan el almacenamiento de sus resultados y exigen mostrar su atribución. Lee sus
  términos antes de guardar direcciones en tu base de datos.

La [referencia completa](./README.md#-api-reference), con doce ejemplos, está en inglés.

## Licencia

MIT © [FullStack Colombia](https://fullstackcolombia.com)
