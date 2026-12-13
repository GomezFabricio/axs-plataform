# Decisiones — Pasarela de reels en el sitio de Sabrina

Registro append-only. Cada entrada: fecha, qué se decidió y por qué.

## D1 — La pieza protagonista es la pasarela de reels (2026-12-13)

Fabricio eligió la pasarela de reels frente a la alternativa de animar las tres escenas del
hero. Aprobó el diseño el mismo día.

**Por qué:** usa su material real, muestra lo que una marca viene a contratar y sirve de
demostración de las secciones de lujo. Animar el hero es más delicado: es su cara, y conviene
filmarla antes que generarla.

## D2 — Los videos van en una biblioteca propia, no en la de fotos (2026-12-13)

Se crea la colección `videos`. La lista de formatos de `medios` no se toca.

**Por qué:**

- La lista de formatos de `medios` es la única barrera contra archivos no válidos. Con una
  biblioteca aparte esa barrera queda igual, y sus tests también.
- Payload guarda el tipo de un video tal como lo declara quien lo sube, sin corregirlo. En una
  biblioteca compartida habría que filtrar fotos y videos por ese dato, que no es confiable: un
  video declarado como foto podría elegirse en un campo de foto.
- Con dos bibliotecas la separación la hace Payload al subir, mirando el contenido del archivo:
  en `medios` no entra un video y en `videos` no entra una foto.

**Costo:** una colección más, con sus propios tests de aislamiento. Las reglas compartidas se
sacan a un módulo común para no escribirlas dos veces.

## D3 — Solo MP4, clips de 10 a 15 segundos y menos de 10 MB (2026-12-13)

**Por qué:**

- El tope de 10 MB es uno solo para todo el CMS. Subirlo cambiaría también el de las fotos y lo
  que aguanta el servidor ante una subida sin sesión.
- Un clip de 15 segundos en buena calidad pesa entre 5 y 8 MB. El reel completo queda a un clic.
- Los videos de un iPhone suelen venir en otro formato (MOV). El CMS los rechaza con un error
  claro en vez de aceptar un archivo que después no se ve en todos los navegadores.

Los clips los prepara Axs. Convertir videos en el servidor queda fuera.

## D4 — La sección es opcional en el contrato (2026-12-13)

El DTO acepta que falte `reels` y lo toma como sección vacía. El sitio no la muestra si no hay
reels.

**Por qué:** el sitio y el CMS se publican por separado, y el sitio hoy se cae entero si la
respuesta del CMS no valida. Con la sección opcional no importa cuál de los dos se publica
primero, y una base que ya tiene contenido sigue funcionando sin cargar nada.

## D5 — Los videos se guardan en `media/videos` (2026-12-13)

**Por qué:** la carpeta `media` ya está montada como volumen en el despliegue local y creada
con sus permisos en la imagen. Una carpeta hermana obligaría a sumar un volumen, y si alguien
se olvida los videos se pierden al reconstruir el contenedor.

## D6 — La portada reutiliza el campo de imagen existente (2026-12-13)

El campo de la portada se llama `imagen`, como en el resto de las secciones, y en el panel se
muestra como "Portada".

**Por qué:** la regla que impide borrar una foto en uso busca los campos llamados `imagen`. Con
ese nombre la portada queda protegida sin tocar la regla, y hereda el filtro por clienta.

## D7 — El enlace de cada reel solo puede empezar con `https://` (2026-12-13)

Lo valida el CMS al guardar, y el sitio vuelve a comprobarlo antes de dibujar el enlace.

**Por qué:** el enlace termina en un `href`. Un texto como `javascript:...` ejecutaría código
en el navegador de quien visita el sitio.

## D8 — Contenido de ejemplo: clips de relleno y textos provisorios (2026-12-13)

La carga inicial trae cinco reels con clips generados (un degradé en los colores del sitio) y
títulos provisorios. Los reels reales se cargan desde el panel.

**Por qué:** en el repo no hay ningún video de Sabrina, y el repo es público: subir sus videos
ahí es una decisión de Fabricio, no un detalle de implementación.

## D9 — La sección del sitio se verifica en un navegador (2026-12-13)

Es una excepción a la regla de test primero. El sitio no tiene suite de tests; armarla es
trabajo del proyecto 3, que rehace el sitio sobre la biblioteca de secciones. Todo lo del CMS
sí va con test primero.

## D10 — El contenido de Sabrina pasa de 13 a 14 bloques sin ADR nuevo (2026-12-13)

ADR-002 fija el contenido en 13 bloques tipados. Este cambio suma uno con el mismo modelo. Se
anota en ADR-002 con fecha. El ADR que lo reemplaza llega con el proyecto 3.

