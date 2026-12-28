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
- **Quien lo mantiene:** los dos socios del negocio. Cambian precios, activan y desactivan perfumes, suben
  fotos desde el panel, sin pedirle nada a Axs (diseño, sección 1).

## Product Purpose

Que **la prueba se vea antes que el adjetivo**: en la ficha de cada perfume se ve el decant junto al frasco del que sale, y la entrega
es en mano en Formosa. El sitio no promete que se huela o se pague en la entrega, porque cuando el negocio ofrezca envíos a otros
lugares eso ya no valdría; tampoco muestra ningún número de botella, porque una etiqueta no prueba nada (D29 del rediseño de los
sitios). Se vende el decant y también el frasco cerrado, y el sitio lo dice sin condiciones. «Qué es un decant» dice cuánto rinde cada
medida: unas 60 atomizaciones el de 5 ml y unas 120 el de 10 ml. Si el visitante no sabe qué elegir, la ayuda del
catálogo le ofrece unas muestras preparadas, solo si está en Formosa (el texto lo dice así: «Si estás en Formosa, escribinos…»). El sitio explica
qué es un decant, deja encontrar un perfume por casa, por momento (día o noche) o por estación, y cierra con un mensaje de WhatsApp
que empieza con «Hola, vi el sitio» (lo que los socios anotan como origen).

Éxito: que el visitante entienda qué es un decant en la primera pantalla después de la portada y abra WhatsApp con el perfume y la
presentación elegidos. Un fracaso aunque funcione: que el sitio sugiera que el negocio es distribuidor oficial de una marca, o que
parezca una tienda de remate o el negro con dorado de siempre.

## Brand Personality

- **Un mostrador con la botella a la vista:** atento, tranquilo y seguro, nunca de remate. Palabras de objeto: la botella abierta, el
  frasquito de vidrio, la tira para oler.
- **Voz:** voseo rioplatense, cercano y nunca confianzudo. «¿Es original?» se responde con la prueba, no con el adjetivo. Las
  comparaciones son solo entre perfumes del catálogo. «Para cuándo» es solo experiencia propia, nunca una promesa. De 0 a 2 emojis en
  todo el sitio.
- **La primera vez que aparece «decant» se explica.** Por eso «Qué es un decant» va segunda, y ni la portada ni la cabecera (nombre,
  descriptor y botón) dicen «decant». El nombre del negocio lo decide el cliente: si lo lleva, es suyo.

## Brand Calibration

La dirección es la A de la maqueta aprobada (`direccion-a-v5.html`, D5 y D7 del rediseño de los sitios): «vidriera de día», la página
clara con el verde botella como único acento y una banda verde muy oscura de estudio donde está el material.

- **Diales.** Variación baja a media, densidad baja. Motion bajo en la parte clara (estilos `suave` o `sin-animacion`): las fotos grandes
  se acercan al entrar y nada más. La excepción son los **giros** de la portada y de la sección de lujo: cada perfume gira en bucle de
  ida y vuelta, sin fin, mientras se ve, con un control «Pausar el giro» / «Seguir el giro» que los pausa a todos a la vez (WCAG 2.2.2,
  D7 y D17 del rediseño). Con menos movimiento o `sin-animacion` no arranca ninguno solo: queda el cuadro quieto y «Ver el giro» pone
  en bucle solo ese. Con ahorro de datos o una conexión lenta no hay video: queda el cuadro, sin control. La pausa no se guarda entre
  visitas.
- **Paletas.** Dos, con un solo acento cada una (`packages/secciones/src/paletas/decants.ts`):
  - `decantsBotella` (Botella, la de partida): fondo casi blanco con un leve tinte verde y el verde botella `#1E3B34` como único acento.
  - `decantsNoche` (Noche): la misma botella llevada a la noche, con el verde en claro como acento.
  - El **ámbar** (el líquido) vive solo en las fotos y el video, nunca como token. El verde carga los botones llenos, el logotipo y los
    títulos.
  - **La banda de estudio es la única excepción a «ninguna sección va invertida»** (D7 del rediseño): la portada con giro y la sección
    de lujo de giros van sobre el verde botella llevado al tono del estudio de los videos (`--estudio` y sus cinco variables,
    `paletas/estudio.ts`), igual en las dos paletas porque viene horneado en el video. Sobre la banda, el texto es claro y lo lleno se
    invierte: claro con el texto en `--estudio`, nunca en `--acento` (el de Noche es claro). La cabecera y el botón flotante toman el
    color del estudio mientras pasan por encima (`<html data-sobre-estudio>`), sin moverse. El resto de la página queda claro.
