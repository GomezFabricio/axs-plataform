# Decisiones: rediseño de los sitios de muestra y de decants

## D1: Cuatro sitios; Casa Benítez se quita (2026-12-28)

**Qué:** se quitan la aplicación `sites/perfumerias/casa-benitez`, su carga de datos y sus tests. Las secciones de lujo siguen en `@axs/secciones/lujo` y las usa decants. Los valores de enumerados que ya están en migraciones aplicadas no se tocan (las migraciones no se editan). **Por qué:** Fabricio pidió cuatro sitios, uno genérico y uno a medida por rubro, y que el a medida de perfumes sea decants. **Si está mal:** Casa Benítez se recupera de la historia de git (PR #9).

## D2: Fotos de bancos con licencia libre; frascos del fabricante solo en local (2026-12-28)

**Qué:** ambientes, personas y texturas salen de bancos de fotos con licencia que permite usarlas y publicarlas (Unsplash, Pexels), cada una con su fuente anotada. Los frascos de perfume salen de la web del fabricante, como en D35 del sitio de decants: sirven para mirar en local y no se publican sin permiso. Ninguna foto muestra a una persona real identificable como si fuera la clienta del sitio de muestra. Las fotos se cargan desde fuera de git. **Por qué:** Fabricio pidió fotos reales para entender los sitios, y más adelante va a generar las propias con Higgsfield. **Si está mal:** se reemplazan sin tocar código.

## D3: El sitio de muestra de marca personal puede mostrar una cara de un banco de fotos (2026-12-28)

**Qué:** corrige D2 en un punto. Rocío es una marca personal y su sitio necesita una cara: se usa la de un banco con licencia libre que permita mostrar a la persona (Unsplash o Pexels), siempre la misma persona en todas sus fotos, sin ponerla en un contexto que la desmerezca, y con la fuente anotada. No se usa ninguna foto de una persona conocida ni de una cuenta de redes. **Por qué:** sin cara, el molde de marca personal no se entiende. **Si está mal:** se reemplaza por una foto propia o generada.

## D4: Las dos secciones de lujo pasan al molde de decants; `casaBenitez` queda en la base sin uso (2026-12-28)

**Qué:** cumple D1. Se quitaron la aplicación `sites/perfumerias/casa-benitez`, su carga (`seed/casaBenitez.ts`), su molde y su
material (`catalogo/casaBenitez/`), su contenido de prueba, sus dos paletas (`paletas/casaBenitez.ts`) y sus tests.

- **Lo que pasó al molde de decants:** la pasarela de productos (`escenario`) y el producto estrella (`secuencia`), con
  `MATERIAL_DE_LUJO_DECANTS` (`catalogo/decants/material.ts`). Las claves son provisorias, a confirmar por Fabricio: la pasarela
  con cuatro perfumes de prueba (`zahir-noir`, `ambar-wadi`, `noche-de-oud`, `cedron-17`, los que tienen número de botella) y el
  producto estrella con `zahir-noir-secuencia`. El cliente todavía no eligió sus botellas (DP12 del sitio de decants): la tarea 18
  las cambia por las suyas, sin migración (las claves son texto). El manifiesto del sitio sigue vacío, así que las dos se dibujan en
  su versión estática. La carga y la plantilla de decants no las ponen: las suma Axs. Las herramientas del sitio arman solo el
  material de la pasarela; el producto estrella no tiene todavía con qué armar su secuencia.
- **Lo que quedó en la base:** el valor `casaBenitez` del molde y `casaBenitezPiedra` y `casaBenitezNoche` de la paleta, en los
  tipos enumerados de las migraciones aplicadas (no se editan) y en `CLAVES_DE_MOLDE` y `CLAVES_DE_PALETA`, que son esos valores.
  Se aceptan para leer una fila vieja y no se usan: `MOLDES` no tiene molde para `casaBenitez` (`CLAVES_DE_MOLDE_QUITADAS`,
  `ClaveMoldeVigente`), `PALETAS` no tiene valores para las dos paletas, y el campo `molde` del sitio las conserva en sus opciones
  (el esquema no cambia) pero las deja afuera con `filterOptions`, que también rechaza guardarlas. No hace falta una migración.
- **Los tests** que usaban el molde de Casa Benítez como molde a medida con lujo usan el de decants (con `contenidoMinimoDeDecants`,
  o vuelto a lo que era Casa Benítez mientras corren en `secciones-de-decants`). La migración del lujo sigue probando una fila con
  `casaBenitez`, puesta a mano. `acosta-y-casa-benitez-sin-cambios` quedó como `acosta-sin-cambios`.

**Por qué:** Fabricio pidió cuatro sitios y que decants tenga la sección de lujo; las secciones y sus tests no se pierden con la demo.

**Si está mal:** las claves provisorias se cambian en `material.ts`. Un sitio de Casa Benítez que quede en una base local (lo
cargaba `cms:seed`, que no corre en producción) ya no se puede guardar: se borra a mano o se recupera la demo de la historia de git
(PR #9).

## D5: Decants: dirección A, nombre provisorio «Decants» y material de Higgsfield (2026-12-28)

**Qué:** Fabricio eligió la dirección A («vidriera de día»: fondo casi blanco con matiz verde, verde botella como único acento, Piazzolla para títulos y Archivo para texto). Mientras el nombre del negocio no esté definido, el sitio se llama «Decants». Las fotos de los frascos, las de los decants y los giros de la sección de lujo se generan con Higgsfield a partir de la foto del fabricante, para que cada frasco sea igual al real; en los giros flotan las notas del perfume, y las notas cítricas o jugosas llevan gotitas. Solo decants usa Higgsfield; Rocío y Acosta usan fotos de bancos (D2). Todo lo generado va marcado «Imagen ilustrativa» hasta que existan las fotos propias. **Por qué:** Fabricio: «Me gusta mas la maqueta A. Pero dejale el nombre de decants nomas de momento, porque el nombre no esta definido» y «Si tiene alguna fragancia como limon o algo con liquidos que se vean gotitas». Antes pidió que los frascos sean «100% la real» y que en la animación «se vean los aromas». Esto cambia la regla 11 de su brief (el producto nunca generado con IA) mientras no haya fotos propias. **Si está mal:** se reemplazan los archivos sin tocar código.

## D6: Cómo se juntan el rediseño y cobros, y una corrección a D4 (2026-12-28)

**Qué:** la rama de cobros (`feat/suscripciones-y-cobros`) salió de decants antes de que se quitara Casa Benítez y todavía la usa: cambia `apps/cms/src/seed/casaBenitez.ts` y `sites/perfumerias/casa-benitez/components/PaginaConAvisos.tsx`, y `apps/cms/tests/integracion/cobros/cortesia.test.ts` carga Casa Benítez. El rediseño se junta en cobros una sola vez, cuando termine la tarea en curso de cobros: los dos archivos borrados se quedan borrados, la cortesía de Casa Benítez sale de su test y de la carga, y el plan de cobros deja de nombrar esa página (`tareas.md:578`). Desde entonces cobros sigue sin Casa Benítez. El plan del proyecto 7 (sitio de Axs) usa Casa Benítez como ejemplo del plan a medida y de la sección de lujo; ese plan se revisa contra el código antes de empezarlo y pasa a usar decants. **Corrección a D4:** `filterOptions` rechaza `casaBenitez` al publicar o al guardar sin borrador; un borrador no valida los campos en Payload, así que un borrador con ese molde lo frena solo la regla de publicación. Las paletas de Casa Benítez no tienen `filterOptions`. **Por qué:** la revisión de la quita encontró los dos cruces. **Si está mal:** el cruce se resuelve igual, con más conflictos.

## D7: Decants: la banda verde oscura de estudio en la portada y en la sección de lujo (2026-12-28)

**Qué:** Fabricio aprobó la versión 4 de la maqueta de la dirección A (`.superpowers/sdd/rediseno/maquetas/decants/direccion-a-v4.html`, fuera de git): la portada y la sección de lujo van sobre una banda verde muy oscura, el verde botella llevado al tono de estudio de los videos, y el resto de la página queda clara. Es una excepción explícita a dos reglas de `docs/anti-ia-principios.md` y del PRODUCT.md del sitio: «sin sección invertida a mitad de página» y «el verde no es fondo de sección». La página sigue con un solo acento. Los giros van en bucle de ida y vuelta, sin fin, con un control para pausarlos (WCAG 2.2.2). Cada perfume tiene su ficha con la pirámide de Fragrantica. **Por qué:** Fabricio: «Si por favor», a la pregunta de seguir con la banda oscura. **Si está mal:** la alternativa son los videos enmarcados sobre la página clara.

## D8: Decants no muestra la leyenda «Imagen ilustrativa» (2026-12-28)

**Qué:** el sitio de decants deja de mostrar la leyenda «Imagen ilustrativa» y los avisos parecidos («Todavía no tenemos la foto de esta botella…»), en la portada, la sección de lujo, el catálogo, la ficha y «Qué es un decant». Las fotos y los giros generados con Higgsfield se pueden usar en cualquier sección del sitio, también en «Qué es un decant». La marca interna `esIlustrativa` de cada medio se mantiene: no se muestra, pero sirve para saber qué fotos reemplazar cuando lleguen las propias. Esto deja sin efecto, para decants, la regla de su brief de marcar el contenido realista hecho con IA y la regla de publicación que acepta las ilustrativas solo como foto de producto; Rocío y Acosta usan fotos de bancos y no cambian. **Por qué:** Fabricio, a la pregunta sobre la foto de «Qué es un decant»: «Quita las leyendas de imagen ilustrativas y cosas asi.». **Si está mal:** la leyenda vuelve a aparecer con solo cargar su texto en el panel.

## D9: Lo que cambia la revisión previa del plan contra el código (2026-12-28)

**Qué:** la revisión previa del plan del rediseño de decants encontró 7 problemas graves, 10 medios y 15 menores; se aceptan sus resoluciones y cada tarea las recibe en su indicación. Las que cambian lo que se construye:
- **Una tarea nueva, la 0, hace D8 entera** antes que las demás: la leyenda se dibuja solo con texto cargado (`textosDeFotos.ilustrativa` y el aviso «Todavía no tenemos la foto…», `ilustrativaDetalle`, pasan a opcionales y decants los deja vacíos), `leyendaDelGiro` desaparece del plan, la regla de publicación acepta ilustrativas en cualquier sección del molde de decants, la guarda de `Medios.ts`, la plantilla, el fixture y `PRODUCT.md` se ajustan, y los tests que esperaban la leyenda en decants pasan a esperar que no esté.
- **Una misma clave de material puede repetirse solo entre `portada` y `pasarelaDeProductos`**, para que el giro de la portada sea uno de los de la pasarela; `armarMolde` lo permite solo para ese par.
- **El molde de decants conserva `escenario` junto a `giros`**: D4 queda como está. [Decidido por Axs el 2026-12-28, a confirmar por Fabricio: si el panel le ofrece «Escenario» a decants.]
- **Las anclas de las fichas (`#perfume/<ancla>`) se arman con un slugificador propio**, no con `anclaDe`, que es para tipos de sección.
- **Las variantes nuevas van al final de su lista**, y los tests de invariantes (cada molde lista todas las variantes de sus tipos; el registro dibuja cada variante) se ajustan para que `portada.giro`, que es de lujo, quede fuera del registro común.
- **Las migraciones** suman a sus tests los once que la revisión lista, y las fechas se fijan al juntar con cobros.

**Por qué:** el plan se escribió sin leer esos tests y antes de D8. **Si está mal:** las tareas afectadas se rehacen en una ronda.

## D10: El panel le ofrece «Escenario» a decants (2026-12-28)

**Qué:** confirma la parte «a confirmar» de D9: el molde de decants ofrece en el panel la sección de lujo «Escenario» además de los giros. **Por qué:** Fabricio, a la pregunta: «Si». **Si está mal:** se saca del molde sin tocar los datos.

## D11: Cómo se hizo D8 en el código (2026-12-28)

**Qué:** (1) los textos `textosDeFotos.ilustrativa` e `ilustrativaDetalle` son opcionales solo en un molde con la marca nueva `fotosIlustrativasEnTodoElSitio` (decants); en los demás moldes un validador los sigue pidiendo al publicar, así Acosta no cambia. (2) Al crear un sitio, Payload llena el valor por omisión del campo («Imagen ilustrativa») antes de que corra `llenarConLaPlantilla`, y la plantilla vacía de decants nunca ganaba: `sinLosTextosDePartida` (`apps/cms/src/secciones/plantilla.ts`) descarta un texto entrante igual al de partida cuando la plantilla trae los suyos, y conserva el que escribió Axs. (3) Un sitio de decants que ya existe en una base conserva la leyenda hasta que se borre el texto en el panel o se recargue: no hay migración de datos; la carga de la tarea 16 escribe los dos textos vacíos. (4) La marca deja pasar las ilustrativas en todo el sitio, también en la imagen para compartir; la foto de prueba de un producto sigue sin poder ser ilustrativa (D35 del sitio de decants). **Por qué:** cumplir D8 sin cambiar Acosta. **Si está mal:** el validador se quita para que los textos sean opcionales en todos los moldes.

**Nota a D11 (2026-12-28, ronda 1 de la revisión de la tarea 0):** sobre (1), los dos textos vuelven a ser `required` en la configuración, así el panel muestra el asterisco en todo molde con productos, también en Acosta, como antes de D8; `validarTextoDeLasFotos` reemplaza la validación de Payload y acepta el texto vacío solo en un molde con `fotosIlustrativasEnTodoElSitio`. En decants el asterisco se ve aunque los dos puedan quedar vacíos. Sobre (2), lo que hace `sinLosTextosDePartida` es esto: al crear un sitio, con una plantilla que trae sus propios textos (hoy solo la de decants), un texto entrante igual al de partida se descarta aunque se haya escrito a propósito, porque no se distingue del valor por omisión de Payload; solo se conserva el que es distinto del de partida. Además, la foto marcada de un combo vuelve a quedar fuera del contrato en todo molde salvo el que tiene la marca, y sin el dato del molde también queda fuera.

## D12: La base de las comparaciones, la segunda junta con cobros y la fecha de las migraciones (2027-01, tarea 1)

**Qué:** (1) La base de las comparaciones de Sabrina y de Perfumería Acosta es el commit que sumó el plan, `db28d98`; la tarea 1 empezó sobre `3e06b20`, que además trae D8 y D11 (cambios solo de decants, que no tocan a Sabrina ni a Acosta). (2) D6 decía que cobros juntaba el rediseño una sola vez, pero esa junta ya ocurrió (`fe0c752`, desde `7b0448e`): cobros vuelve a juntarlo al terminar este plan, y se resuelve ahí lo que dice la tabla «Orden con cobros» del plan y la regla de M10: en `index.ts`, en las listas de los tests y en `NEGATIVAS`, el orden es el de las fechas del árbol junto; la migración más nueva, de cualquiera de las dos ramas, llama a la tanda, y su negativa va primera. (3) La migración de la tarea 1 es `20261228_053105_rediseno_productos` (Payload la nombró por el reloj, posterior a `20261227_174309_decants_pasarela_nota`, la última de esta rama); las fechas definitivas de las cuatro del rediseño se fijan en esa junta, después de `20261228_061500`, la última de cobros hasta hoy. (4) La foto del decant (`imagenDelDecant`) no entra en `lugaresDondeSeUsaLaFoto` (M1): es una foto de producto como la foto 1 y puede ser ilustrativa (DP5), así que una foto en uso como foto del decant se puede marcar después; solo la guardia de borrado la cuenta. **Por qué:** la revisión previa (G1, L8, M1, M10) y el pedido de Fabricio de contar con fotos ilustrativas en decants (D8). **Si está mal:** la fecha se renombra en la junta; si la foto del decant tuviera que ser real, se suma a `lugaresDondeSeUsaLaFoto` y a la regla de `fotoDePruebaReal`.
