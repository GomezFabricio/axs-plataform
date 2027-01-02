# Pasarela de reels en el sitio de Sabrina

**Tipo:** feat
**Estado:** cerrado (2026-12-13). Subido el 2026-12-14 como PR #4 (base `chore/actualizar-dependencias`);
los dos jobs del CI (`verificacion` y `auditoria`) pasaron en la primera corrida.
**Nivel de ceremonia:** Completo
**Estructural:** true (colección nueva en el CMS y un bloque más en el contenido del sitio)
**Rama:** `feat/sabrina-pasarela-reels`, sale de `chore/actualizar-dependencias`.
**Áreas afectadas:** `apps/cms/payload.config.ts`, `apps/cms/src/collections/`,
`apps/cms/src/globals/SitioSabrina.ts`,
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
- **Celular:** el título de la sección, después el video a todo el ancho y, debajo, el texto
  del reel.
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

## Cierre

### Qué quedó

- **Biblioteca de videos** en el CMS (`videos`): solo MP4, hasta 10 MB, con las mismas reglas de
  aislamiento que las fotos. Las reglas compartidas viven en un solo módulo.
- **Bloque de reels** en el contenido del sitio de Sabrina: panel, contrato, endpoint, carga
  inicial y dos migraciones que solo agregan.
- **La sección en el sitio**, entre "Pilares" y el pack, con su versión estática.
- **152 tests** (eran 101), chequeo de tipos y lint sin errores.

### Qué se verificó

- **Reglas rotas a propósito.** La revisión final rompió 57 reglas sobre una copia, una por
  vez: la suite detectó 45. De las 12 restantes, 3 eran inalcanzables o equivalentes y las otras
  9 recibieron su test en la tanda final.
- **Migraciones sobre una copia de la base con contenido:** aplicar, revertir y volver a
  aplicar deja las 21 tablas anteriores con las mismas filas.
- **Imagen Docker:** el video queda en `media/videos`, sobrevive a recrear el contenedor y se
  entrega por partes.
- **La sección en un navegador,** con el CMS y el sitio en modo producción, a 1440 y a 390 px:
  arranque y pausa al entrar y salir de pantalla, navegación con botones, teclado y dedo, un solo
  video a la vez, sonido con un MP4 real, modo de menos movimiento, reproducción rechazada por
  el navegador, sin reels, sin enlace, con 8 reels, y en pantallas de notebook.
- **Sitio nuevo contra CMS viejo, y CMS nuevo sobre una base sin la sección.**
- **Un enlace peligroso** no se guarda, no llega al navegador y no se dibuja.

### Qué no se verificó

- **El CI corrió el 2026-12-14** al subir la rama como PR #4 (y la de dependencias como PR #3, en la
  que se apoya), y los dos jobs pasaron en la primera corrida. Eso incluye, en Linux, el test del
  tope de 10 MB que ahora usan dos archivos de test.
- **El panel en un navegador para este bloque.** Todo se cargó por la API. Nadie subió un video
  desde el campo, eligió una portada ni reordenó reels desde la pantalla, que es lo que va a
  hacer Fabricio.
- **Safari en un iPhone real,** lectores de pantalla y que el sonido se escuche (se comprobó el
  estado del control, no el audio).
- **Clips reales.** Todo se probó con degradés y con MP4 generados.
- **El dueño de la carpeta montada en un servidor Linux.**
- El sitio no tiene tests automáticos (D9).

### Limitaciones conocidas

- **Reemplazar el archivo de un video o de una foto en uso puede dejarlo roto.** Al editar con
  un archivo nuevo, Payload borra el anterior antes de validar el resto de los campos. Se cerró
  el caso del tipo de archivo; queda el de otro campo inválido en la misma edición (por ejemplo
  el nombre vacío). En las fotos pasa desde antes de este cambio. **Para cambiar el clip de un
  reel: subir un video nuevo y elegirlo en el reel, no reemplazar el archivo.**
- **Si un clip falla, toda la pasarela pasa a la versión estática** por esa visita. Pasa con un
  archivo que falta o con un MP4 en un códec que el navegador no reproduce. El CMS valida que
  sea MP4, no cómo está codificado por dentro: los clips tienen que ser H.264 con audio AAC.
- **El panel y sus mensajes de error están en inglés.**

### Qué queda diferido

