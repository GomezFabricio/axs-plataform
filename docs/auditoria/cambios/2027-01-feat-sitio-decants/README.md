# Sitio a medida de un negocio de decants

**Tipo:** feat
**Estado:** diseño (2026-12-20), sin plan de tareas y sin implementar
**Nivel de ceremonia:** Completo
**Estructural:** true (suma campos a la colección compartida `productos` y a `medios`, vuelve opcionales el
género y la familia, extiende la sección compartida `catalogo`, suma un molde a medida con tres secciones
exclusivas y una aplicación nueva)
**Rama:** a definir al escribir el plan. El código depende del molde de perfumerías (proyecto 4b), que hoy
vive en `feat/molde-marca-personal` sin fusionar: la rama de este cambio sale de esa línea cuando el 4b
cierre, no de `develop`.
**Áreas afectadas:**
- `packages/cms-client/src/catalogo/` (vocabulario de producto, claves, molde `decants` y sus exclusivas,
  plantilla) y `src/contrato.ts`;
- `packages/secciones/` (catálogo con grupos de filtros y ficha extendida, la marca de foto ilustrativa en
  toda sección que dibuja un producto, el marcador `{casa}` y un detalle del material de la pasarela);
- `apps/cms/src/collections/Productos.ts` y `Medios.ts`, `apps/cms/src/secciones/` (bloques, armado,
  reglas, ajustes) y `apps/cms/src/migrations/`;
- `sites/perfumerias/decants/` (nueva);
- `docs/arquitectura/overview.md` (al construir).

**Autoridad:** Fabricio aprobó el 2026-12-20 el enfoque, los campos nuevos del producto, las secciones
propias, los filtros, la ficha, las opiniones ocultas, el lujo opcional con video filmado, los choques del
brief ya resueltos y el uso provisorio de fotos generadas con IA. El resto lo decidió Axs y lleva la marca
**[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]**.

---

## Qué

El sitio a medida de un negocio de Formosa que vende decants de 5 y 10 ml de perfumes, mayormente
árabes, y frascos cerrados cuando hay stock. Es el primer cliente real a medida del rubro perfumerías.

- **Una aplicación propia** en `sites/perfumerias/decants`, sobre `packages/secciones` y la colección
  `productos`, como Casa Benítez. El nombre del negocio está pendiente: la carpeta, el molde y el slug son
  neutros, y el nombre y el logo se cargan desde el panel.
- **El producto suma**, en la colección compartida: «para cuándo» (momento y estación), el número de
  botella, una segunda foto (el decant junto a la botella) y las notas simples.
- **Tres secciones propias:** «Qué es un decant», «Cómo pedir» y «Combos» (nace oculta).
- **El catálogo** con filtros por casa, momento y estación, y una ficha con las dos fotos, las notas, para
  cuándo, el número de botella, las presentaciones con precio y la consulta por WhatsApp.
- **Las fotos generadas con IA**, provisorias, con una regla que las marca y las deja fuera de toda prueba.
- **El lujo, opcional:** la pasarela con el video filmado de la apertura y el fraccionado de una botella.

## Por qué

- El ángulo del negocio es «la botella a la vista»: cada decant sale de una botella identificada que el
  cliente puede ver. El sitio existe para mostrar esa prueba, y la plataforma necesita los campos para
  guardarla.
- Es el primer cliente a medida que vende productos. Lo que se sume al producto sirve a los demás sitios
  del rubro (Acosta, Casa Benítez y los que vengan).
- El plan a medida justifica su precio con diseño propio, secciones exclusivas y el lujo (modelo de
  negocio, secciones 2.2 y 2.4).

## Alcance

**Entra:** los campos nuevos de producto y su migración; el campo «Generada con IA» de las fotos y sus
reglas; género y familia opcionales; el catálogo compartido con grupos de filtros configurables, la ficha
extendida y el ocultado de presentaciones sin precio; el marcador `{casa}`; el molde `decants` con sus tres
exclusivas, su plantilla, sus paletas y su tipografía; la aplicación del sitio con su cabecera de
logotipo; la especificación del video de lujo y el lugar donde va; tests y documentos.

**No entra:** tienda, carrito, stock y cobro a los visitantes; envíos; la publicación con dominio propio
(proyecto 8); la carga del catálogo real (la hacen los socios con Axs desde el panel); el rodaje y la
edición del video (lo produce Axs con los socios); una dirección propia por perfume (pregunta abierta);
detectar en el archivo si una foto fue generada.

## Datos pendientes del cliente

Nombre, dominio, WhatsApp e Instagram; precios de 10 ml, de los frascos y de los combos; los combos; género
y familia olfativa; medios de pago y zona de entrega; fotos reales y el video de apertura; «para cuándo» de
Amber Oud Gold Edition; confirmar Khamrah Waha. El diseño funciona sin ellos (`diseño.md`, sección 20) y el
sitio no se publica hasta tener los que piden las reglas de publicación.

## Dependencias

- **Del proyecto 4b** (molde de perfumerías, `2027-01-feat-molde-perfumerias`): la colección `productos`,
  `campoPrecio` con promoción, las secciones de catálogo, promociones y lujo, el armado de productos en
  el endpoint, el manifiesto del material y la aplicación de Casa Benítez como modelo de sitio a medida
  que vende.
- **Del proyecto 4** (molde de marca personal): la plantilla y la regla del texto de ejemplo, la matriz de
  contraste de D83, `ImagenOSilueta`, `Precio` y la cabecera genérica.
- **Del proyecto 8** (publicación): dominio propio, despliegue, almacenamiento del material de lujo y la
  base de la vista previa por cliente (`diseño.md`, sección 19).

## Documentos

- `diseño.md`: el diseño.
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: se escribe con el plan, después de que Fabricio responda las preguntas de cierre del diseño.

## Parámetros

Ninguno nuevo. El umbral de los filtros (sección 9 del diseño) y el máximo de notas simples son reglas del
diseño, no decisiones de negocio que cambien sin cambiar el producto. Los textos (el de la foto
ilustrativa, los mensajes de WhatsApp) son contenido del sitio y se editan en el panel.

## Riesgos

- **Una foto generada se sube sin marcar.** El sistema no la detecta solo. Las sube Axs, el cliente no
  puede desmarcarla y la regla deja la marca a la vista donde se use.
- **El cambio compartido rompe Acosta o Casa Benítez.** Género y familia opcionales y el catálogo
  extendido tocan su contrato. Un test compara su contenido publicado antes y después.
- **La prueba queda vieja:** se termina la botella B07, se abre la B12 y la foto de prueba sigue siendo
  la de la anterior. Una regla pide cambiar la foto al cambiar el número.
- **El sitio se parece a la demo de Casa Benítez** (verde botella y Hanken Grotesk en las dos). Se separan
  por el fondo, el serif y la composición; se mira en las capturas.