- **Tipografía: Piazzolla y Archivo** (`lib/fuentes.ts`, de `next/font/google`, DP11 del rediseño). Piazzolla es un serif de libro con
  eje óptico (`opsz`) y todos los pesos: los títulos (560), el logotipo (640) y, en itálica, el énfasis de un título. Archivo, con su
  eje de ancho (`wdth`), va en todo lo demás: el texto, el nombre en la tarjeta del catálogo y las preguntas frecuentes (la hoja del
  sitio le cambia la fuente al paquete en esos dos lugares, como la maqueta), los rótulos. **Las cifras** que el paquete marca con
  `data-cifra` (precios, «5 ml», números de paso) van angostas y gruesas (`font-stretch: 66%`, 760, números tabulares; los de
  paso, 62 % y 800), como la etiqueta impresa de un decant; las palabras del precio («desde») quedan en el ancho del texto. Se
  precarga solo Piazzolla.
- **Cabecera.** Pegada arriba, de 76 px como mínimo (64 en el celular, `--alto-minimo-de-cabecera`): el logotipo, el menú y el botón de
  WhatsApp. Si crece con su contenido (un descriptor en dos líneas, un nombre largo), la página descuenta lo que mide
  (`--alto-de-cabecera`, que escribe `components/MarcaSobreElEstudio.tsx`). El menú
  lleva a las secciones de `menuDeLaCabecera` del molde (el catálogo, «Cómo pedir» y las preguntas) que la página muestra, con el
  título de cada una (D23 del rediseño); en el celular no se ve.
- **Logotipo.** Sin logo cargado, la cabecera dibuja el nombre del sitio en Piazzolla y en `--acento-texto`, con la gota final como un
  círculo del mismo color, y debajo el descriptor del pie en mayúsculas espaciadas. Cambiar el nombre es cambiar un texto del panel. El
  ícono de la pestaña es la gota sola, sin inicial. Mientras el nombre del negocio no esté definido, el sitio se llama «Decants» (D5).
- **Radios y escala.** Suaves, sin píldora (`app/globals.css`: 4, 12 y 6 px), y la escala de la maqueta como tokens (`--tamano-*`).

## Palabras y frases que no se usan

Se revisan antes de publicar; el panel no las hace cumplir (D21):

- «100 % originales» o «auténticos» como eslogan; «garantizado».
- «dupe», «clon», «inspirado en», «huele igual a [perfume de diseñador]».
- «imperdible», «ofertón», «últimas unidades» (salvo que el stock lo respalde).
- «exótico», «envolvente», «sofisticado».
- Promesas de cumplidos o de duración.
- Ninguna raya larga (la de dos guiones juntos) ni verbos de relleno («Elevá», «Potenciá»).

## La regla de las fotos

- Mientras no existan las fotos propias del negocio, las fotos de los frascos y de los decants y los giros se generan con **Higgsfield**
  a partir de la foto del fabricante, para que cada frasco sea igual al real; en los giros flotan las notas del perfume, y las cítricas
  o jugosas llevan gotitas (D5 del rediseño). Solo decants usa Higgsfield.
- Se usan **sin leyenda** en cualquier sección: la portada, «Qué es un decant», el catálogo, los combos, los enlaces y las de lujo (D8
  del rediseño). Los textos de `ajustes.textosDeFotos` vienen vacíos, y vacíos el sitio no escribe «Imagen ilustrativa» ni el aviso de
  la botella; si se cargan en el panel, la leyenda vuelve.
- Cada foto generada sigue **marcada como ilustrativa** en la biblioteca: la marca no se ve, pero dice qué fotos reemplazar cuando
  lleguen las propias. Solo Axs la saca.
