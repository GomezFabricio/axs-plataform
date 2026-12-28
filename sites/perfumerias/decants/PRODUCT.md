# Product

> Contexto de diseño del sitio de decants, el sitio a medida de un negocio de Formosa de dos socios. Sale de su diseño
> (`docs/auditoria/cambios/2027-01-feat-sitio-decants/diseño.md`, secciones 1, 12, 13, 15, 16 y 25), de `docs/modelo-de-negocio.md`
> y de `docs/anti-ia-principios.md` (las reglas que valen para todos los sitios). Lo que no dicen esos documentos está marcado como
> **(inferido)**. Los encabezados quedan en inglés porque los lee la herramienta de diseño.

## Register

brand

## Users

- **Quien visita el sitio:** una persona de Formosa que quiere probar un perfume antes de gastar en el frasco entero, o que busca
  uno para regalar. Llega casi siempre desde el celular **(inferido** del pedido mobile-first que vale para todos los sitios y de que el
  pedido se cierra por WhatsApp).
- **Quien lo mantiene:** los dos socios del negocio. Cambian precios, activan y desactivan perfumes, actualizan el número de botella y
  suben fotos desde el panel, sin pedirle nada a Axs (diseño, sección 1).

## Product Purpose

Que **la prueba se vea antes que el adjetivo**: cada decant sale de una botella identificada con un número (por ejemplo B07, impreso
también en la etiqueta del decant), la entrega es en mano en Formosa y el cliente lo ve y lo huele antes de pagar. El sitio explica
qué es un decant, deja encontrar un perfume por casa, por momento (día o noche) o por estación, y cierra con un mensaje de WhatsApp
que empieza con «Hola, vi el sitio» (lo que los socios anotan como origen).

Éxito: que el visitante entienda qué es un decant en la primera pantalla después de la portada y abra WhatsApp con el perfume y la
presentación elegidos. Un fracaso aunque funcione: que el sitio sugiera que el negocio es distribuidor oficial de una marca, o que
parezca una tienda de remate o el negro con dorado de siempre.

## Brand Personality

- **Un mostrador con la botella a la vista:** atento, tranquilo y seguro, nunca de remate. Palabras de objeto: la botella abierta, el
  frasquito de vidrio, la etiqueta con el número, la tira para oler.
- **Voz:** voseo rioplatense, cercano y nunca confianzudo. «¿Es original?» se responde con la prueba, no con el adjetivo. Las
  comparaciones son solo entre perfumes del catálogo. «Para cuándo» es solo experiencia propia, nunca una promesa. De 0 a 2 emojis en
  todo el sitio.
- **La primera vez que aparece «decant» se explica.** Por eso «Qué es un decant» va segunda, y ni la portada ni la cabecera (nombre,
  descriptor y botón) dicen «decant». El nombre del negocio lo decide el cliente: si lo lleva, es suyo.

## Brand Calibration

- **Diales.** Variación baja a media, motion bajo (estilos `suave` o `sin-animacion`; sin secuencias ni video por tramos, que son del
  lujo opcional), densidad baja.
- **Paletas.** Dos, con un solo acento cada una (`packages/secciones/src/paletas/decants.ts`):
  - `decantsBotella` (Botella, la de partida): fondo casi blanco con un leve tinte verde y el verde botella `#1E3B34` como único acento.
  - `decantsNoche` (Noche): la misma botella llevada a la noche, con el verde en claro como acento.
  - El **ámbar** (el líquido) vive solo en las fotos y el video, nunca como token. Ninguna sección va invertida: el verde carga los
    botones llenos, el logotipo y el título de la portada, no el fondo de una sección.
- **Tipografía: DM Serif Display y Hanken Grotesk** (`lib/fuentes.ts`). El serif tiene un solo peso (400) y su itálica; se usa en
  títulos de 28 px o más y en el nombre del perfume de la ficha. Todo lo demás (el nombre en la tarjeta, los precios, las notas, los
  rótulos) va en Hanken Grotesk. `font-synthesis: none`: el navegador no inventa una negrita. El paquete escribe el serif en el nombre
  de la tarjeta, en las preguntas frecuentes (las dos variantes) y en el título de la portada cuando pasa de 40 caracteres (25 px): la hoja
  del sitio (`app/globals.css`) pasa los dos primeros a Hanken y le pone un piso de 28 px al tercero, sin tocar el paquete. El producto
  grande de las promociones «vitrina» conserva el serif (es un título de 28 px o más). **Excepción medida:** el logotipo de la cabecera y del pie (24 y 26 px:
  es la marca, no un título).
- **Logotipo.** Sin logo cargado, la cabecera dibuja el nombre del sitio en el serif y en `--acento-texto`, con la gota final como un
  círculo en `--acento`, y debajo el descriptor del pie en mayúsculas espaciadas. Cambiar el nombre es cambiar un texto del panel. El
  ícono de la pestaña es la gota sola, sin inicial.
