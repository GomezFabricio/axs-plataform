# Product

> Contexto de diseño de Casa Benítez, la demo a medida de una perfumería. Sale del diseño del molde de perfumerías
> (`docs/auditoria/cambios/2027-01-feat-molde-perfumerias/diseño.md`, secciones 8, 11 y 12), de `docs/modelo-de-negocio.md`
> (sección 2.4, las secciones de lujo) y de `docs/anti-ia-principios.md` (las reglas que valen para todos los sitios). Lo que no
> dicen esos documentos está marcado como **(inferido)**. Los encabezados quedan en inglés porque los lee la herramienta de diseño.

## Register

brand

## Users

- **Quien mira la demo:** el dueño de un negocio que vende (una perfumería, una tienda) y evalúa el plan a medida de Axs. Llega a
  ver qué obtiene con ese plan y con las secciones de lujo, que se venden aparte (diseño, sección 11; modelo, 2.4).
- **El público imaginario del sitio:** quien busca un perfume en el centro de Formosa y quiere probarlo antes de comprarlo. Es el
  que la demo tiene que convencer, porque eso es lo que el dueño compra.
- Se mira sobre todo en el celular **(inferido** del pedido mobile-first que vale para todos los sitios); la pasarela y el producto
  estrella tienen su versión de celular.

## Product Purpose

Mostrar lo que el plan a medida le da a un negocio: un diseño propio (paletas, tipografía, radios) sobre las secciones de catálogo, y
las dos secciones de lujo que arma Axs (la pasarela de productos con video por tramos y el producto estrella con una secuencia que
avanza con el scroll). El contenido llega del CMS como en cualquier sitio, y el cliente lo edita solo.

Es una demo y lo dice: la nota del pie, un WhatsApp que no es de nadie, la dirección «Centro de Formosa» sin número y casas y
productos inventados (diseño, sección 11).

Éxito: que el dueño que la mira pregunte por el plan a medida y por el lujo **(inferido** del propósito del modelo).

## Brand Personality

- **Una perfumería de mostrador, de tres generaciones:** atenta, sin apuro, que hace oler antes de vender. Palabras de objeto: la
  etiqueta impresa de un frasco, el mostrador de madera, la tira de papel para oler.
- Copy humano y local: nombres de Formosa, números orgánicos, voseo, sin verbos de relleno (anti-IA, sección 6).
- Distinta de la muestra genérica de perfumes (Perfumería Acosta) y de Sabrina: lo propio de la demo son las paletas, la tipografía
  y el lujo.

## Brand Calibration

- **Diales.** Variación media, motion bajo en las secciones de catálogo (`suave` o `sin-animacion`) y el movimiento fuerte solo en el
  lujo, que lo pide la persona (la secuencia avanza con su scroll; la pasarela se mueve 5 segundos o menos sola, D64). Densidad baja.
- **Paletas.** Dos, con un solo acento cada una (`packages/secciones/src/paletas/casaBenitez.ts`, D45 y D67):
  - `casaBenitezPiedra` (Piedra): gris piedra frío con un acento verde botella. El fondo tiene un poco de verde, el del vidrio.
  - `casaBenitezNoche` (Noche): la oscura, con un verde menta claro de acento y su texto sobre el acento oscuro.
  - Las dos conviven con el fondo de estudio del material de lujo (gris carbón verdoso con una luz cenital suave, sección 12).
  - Ninguna cae en el dorado sobre crema, el cliché de las perfumerías hechas con IA, ni en el fondo crema genérico (anti-IA, 1).
- **Tipografía: Libre Caslon Display y Hanken Grotesk** (`lib/fuentes.ts`). Un Caslon de cartel, de un solo peso, para los
  títulos (el contraste de la tinta de una etiqueta) y una grotesca de cortes abiertos para el texto, los precios y las notas. La
  negrita y la itálica inventadas están apagadas (`font-synthesis: none`).
- **Radios.** Secos, también en los botones: 2 px (`app/globals.css`, D67). Hoy no llegan a todo (D68): las tarjetas de las
  opiniones y del contacto tienen su radio escrito en el paquete (20 y 22 px) y el botón flotante es redondo. Corregirlo es de la
  revisión final, porque cambia también los sitios genéricos.
- **Cabecera.** La genérica del paquete, en el flujo de la página.

## Anti-references

- El dorado sobre crema y el negro con oro de las perfumerías hechas con IA.
- Una plantilla de tienda: tres tarjetas iguales en fila, un hero con métrica, etiquetas encima de las fotos.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- Eyebrows en mayúsculas espaciadas arriba de cada sección; numeritos de sección; cues de scroll («bajá», flechas).
- Gradiente en el texto, glow, sombras negras o duras.
- Em-dash en cualquier texto visible.

## Design Principles

1. **El lujo se gana su lugar:** la pasarela y el producto estrella son material (imagen grande, de borde a borde), no un tema; el
   texto nunca va encima del video.
2. **Sin material, igual se ve bien:** las dos secciones de lujo tienen su versión estática con las fotos del CMS, que es lo que
   se ve hasta la tarea 14, con menos movimiento, con ahorro de datos o con una conexión lenta.
3. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
4. **El contenido es del cliente, el diseño es de Axs:** nada visible se escribe en el código; todo llega del CMS. Los únicos textos
   del sitio son los de la vista previa que venció (`lib/textosDeLaVistaPrevia.ts`).
5. **Una sola voz visual por página:** un acento, un sistema de radios, una modalidad (clara u oscura).

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio, y el estilo `sin-animacion` hace lo mismo (`app/globals.css`): las dos secciones de lujo
  quedan en su versión estática.
- Cada paleta pasa AA (4,5:1) en el texto chico y en el texto sobre el acento (un test lo mide en `packages/secciones`).
- Ningún contenedor tiene un `overflow` que suelte el lienzo fijo del producto estrella (`tests/sticky.test.tsx`).
- Controles táctiles de 44 px como mínimo **(inferido** de los botones del paquete).
