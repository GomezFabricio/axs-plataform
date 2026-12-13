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