- **Radios.** Suaves, sin píldora (`app/globals.css`: 4, 12 y 6 px); la tarea 16 los miró en las capturas de las dos paletas y los dejó.

## Palabras y frases que no se usan

Se revisan antes de publicar; el panel no las hace cumplir (D21):

- «100 % originales» o «auténticos» como eslogan; «garantizado».
- «dupe», «clon», «inspirado en», «huele igual a [perfume de diseñador]».
- «imperdible», «ofertón», «últimas unidades» (salvo que el stock lo respalde).
- «exótico», «envolvente», «sofisticado».
- Promesas de cumplidos o de duración.
- Ninguna raya larga (la de dos guiones juntos) ni verbos de relleno («Elevá», «Potenciá»).

## La regla de las fotos

- Mientras no existan las fotos propias del negocio, las fotos y los giros generados (Higgsfield) se usan **sin leyenda** en
  cualquier sección: la portada, «Qué es un decant», el catálogo, los combos, los enlaces y las de lujo (D8 del rediseño de los
  sitios). Los textos de `ajustes.textosDeFotos` vienen vacíos, y vacíos el sitio no escribe «Imagen ilustrativa» ni el aviso de la
  botella; si se cargan en el panel, la leyenda vuelve.
- Cada foto generada sigue **marcada como ilustrativa** en la biblioteca: la marca no se ve, pero dice qué fotos reemplazar cuando
  lleguen las propias. Solo Axs la saca.
- **Nunca** en la foto de prueba ni junto al número de botella. Sin foto real de prueba, esa parte de la ficha no se muestra.
- Las fotos del fabricante son solo para la vista previa local: **nunca se commitean** ni se publican (D35). Esta aplicación no trae
  fotos en `public/`: las manda el CMS.
- La portada pide una foto para publicar; puede ser una generada.

## El trabajo de los socios

- **Número de botella:** cada decant sale de una botella con número («B07»). Se escribe como se quiera («b 07»): el panel lo guarda
  «B07». Cambiar de botella pide cambiar también la foto de prueba.
- **Activar y desactivar:** un perfume se ve en cuanto se guarda activo; uno inactivo no sale en el sitio. Una presentación sin precio
  no se ve (D22).
- **Fotos de prueba:** la foto real de la botella junto al decant. Aparece en la ficha solo si hay número de botella y foto de prueba.
- **El nombre y el logo:** se cargan en el panel; el sitio no se publica mientras se llame «Nombre del negocio».

## Anti-references

- El dorado sobre crema y el negro con oro de las perfumerías hechas con IA.
- Una plantilla de tienda: tres tarjetas iguales en fila, un hero con métrica, etiquetas encima de las fotos.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- Eyebrows en mayúsculas espaciadas arriba de cada sección; numeritos de sección; cues de scroll («bajá», flechas).
- Gradiente en el texto, glow, sombras negras o duras.
- Tono de remate, de distribuidor oficial o de promesa.

## Design Principles

1. **La prueba antes que el adjetivo:** la botella de la que sale el decant se ve antes que cualquier promesa.
2. **El contenido es del cliente, el diseño es de Axs:** nada visible se escribe en el código; todo llega del CMS. Los únicos textos
   del sitio son los de la vista previa que venció, el 404 y el error global (`lib/textosDeLaVistaPrevia.ts`, `lib/textosDelSitio.ts`).
3. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
4. **Una sola voz visual por página:** un acento, un sistema de radios, una modalidad (clara u oscura).

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio, y el estilo `sin-animacion` hace lo mismo (`app/globals.css`).
- Cada paleta pasa AA (4,5:1) en el texto chico y en el texto sobre el acento (un test lo mide en `packages/secciones`).
- Ningún contenedor tiene un `overflow` que suelte lo que queda quieto al bajar (`tests/sticky.test.tsx`).
- Controles táctiles de 44 px como mínimo **(inferido** de los botones del paquete).

## La vista previa en local

El botón «Vista previa» del panel y la vista al costado del editor se prueban a mano así (D59 del expediente):

- El CMS en `http://localhost:3101` con `URL_BASE_DE_VISTA_PREVIA=http://127.0.0.1:3105` y `PAYLOAD_SERVER_URL=http://localhost:3101`.
- El sitio en **otro nombre de host**, `http://127.0.0.1:3105`, con `CMS_URL=http://localhost:3101` y `URL_DEL_PANEL=http://localhost:3101`
  (sin esta, el sitio responde `frame-ancestors 'none'` y el editor deja la vista al costado en blanco).
- Con el CMS y el sitio en `localhost` con puertos distintos las cookies son del mismo host: las fotos del CMS reescriben
  `__prerender_bypass` y, al recargar, la vista previa vuelve a lo publicado. Con `127.0.0.1` para el sitio no pasa.
- `next start` anda (la cookie `Secure` de la vista previa se guarda en `127.0.0.1`). `next dev` también muestra el borrador, pero la vista al
  costado no se hidrata: el servidor de desarrollo bloquea sus recursos (`allowedDevOrigins`), así que ahí no se prueba.
