# Decisiones: cierre del sitio de Axs

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y qué cuesta si está mal.

## D1. El alcance del cierre (2027-01-01)

**Qué:** entran los diferidos del expediente `2027-01-feat-sitio-de-axs` que se pueden hacer sin nadie de afuera, en siete tareas
(`tareas.md`). Lo que depende de otros queda donde está (ver `README.md`, «Fuera de alcance»). La rama sale de `feat/molde-comercios`
y su PR va encima del #15, siguiendo la cadena de un PR por proyecto.

**Por qué:** Fabricio pidió «continua hasta terminar el sitio de axs» el 2027-01-01. El sitio ya está completo en código; lo que falta
es lo que la revisión final y las tareas dejaron anotado.

**Si está mal:** se saca la tarea que sobre; cada una va en su propio commit.

## D2. M5 no se toca: `dynamicParams` sigue encendido (2027-01-01)

**Qué:** las rutas `/rubros/[rubro]` y `/legales/[documento]` siguen armando un parámetro nuevo a pedido. El riesgo de llenar la caché del
disco con direcciones al azar se resuelve en el proyecto 8, con un tope en el proxy inverso.

**Por qué:** la sección 16 del diseño del sitio pide que un rubro nuevo aparezca sin compilar, y `dynamicParams = false` lo impide. La
revisión final ofrecía las dos salidas.

**Si está mal:** `dynamicParams = false` y revalidar los parámetros con el contenido, dos líneas por página.

## D3. Los textos de la maqueta sin campo pasan a ser campos opcionales (2027-01-01)

**Qué:**

- `axsPlanes.textos` suma tres textos: la garantía debajo de los planes del inicio, con la marca `{plazo}` («Tenés {plazo} desde tu primer
  pago para arrepentirte, sin explicar nada.»), el texto de su enlace («Cómo arrepentirte», siempre a `/legales/arrepentimiento`) y la
  nota de cada extra («una sola vez»).
- `axsPlanes` suma un grupo `cierre` (título, texto, texto del botón y del secundario) que dibuja solo `/planes`: «Miralo antes de pagar.»
- `axsAMedida` suma el mismo grupo `cierre`, que dibuja solo `/a-medida`: «Contanos qué vendés.»
- Son opcionales: si el título del cierre o la garantía están vacíos, no se dibujan. La plantilla de partida los trae con los textos de la
  maqueta aprobada; una vidriera ya cargada los recibe vacíos hasta que Axs los escriba en el panel o se vuelva a cargar la semilla.
- El plazo sale de `plazoDeArrepentimiento()`, el mismo que usan los documentos legales, así que nunca se escribe «10 días» en el texto.

**Por qué:** la maqueta que Fabricio aprobó los tiene (D87 a, D92 g, D114 k del sitio de Axs) y la regla del proyecto no deja escribir
contenido visible en el código. D115 b dejó la garantía «a decidir por Fabricio»: se suma porque muestra un derecho del cliente y se puede
vaciar desde el panel. **[A confirmar por Fabricio]**

**Si está mal:** vaciar el campo desde el panel lo esconde sin código; sacarlo del todo es una migración más.

## D4. M4 ya estaba resuelto en D114 (e); la tarea 2 solo fija lo que faltaba (2027-01-01)

**Qué:** `vidriera.css` ya deja las capturas no elegidas del muestrario con `visibility: hidden` y la transición de `visibility` retrasada
260 ms (D114 e, commit c4a4752, anterior a la revisión final). No se toca el código. Se comprobó en Chromium headless con la hoja real:
el árbol de accesibilidad tiene solo la captura elegida, al inicio y después de cambiar de botón, y con `prefers-reduced-motion: reduce`
el cambio es inmediato. Lo que el test de D114 no fijaba era ese último punto; se suma un test que exige que ninguna transición del
muestrario quede fuera del bloque `prefers-reduced-motion: no-preference`.

**Por qué:** hacer el arreglo otra vez habría duplicado reglas. El Minor M4 se escribió sobre una lectura de `MuestrarioDePaletas.tsx`, que
no lleva estilos, y no sobre la hoja.

**Si está mal:** el test se saca sin tocar el código.
