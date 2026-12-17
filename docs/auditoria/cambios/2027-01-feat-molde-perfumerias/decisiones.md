# Decisiones: molde de perfumerías

Registro append-only. Cada entrada: fecha, qué se decidió y por qué. Las decisiones de producto que
Fabricio delegó el 2026-12-17 llevan la marca **[Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las que más conviene revisar están en
`.superpowers/sdd/preguntas-4-y-4b.md`.

---

## D1: Fabricio delega las decisiones de producto (2026-12-17)

Fabricio, el 2026-12-17: "Tienes libertad de desicion, luego corregimos si es necesario, avanza
tambien con la 4 y 4b." **Qué:** el diseño decide toda pregunta de producto abierta y la marca.
**Por qué:** que ninguna tarea quede frenada esperando una respuesta.

## D2: Los productos son una colección propia (2026-12-17)

Una fila por producto, con su cliente, y no una lista dentro de una sección. **Por qué:** una
perfumería maneja cientos de referencias; varias secciones muestran los mismos productos; cada
versión del sitio copiaría el catálogo; y la tienda futura necesita esta abstracción (modelo,
sección 4). [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D3: Un producto se ve al guardarlo, sin pasar por publicar (2026-12-17)

Para sacarlo del sitio se desmarca `activo`. **Por qué:** los precios cambian todos los meses y
publicar el sitio por cada uno sería un trámite; la estructura de la página sí sigue con borrador.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D4: Género y familia olfativa, listas cerradas (2026-12-17)

Tres géneros y nueve familias, con etiquetas en `cms-client` que viajan en el contrato. **Por qué:**
los filtros necesitan valores fijos, y así ningún componente escribe la etiqueta. [Decidido por Axs
el 2026-12-17, a confirmar por Fabricio]

## D5: Máximo de 300 productos por cliente, como parámetro (2026-12-17)

**Por qué:** protege el peso del catálogo y la base; es más de lo que tiene una perfumería grande de
la ciudad. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D6: Permisos `productos.ver` y `productos.editar`, normales, de nivel cliente (2026-12-17)

La migración los suma a todo perfil con `sitio.editar`. **Por qué:** quien hoy edita el sitio tiene
que poder cargar productos; el mismo criterio que `sitio.publicar` en el proyecto 3. [Propuesta]

## D7: La consulta es la acción de la sección, con mensaje armado (2026-12-17)

`accion` y `mensajeDeConsulta` con `{producto}` y `{presentacion}` en cada sección que muestra
productos. **Por qué:** es "una sección muestra algo y tiene una acción" (modelo, sección 4); cuando
exista la tienda, cambia la acción y no los productos. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D8: Promoción con fecha opcional, que vence en hora de Argentina (2026-12-17)

Sin fecha, vale hasta que se quita. La vigencia la decide el endpoint con la función de la bandera.
**Por qué:** la mayoría tienen fecha, algunas son "hasta agotar". [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D9: Sin porcentaje de descuento en una etiqueta (2026-12-17)

Precio anterior tachado y precio de promoción, debajo de la foto. **Por qué:** el "-20 %" sobre la
foto es la pill que prohíben las reglas anti-IA. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D10: Catorce tipos en el molde, seis lugares, seis visibles al nacer (2026-12-17)

Portada, destacados, catálogo, promociones, local y contacto visibles; afuera cifras, propuestas y
contenidos. **Por qué:** es lo que una perfumería necesita mostrar primero, en el tope del rango del
modelo. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D11: "Presentación" como etiqueta de `sobreMi` (2026-12-17)

Para todos los moldes. **Por qué:** Payload tiene una etiqueta por tipo de bloque, y "Sobre mí" no le
sirve a un negocio. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D12: Paletas Azahar, Iris y Oud; Bodoni Moda y Jost (2026-12-17)

**Por qué:** tres climas distintos para el alta, lejos del dorado sobre crema; un didone es el
lenguaje de la perfumería y no se parece a marca personal. Los valores los cierra la tarea de diseño.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D13: Productos sin marco de tarjeta (2026-12-17)

Foto sobre `--superficie` y texto debajo, agrupados por espacio. **Por qué:** una grilla de productos
es lo esperado en un catálogo; sin borde ni sombra no cae en "tres tarjetas iguales en fila".
[Propuesta]

## D14: Filtros solo con 9 productos o más y dos valores distintos (2026-12-17)

**Por qué:** con pocos productos los filtros estorban. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D15: Promociones automáticas; sin vigentes, la sección no se dibuja ni frena (2026-12-17)

**Por qué:** la promoción se carga una vez en el producto; frenar una publicación o mostrar una
sección vacía porque se terminó una promoción es peor. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D16: Local sin mapa incrustado (2026-12-17)

Un botón abre el mapa del teléfono. **Por qué:** un mapa de terceros pesa, trae seguimiento y atrapa
el scroll en el celular. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D17: Seis productos de ejemplo al crear un sitio de perfumes (2026-12-17)

Activos, sin foto, marcados; no se publica con ellos activos y el endpoint público nunca los entrega.
**Por qué:** una perfumería que ve su sitio con el catálogo vacío no entiende lo que compra.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D18: Las secciones de lujo: Axs arma, el cliente muestra, mueve y edita textos (2026-12-17)

Sumar o quitar la sección y armar sus diapositivas pide `clientas.editar`; el cliente la oculta, la
mueve y edita títulos, textos y sus productos. **Por qué:** es la división del modelo (2.4): la
animación la toca solo Axs, el contenido no. [Decidido por Axs el 2026-12-17, a confirmar por
Fabricio]

## D19: La clave de material es texto validado contra el molde (2026-12-17)

**Por qué:** sumar un producto al lujo es un extra pago que no debería pedir una migración de la base.
[Propuesta]

## D20: El escenario es material con fondo horneado, no transparencia (2026-12-17)

**Por qué:** el vidrio de un frasco no se recorta limpio, y la transparencia en video necesita dos
formatos; el escenario se trata como una foto de borde a borde, con el texto siempre afuera.
[Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D21: La demo es Casa Benítez, perfumería inventada, a medida, sin exclusivas (2026-12-17)

**Por qué:** un apellido común de Formosa la hace creíble; lo propio de la demo son las paletas, la
tipografía y el lujo, que es lo que se quiere vender. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D22: La demo dice que es una demo, sin dirección con número (2026-12-17)

Nota en el pie, WhatsApp de Axs, "Centro de Formosa". **Por qué:** que nadie la confunda con un
negocio real. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D23: Casas y productos inventados en la demo, con frascos propios (2026-12-17)

Cinco frascos de vidrio comprados por mayor, con etiquetas de las casas inventadas; los otros 13
productos con fotos fijas generadas con IA. La prueba con un producto real se hace en privado.
**Por qué:** usar marcas y frascos ajenos en publicidad de Axs es un riesgo innecesario; una
etiqueta propia es además la mejor prueba de que no se deforma. [Decidido por Axs el 2026-12-17, a
confirmar por Fabricio]

## D24: El material de lujo vive fuera de git (2026-12-17)

El repo guarda el manifiesto y las sumas; los archivos se traen con un comando que las verifica.
**Por qué:** unos 30 MB por demo que quedarían para siempre en la historia con cada clip rehecho; el
almacenamiento de producción lo decide el proyecto 8. [Decidido por Axs el 2026-12-17, a confirmar
por Fabricio]

## D25: Un solo encuadre cuadrado para todo el material (2026-12-17)

1440 px con el producto en la mitad central. **Por qué:** el mismo archivo sirve recortado en
escritorio y en el celular, y se produce una sola vez. [Propuesta]

## D26: El lujo se ofrece en el lanzamiento solo si pasa la prueba (2026-12-17)

El código y la demo se construyen igual. **Por qué:** el modelo pide la prueba antes de prometerlo y
deja abierto si entra en el lanzamiento. [Decidido por Axs el 2026-12-17, a confirmar por Fabricio]

## D27: Lo que este proyecto le extiende al proyecto 3 (2026-12-17)

La guardia de archivos mira los productos; la regla de archivos del cliente del sitio cubre las
relaciones a productos; el endpoint arma los productos filtrando siempre por el cliente del sitio (campo `clienta`);
`armarMolde` rechaza el lujo en un molde genérico. **Por qué:** son los puntos donde un rubro que
vende necesita algo que la biblioteca no tenía, sin cambiar su arquitectura. [Propuesta]