- **Nunca** en la foto de prueba. El sitio no muestra ningún número de botella (D29). La ficha del catálogo «vitrina», la que usa decants, no muestra la foto
  de prueba (DP5 del rediseño: la maqueta no la usa) **[a confirmar por Fabricio]**: muestra la foto del perfume y la del decant.
- Las fotos del fabricante y el material de Higgsfield son solo para la vista previa local: **nunca se commitean** ni se publican sin
  permiso (D35 del sitio de decants, ADR-007). Esta aplicación no trae fotos en `public/`: las manda el CMS, y el material de los giros
  va en `public/lujo/`, fuera de git.
- La portada pide una foto para publicar; puede ser una generada.

## El trabajo de los socios

- **Número de botella:** ya no existe para el sitio (D29): el panel no lo ofrece y ninguna parte del sitio lo dibuja. El campo sigue
  en la colección, escondido, y lo que ya tenía guardado no se pierde.
- **Activar y desactivar:** un perfume se ve en cuanto se guarda activo; uno inactivo no sale en el sitio. Una presentación sin precio
  no se ve (D22).
- **Fotos de prueba:** la foto real de la botella junto al decant. La ficha de la grilla la muestra si hay foto de prueba (con su frase,
  sin número); la de la vitrina, que es la del sitio, no la muestra (a confirmar por Fabricio, arriba).
- **El nombre y el logo:** se cargan en el panel; el sitio no se publica mientras se llame «Nombre del negocio».

## Anti-references

- El dorado sobre crema y el negro con oro de las perfumerías hechas con IA.
- Una plantilla de tienda: tres tarjetas iguales en fila, un hero con métrica, etiquetas encima de las fotos.
- Inter como fuente; Fraunces o Instrument Serif como serif.
- Eyebrows en mayúsculas espaciadas arriba de cada sección; numeritos de sección; cues de scroll («bajá», flechas).
- Gradiente en el texto, glow, sombras negras o duras.
- Tono de remate, de distribuidor oficial o de promesa.

## Design Principles

1. **La prueba antes que el adjetivo:** lo que el negocio puede mostrar de verdad (el decant junto al frasco del que sale) va antes
   que cualquier promesa. Un número de botella no prueba nada y no se muestra, y nada del sitio depende de que la entrega sea en mano
   (D29).
2. **El contenido es del cliente, el diseño es de Axs:** nada visible se escribe en el código; todo llega del CMS. Los únicos textos
   del sitio son los de la vista previa que venció, el 404 y el error global (`lib/textosDeLaVistaPrevia.ts`, `lib/textosDelSitio.ts`).
3. **Cuando dudes, quitá, no agregues** (anti-IA, sección 0).
4. **Una sola voz visual por página:** un acento, un sistema de radios, una modalidad (clara u oscura).

## Accessibility & Inclusion

- `prefers-reduced-motion` obligatorio, y el estilo `sin-animacion` hace lo mismo (`app/globals.css`). Los giros, que se mueven solos
  más de 5 segundos, tienen su control de pausa (WCAG 2.2.2).
- Cada paleta pasa AA (4,5:1) en el texto chico y en el texto sobre el acento (un test lo mide en `packages/secciones`).
- Ningún contenedor tiene un `overflow` que suelte lo que queda quieto al bajar, la cabecera y la pista de los giros
  (`tests/sticky.test.tsx`).
- Sobre la banda de estudio el foco es claro (`app/globals.css`).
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

## El material de los giros en local

El manifiesto (`lib/lujo/manifiesto.ts`) nombra los cinco giros, pero el material no está en git (ADR-007): vive en
`.superpowers/sdd/rediseno/material-decants/` de la copia principal. Antes de construir o de levantar el sitio hay que traerlo:

    pnpm --filter @axs/decants lujo:traer <carpeta del material>

Copia los 40 archivos a `public/lujo/` solo si cada suma coincide con `lib/lujo/material.sha256`. Sin él:

- `pnpm build` se frena antes de `next build` (`pruebas/lujo/verificar.mjs`) y dice qué falta y qué correr.
- `pnpm dev` y `pnpm start` no pasan por esa verificación: el sitio arranca, pero los videos y los cuadros de los giros que pide el
  manifiesto dan 404 y no hay aviso.