## D11 — La vuelta atrás de la migración de videos se corrigió a mano (2026-12-13)

El comando de Payload genera una vuelta atrás que falla: borra la tabla con todo lo que depende
de ella y después intenta borrar una restricción que ya no existe. Se reordenaron las
sentencias. Quedó anotado en la cabecera de la migración y se probó aplicando, revirtiendo y
volviendo a aplicar.

**Para tener en cuenta:** va a pasar lo mismo con cada migración que cree una colección nueva.

## D12 — Lo que se resolvió al construir la sección del sitio (2026-12-13)

- **El título de la sección va arriba de la columna de texto, al lado del video,** y no encima
  de todo. Es como estaba en el boceto aprobado, y deja al video ocupar todo el alto.
- **Se sumó un botón de pausa.** No estaba en el diseño. Un video que arranca solo y se repite
  tiene que poder pausarse (criterio de accesibilidad WCAG 2.2.2).
- **Los controles dejan libre el rincón del botón flotante de WhatsApp.** El espacio que
  reservan copia en la hoja de estilos la posición y el ancho de ese botón: si el botón cambia,
  hay que actualizarlo. Está anotado en un comentario.
- **La sección y el pack quedan como dos bloques de "imagen y texto" seguidos.** Es el máximo
  que permiten las reglas de diseño. Se atenuó invirtiendo el lado de la imagen.
- **Los estilos que dependen del ancho de pantalla van en la hoja de estilos** y no en el
  componente, porque los estilos en línea no admiten esas reglas. Ya había un caso igual.

## D13 — Un defecto anterior del hero, visto de paso (2026-12-13)

Al cargar el sitio con el modo de menos movimiento activado, el hero produce un aviso interno
de React (diferencia entre lo que arma el servidor y lo que arma el navegador). No se ve nada
roto, pero hace que toda la página se vuelva a dibujar en el navegador. Es anterior a este
cambio y no se corrigió acá.

**Por qué se registra:** ese redibujado tapó un defecto de la sección nueva durante las
pruebas. Conviene corregirlo en un cambio aparte.

## D14 — Lo que dejó la verificación de punta a punta (2026-12-13)

Los tres pasos pasaron: las migraciones sobre una copia de la base con contenido, la imagen
Docker y la sección en el navegador con el CMS y el sitio en modo producción.

Dos detalles menores quedaron para la tanda final de arreglos:

- Con 8 reels cargados y una pantalla de 320 px de ancho, la barra de posición se pasa de su
  lugar y el último botón pisa apenas el botón flotante de WhatsApp.
- Un video subido por quien administra todas las clientas, sin elegir a cuál pertenece, no se
  puede usar en el sitio, y el error sale en inglés y no dice qué falta.

**Incidente:** durante el desmontaje, Docker Desktop se cayó por un error interno suyo y el
entorno local quedó apagado. Se lo volvió a levantar. Se comprobó que los contenedores
volvieron, que la base de desarrollo quedó igual (mismo historial, mismos usuarios, clientas y
fotos), que no quedó ningún resto de la verificación y que el CMS y el sitio locales responden.

## D15 — La revisión final y su tanda de arreglos (2026-12-13)

La revisión de la rama completa no encontró nada crítico y pidió arreglos. Dos defectos
aparecieron al probar de verdad, y no los había visto ninguna revisión anterior:

- **Reemplazar el archivo de un video podía borrar el que estaba publicado** aunque el
  reemplazo se rechazara. Ahora se rechaza antes de tocar el disco cuando el tipo de archivo no
  corresponde. Queda una limitación, anotada en el cierre.
- **Una foto con el nombre `videos` podía ocupar el lugar de la carpeta de videos** y dejar a
  todas las clientas sin poder subir. Ahora el CMS crea esa carpeta al arrancar.

También sumó los tests que faltaban, entre ellos el del filtro de la portada del reel, que era
la única defensa contra usar la foto de otra clienta.

**Sobre la decisión D5** (guardar los videos dentro de la carpeta de fotos): el segundo defecto
sale de ahí. Se mantiene, porque la alternativa era una carpeta aparte que hay que acordarse de
montar en cada despliegue.

## D16 — Lo que el plan no anticipó (2026-12-13)

- La tarea 1 creó además `apps/cms/tests/soporte/rechazosDelTope.ts`, para no repetir un bloque
  entre los tests de fotos y los de videos.
- La tarea 3 tocó además `sites/influencers/sabrina/app/globals.css` (D12).
- La tanda final tocó `apps/cms/payload.config.ts` y `apps/cms/tests/soporte/preparacionGlobal.ts`:
  el arnés de tests ahora indica dónde van los medios también al preparar la base plantilla,
  porque el CMS crea la carpeta de videos al arrancar.