- Con 8 reels y una pantalla de 320 px de ancho, la barra de posición pisa apenas el botón
  flotante. Hay que corregirlo antes de cargar un octavo reel.
- Un video o una foto que sube quien administra todas las clientas sin elegir a cuál pertenece
  no se puede usar en el sitio, y el error no dice por qué.
- Las portadas de todos los reels se cargan al abrir la página.
- El componente de la pasarela tiene más de 600 líneas en un archivo. Partirlo va con el
  proyecto 3, que le suma tests al sitio.
- El texto de ayuda del panel dice "10 MB" escrito a mano.
- La carga inicial puede duplicar un video si otra clienta ya subió uno con el mismo nombre.
- El defecto del hero con el modo de menos movimiento (D13). Al corregirlo hay que mirar también
  `Reveal`, que tiene el mismo patrón.
- Entregar video desde el CMS sin caché: tema del proyecto de publicación.

### Para cargar los reels reales

1. Los clips se preparan antes: MP4 con H.264 y audio AAC, de 10 a 15 segundos y menos de 10 MB,
   más una foto de portada por cada uno.
2. En el panel, en **Videos**, subir cada clip con un nombre y **eligiendo "Sabrina" en el campo
   Clienta**. En **Medios**, lo mismo con cada portada. Si se sube sin clienta, se edita el
   archivo y se le asigna.
3. En **Sitio Sabrina**, en el grupo de reels: el título, el copete y cada reel con su video,
   su portada, su título, su descripción y su enlace (tiene que empezar con `https://`).
4. Para cambiar el clip de un reel se sube un video nuevo y se lo elige. No se reemplaza el
   archivo del video que ya está en uso.

### Cómo pasar el entorno local a esta versión

La base de desarrollo `axs_cms` todavía no tiene ni la columna del cambio de dependencias ni las
tablas de este. Estos pasos cubren los dos cambios y reemplazan a los del cierre de
`2026-11-chore-actualizar-dependencias`. Son para Fabricio; no se ejecutaron sobre su base. Se
probaron sobre dos copias.

1. Con las ramas ya fusionadas: `pnpm install --frozen-lockfile`.
2. Respaldo:
   `docker exec cms-postgres-1 pg_dump -U axs -Fc axs_cms > ~/axs_cms-antes-de-reels.dump`
3. Actualizar el esquema con el atajo de desarrollo de Payload, que sobre la copia solo agregó y
   no preguntó nada:
   - `docker compose -f compose.local.yaml stop cms`, para liberar el puerto 3001.
   - `pnpm --filter @axs/cms dev` y abrir una vez `http://localhost:3001/admin`. El esquema se
     actualiza con ese primer pedido.
   - Cortar con Ctrl-C.
4. `docker compose -f compose.local.yaml up -d --build cms`. Esperar que
   `http://localhost:3001/api/sitios/sabrina` responda 200 con la sección de reels vacía, **e
   iniciar sesión en el panel**: si faltara algo del esquema, lo que falla es el ingreso.
5. Cargar los reels desde el panel (pasos de arriba).
6. `docker compose -f compose.local.yaml up -d --build sabrina`, después del CMS y con los reels
   ya cargados, porque la página se arma al construir. Mirar `http://localhost:3002/#reels`.

No correr `payload migrate` sobre `axs_cms`. No correr `pnpm --filter @axs/cms cms:seed` salvo que se quiera
volver al contenido de referencia: **reescribe todo el contenido del sitio** y carga los cinco
clips de relleno.

Desde este cambio, arrancar el CMS en local crea la carpeta `apps/cms/media/videos`. Queda
dentro del volumen y fuera de git.

### El incidente de Docker

Durante el desmontaje de la verificación, Docker Desktop se cayó por un error interno suyo. Se
lo volvió a levantar. Conviene saber:

- **Se reiniciaron todos los contenedores de la máquina,** también los de otros proyectos.
- Se comprobó que la base de desarrollo quedó igual, que no quedó ningún resto de la
  verificación y que el CMS y el sitio locales responden.
- Una carpeta temporal de la verificación tenía un volcado de `axs_cms` y una sesión iniciada
  contra una copia. Ya se borró.

### Orden para fusionar

Esta rama sale de `chore/actualizar-dependencias`, que sale de `feat/cms-tests` (PR #2), que
sale de `feat/cms-docker-e-imagenes` (PR #1). Conviene subir primero la de dependencias y mirar
su primera corrida del CI antes de subir esta.
