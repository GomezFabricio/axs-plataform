# Decisiones: molde de marca personal

Registro append-only. Cada entrada: fecha, qué se decidió y por qué. Las decisiones de producto que
Fabricio delegó el 2026-12-17 llevan la marca **[Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las que más conviene revisar están
resumidas en `.superpowers/sdd/preguntas-4-y-4b.md`.

---

## D1: Fabricio delega las decisiones de producto (2026-12-17)

Fabricio, el 2026-12-17: "Tienes libertad de desicion, luego corregimos si es necesario, avanza
tambien con la 4 y 4b." **Qué:** el diseño decide toda pregunta de producto abierta y la marca para
revisarla en una pasada. **Por qué:** que ninguna tarea quede frenada esperando una respuesta.

## D2: Trece tipos en el catálogo del molde (2026-12-17)

Los 7 de catálogo del proyecto 3 más 6 nuevos: `portada`, `galeria`, `enlaces`, `cifras`,
`propuestas` y `contenidos`, cada uno con dos variantes. **Por qué:** el modelo pide propuestas,
marcas, galería, redes y el núcleo; cifras y contenidos son lo primero que una marca le pregunta a
un creador. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D3: Solo la portada es obligatoria; mínimo de 3 visibles (2026-12-17)

**Por qué:** la portada es lo único sin lo cual la página no se entiende; el botón flotante de
WhatsApp ya garantiza el contacto. Con 3 (portada y dos más) un creador que empieza no tiene que
inventar contenido. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D4: Un tipo no se repite, también en el genérico (2026-12-17)

Se mantiene la regla 2 del proyecto 3. **Por qué:** dos secciones iguales seguidas rompen la regla de
familias y el catálogo de 13 alcanza para cualquier cantidad de lugares. Resuelve la ambigüedad que
anotó el relevamiento del proyecto 3 ("¿dos galerías?"). [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D5: Un lugar es una sección visible (2026-12-17)

Las ocultas no ocupan lugar; cabecera, pie, bandera y botón flotante tampoco; la portada sí.
**Por qué:** así el cliente prepara una sección oculta y la cambia por otra cuando quiere, que es lo
que promete el modelo. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D6: Cinco lugares al empezar (2026-12-17)

`lugaresPorMolde.marcaPersonal` nace en 5, editable de 3 a 13. **Por qué:** el modelo dice entre 4 y
6; 5 cubre lo que pide una marca y deja la sexta como primera venta del extra "Sección adicional".
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D7: Los lugares adicionales son un dato del cliente, no del sitio (2026-12-17)

Número en `clientas`, solo para `clientas.editar`. **Por qué:** es un dato comercial que no tiene que
pasar por borrador ni versiones; el proyecto 5 lo suma al cobrar el extra. [Propuesta]

## D8: Bajar el parámetro no toca lo publicado (2026-12-17)

La regla corre al publicar. **Por qué:** recortar o despublicar un sitio en vivo por un cambio de
parámetro sería peor que un sitio con un lugar de más hasta su próxima publicación. [Decidido por
Axs el 2026-12-17, a confirmar por Fabricio]

## D9: Cuatro paletas con nombres de Formosa, una oscura (2026-12-17)

Lapacho, Bañado, Laguna y Noche. **Por qué:** el alta elige la paleta más cercana a los colores del
cliente, así que hacen falta tonos distintos; la oscura es la que más piden moda y noche, y sigue
siendo una modalidad por página; los nombres locales se recuerdan y se alejan del cliché. Los
valores los cierra la tarea de diseño con capturas. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D10: Newsreader y Schibsted Grotesk para el molde (2026-12-17)

**Por qué:** distinta de la de Sabrina, fuera de la lista prohibida y con el contraste serif y
grotesca que piden las reglas anti-IA. La tarea de diseño puede proponer otra con capturas.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D11: El logo no tiene silueta: sin logo, el nombre escrito (2026-12-17)

**Por qué:** un rectángulo vacío arriba de todo hace ver el sitio roto, y un nombre bien compuesto ya
es una marca terminada; el logo queda opcional para siempre. Interpreta "siluetas en lugar de fotos
y logo" del modelo (6.2). [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D12: La silueta vive en la biblioteca, con foto nula en el contrato (2026-12-17)

Un solo componente, `ImagenOSilueta`; los esquemas de catálogo aceptan `imagen: null`; una regla de
publicación exige la foto. **Por qué:** una sola pieza para todas las secciones, y la garantía de que
el público nunca ve una silueta queda en el servidor. Se descartaron fotos de relleno reales: se
podrían publicar sin que nadie lo note. [Propuesta]

## D13: El sitio nace de una plantilla en código, al crearlo sin secciones (2026-12-17)

Hook de `sitios` en `create`: si `secciones` llega vacía y el molde tiene plantilla, la llena con
`{nombre}` y `{marca}` reemplazados y guarda esos datos en `generacion`. Nace en borrador. **Por
qué:** Axs lo usa hoy desde el panel y el alta (proyecto 6) mañana con la misma función; la
plantilla en código no cambia por accidente y la regla de ejemplo compara contra algo fijo.
[Propuesta]

## D14: Nada de ejemplo al público, campo por campo (2026-12-17)

Una sección visible no se publica con un texto `aReemplazar` igual al de la plantilla ni con una foto
obligatoria vacía; un elemento de lista de ejemplo cuenta igual. Los rótulos (`aceptable`) pueden
quedar. **Por qué:** el modelo pone como fracaso publicar contenido de ejemplo a nombre del cliente,
y un testimonio inventado publicado es engañoso; campo por campo, el cliente ve qué le falta.
Precisa la Propuesta del modelo (6.2) "se ocultan o se le marcan para revisar": se marcan, y no se
publican hasta cambiarlas. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D15: Sitio nuevo con cinco visibles: portada, sobre mí, propuestas, testimonios, contacto (2026-12-17)

Las otras ocho nacen ocultas con su texto de ejemplo. **Por qué:** es lo que una marca le pide a un
creador y el orden pasa la regla de familias. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D16: Sin contador animado en las cifras (2026-12-17)

**Por qué:** es un tell reconocible y no comunica nada. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D17: Las cifras son texto, no número (2026-12-17)

**Por qué:** el creador escribe "12,8 mil" como lo dice, y no hay redondeos que vuelvan "perfecto"
un número. [Propuesta]

## D18: Contenidos enlaza a la red, no reproduce video (2026-12-17)

**Por qué:** el sitio no aloja los videos del creador (pesan y viven en su red), y la portada con un
enlace alcanza para llevar al visitante. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D19: Precio con "Desde" y "A consultar", textos en el sitio (2026-12-17)

`campoPrecio` con `monto` opcional y `desde`; los textos "Desde" y "A consultar" en
`ajustes.textosDePrecios`. Lo hereda el molde de perfumerías, que le suma el precio promocional.
**Por qué:** muchos creadores no publican precio; y ningún componente escribe un texto visible
(proyecto 3). [Propuesta]

## D20: Las secciones existentes no suman variantes (2026-12-17)

**Por qué:** el proyecto ya suma doce variantes; las de las secciones existentes, cuando un cliente
real las pida. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D21: La aplicación genérica vive en `sites/genericos/` (2026-12-17)

**Por qué:** `sites/<rubro>/<cliente>/` es para los a medida; esta sirve a todos los rubros.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D22: El sitio sale del subdominio; un molde a medida da 404 (2026-12-17)

`resolverSlug(host)` con `DOMINIO_DE_SITIOS`; dominios propios con el proyecto 8 sobre la misma
función. Slugs reservados rechazados en `clientas`. **Por qué:** el modelo pide que todo sitio nazca
en un subdominio y que el ruteo se resuelva temprano (sección 10); un sitio a medida no se dibuja
con la biblioteca genérica. [Propuesta]

## D23: Cabecera genérica sin menú (2026-12-17)

Nombre o logo y un botón. **Por qué:** con 3 a 6 secciones un menú es ruido y en el celular sería una
hamburguesa más. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D24: El 404 de la aplicación genérica tiene un texto escrito (2026-12-17)

"No encontramos este sitio.", única excepción del test de textos escritos, hasta la página de "sitio
no disponible" del proyecto 5. **Por qué:** sin sitio no hay CMS del cual leer el texto, y la
página de Next viene en inglés. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D25: Sin "Hecho con Axs" en el pie (2026-12-17)

**Por qué:** es una decisión de marketing de la vidriera (proyecto 7). [Decidido por Axs el
2026-12-17, a confirmar por Fabricio]

## D26: Sabrina suma galería, contenidos, cifras y enlaces (2026-12-17)

Disponibles en su molde, no agregadas a su página. **Por qué:** el plan a medida puede sumar
secciones de su rubro (modelo, 2.2); portada y propuestas no le agregan nada porque tiene las suyas.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D27: Sitio de muestra: Rocío Villalba, viajes por Formosa, con fotos generadas (2026-12-17)

Para capturas y como base de la vidriera; las fotos de las capturas son degradés generados por la
carga, nunca publicadas. **Por qué:** el paisaje luce todas las secciones y es local; una foto de
stock de una persona real presentada como creadora inventada sería engañosa. Las fotos reales, con el
proyecto 7. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D28: Lo que este proyecto le extiende al proyecto 3 (2026-12-17)

`Molde.plan`; `ajustes.molde` y `cabecera.logo`; fotos de catálogo con nulo en el contrato; regla 10
con mínimo por lista y regla 6 con dos listas más; `urlDelSitio` por subdominio y `{slug}` en la base
de la vista previa. **Por qué:** son los puntos donde el molde genérico necesita algo que el proyecto
3 no tenía, sin cambiar su arquitectura. [Propuesta]
