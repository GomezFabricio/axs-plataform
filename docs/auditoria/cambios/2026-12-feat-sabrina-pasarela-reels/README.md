# Pasarela de reels en el sitio de Sabrina

**Tipo:** feat
**Estado:** en curso (2026-12-13)
**Nivel de ceremonia:** Completo
**Estructural:** true (colección nueva en el CMS y un bloque más en el contenido del sitio)
**Rama:** `feat/sabrina-pasarela-reels`, sale de `chore/actualizar-dependencias`.
**Áreas afectadas:** `apps/cms/src/collections/`, `apps/cms/src/globals/SitioSabrina.ts`,
`apps/cms/src/app/api/sitios/sabrina/`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`,
`apps/cms/tests/`, `packages/cms-client/src/`, `sites/influencers/sabrina/`, `docs/arquitectura/`

---

## Qué

Una sección nueva en el sitio de Sabrina que muestra sus reels de a uno, en grande. Se pasa de
un reel al siguiente con un botón, con el teclado o deslizando con el dedo. Cada reel tiene su
video, una foto de portada, un título, una línea de contexto y el enlace al reel completo en
Instagram. Todo se carga y se edita desde el panel.

Es la primera sección de lujo del plan a medida (`docs/modelo-de-negocio.md`, sección 2.4).

## Por qué

- El sitio tiene un solo momento fuerte, el hero. No muestra ningún video, y Sabrina es creadora
  de contenido: una marca la contrata por lo que filma.
- Usa su material real. No hay nada generado con IA, así que no hay riesgo de deformar su imagen.
- Deja armada la demostración para vender las secciones de lujo a otras clientas.

Lo eligió Fabricio el 2026-12-13, frente a la alternativa de animar el hero.

## Alcance

**Entra:**

- Una biblioteca de videos en el CMS, separada de la de fotos, con las mismas reglas de
  aislamiento entre clientas.
- El bloque "reels" en el contenido del sitio de Sabrina, en el panel y en lo que entrega el
  endpoint público.
- La sección en el sitio, con su versión estática para quien pide menos movimiento.
- Contenido de ejemplo para desarrollar: cinco clips de relleno y textos provisorios.

**No entra:**

- Los reels reales de Sabrina. Los pasa Fabricio; se preparan y se cargan desde el panel.
- Los otros detalles que se propusieron para el sitio: entradas distintas por sección, respuesta
  al toque, la frase del propósito en grande y el hero deslizable en el celular.
- Los dos arreglos de base pendientes: el formulario de contacto, que no envía nada, y las fotos
  sin optimizar.
- Subir el tope de 10 MB por archivo, y convertir videos en el servidor.

## Diseño

### Cómo se ve

- **Dónde:** entre "Pilares" y el pack. Primero se ve lo que hace, después lo que ofrece.
- **Escritorio:** el video, vertical, a un lado. Al otro, el título en tipografía grande, la
  línea de contexto y el enlace a Instagram.
- **Celular:** el video arriba, a todo el ancho. El texto, debajo.
- **El texto nunca va encima del video** (regla de `docs/anti-ia-principios.md`: la leyenda va
  debajo, fuera de la imagen).
- **Cómo se pasa:** botones de anterior y siguiente, flechas del teclado y deslizar con el dedo.
  Después del último vuelve al primero. El scroll de la página no se toca.
- **Reproducción:** el clip visible arranca solo y sin sonido cuando la sección entra en
  pantalla, y se pausa al salir. Nunca hay dos clips reproduciéndose. Hay un botón de sonido.
- **Versión estática:** si la persona pidió menos movimiento, o el navegador no deja arrancar el
  video, se ve la portada con un botón de reproducir.
- **Sin reels cargados, la sección no aparece.**

### Qué edita la clienta

En el panel, dentro de "Sitio Sabrina", el grupo "reels": un título, un copete y la lista. Cada
reel tiene título, descripción, video, portada y enlace. Los videos se suben a la biblioteca
"Videos".

### Modelo

- **Colección `videos`:** archivos MP4 de hasta 10 MB, con `nombre` y `clienta`. Mismas reglas
  que `medios`: cada editora ve y toca solo los de su clienta, y la lectura del archivo es
  pública. No se puede borrar un video que el sitio está usando.
- **Bloque `reels` en `sitio-sabrina`:** `titulo`, `copete` y la lista `reels`, con hasta 8
  elementos. Cada uno: `titulo`, `descripcion`, `video`, `imagen` (la portada) y `enlace`.
- **DTO:** `reels: { titulo, copete, reels: [{ titulo, descripcion, video: { url }, imagen, enlace }] }`.
  Si el CMS no lo manda, vale la sección vacía.

Las decisiones y sus motivos están en `decisiones.md`.

## Parámetros

- **Cantidad máxima de reels: 8.** Hoy es un límite del campo. Pasa a parámetro del panel de Axs
  cuando exista ese panel.
- **Tope por archivo: 10 MB.** Ya existía y vale para todo el CMS.

## Riesgos

- **Seguridad:** el CMS empieza a aceptar un tipo de archivo nuevo. Va en una biblioteca aparte,
  con tests de formatos y de aislamiento, y con revisión independiente.
- **Datos:** dos migraciones, las dos solo agregan tablas y columnas.
- **Contrato:** el DTO suma una sección. Es opcional, así que un sitio nuevo funciona contra un
  CMS viejo y al revés.
- **El sitio no tiene tests automáticos.** La sección se verifica en un navegador.
- **El proyecto 3 rehace el panel de Sabrina.** La sección del sitio sobrevive; la parte del
  panel se rehace con el resto.

## Material pendiente

Los archivos de video de cinco reels de Sabrina. Con ellos se preparan los clips: se recortan a
10 o 15 segundos, se comprimen a menos de 10 MB en MP4 y se saca la portada.
