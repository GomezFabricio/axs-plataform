# Decisiones: sitio de Axs

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y, en las de producto, cuánto cuesta si está mal. Las
decisiones de producto que Fabricio delegó el 2026-12-20 llevan la marca **[Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las cinco que más conviene que mire están en el `README.md`,
sección «Para Fabricio».

Numeración: D1 a D53 son de este expediente (D32 a D53, de las dos lecturas de la revisión del diseño del 2026-12-20); la tarea 1 suma las diferencias con el 6 terminado desde la siguiente libre. Las de otro se citan con su carpeta («D36 del 4b»).

---

## D1: Fabricio delega las decisiones de producto (2026-12-20)

Fabricio: «Tienes libertad de desicion, luego corregimos si es necesario». **Qué:** el diseño decide cada pregunta que el
modelo deja abierta para el proyecto 7 y la marca. **Por qué:** que ningún paso del plan espere una respuesta.

## D2: El contenido de la vidriera vive en `sitios`, con Axs como un cliente más (2026-12-20)

**Qué:** un cliente `sitio-de-axs` con un molde a medida `axs` y una suscripción de cortesía. **Por qué:** el modelo pide
que la vidriera se haga «con la misma biblioteca de secciones: es vidriera y prueba del sistema» (6.1), y así Axs tiene
borrador, vista previa, publicación, versiones y reglas sin construir nada. **Si está mal:** si Fabricio no quiere ver a
Axs entre los clientes, se filtra de las listas del panel por su slug (una condición en dos vistas, menos de una tarea);
pasar a un global propio sería rehacer las tareas 2 a 6. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D3: El slug del cliente es `sitio-de-axs` (2026-12-20)

**Qué:** slug `sitio-de-axs`, nombre visible «Axs». **Por qué:** `axs` está en `SLUGS_RESERVADOS` (es un subdominio del
sistema) y la vidriera vive en el dominio propio de Axs, no en un subdominio de sitios. Un slug descriptivo se entiende en
el panel y en los registros. **Si está mal:** cambiar el slug es un dato en la carga inicial y una constante del sitio
(`SLUG_DEL_SITIO`). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D4: Las páginas se arman en el código a partir de un solo documento (2026-12-20)

**Qué:** cada sección sabe en qué página se dibuja (`sites/axs/lib/paginas.ts`); el inicio dibuja, en el orden del
documento, las que van al inicio; ocultar una sección quita su página y su entrada del menú. **Por qué:** un sitio es un
documento con cada tipo una vez (regla 2 del proyecto 3); un campo «página» en cada bloque cambiaría los campos comunes y
las reglas de todos los sitios por uno solo. **Costo:** el orden en el panel solo manda en el inicio, y las secciones de
otras páginas aparecen en la misma lista (sus etiquetas lo aclaran). [Propuesta]

## D5: Las páginas de la vidriera (2026-12-20)

**Qué:** inicio, `/planes`, `/rubros/<rubro>`, `/a-medida`, `/contacto` y dos legales (las condiciones son las del alta,
D14). Sin «Nosotros», sin blog.
**Por qué:** cada una responde a una etapa del embudo (diseño, sección 6); la de cada rubro y la de planes son destinos
propios para buscadores y enlaces de Instagram. Una página «Nosotros» de un estudio de una persona no cambia la decisión
de compra; lo hace ver el producto. **Si está mal:** una página más es una exclusiva más con su ruta (una tarea). Juntar
todo en una página larga es quitar rutas y metadatos (media tarea). [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]

## D6: Los botones al alta son de las exclusivas, con plan y rubro de listas cerradas (2026-12-20)

**Qué:** el CMS guarda solo el texto del botón; la dirección la arma `direccionDelAlta` (del proyecto 6) con claves de
`CLAVES_DE_PLAN` y `CLAVES_DE_MOLDE_GENERICO`. No se extiende la acción compartida. **Por qué:** la acción compartida es WhatsApp o
`https://` (regla 8) y cambiarla toca el contrato y las reglas de todos los sitios. Con listas cerradas, nadie puede
guardar un botón a un alta que no existe. **Costo:** las secciones de catálogo no pueden llevar al alta; por eso la
portada y el cierre son exclusivas. [Propuesta]

## D7: Sin precios, la vidriera no muestra ningún monto (2026-12-20)

**Qué:** si `obtenerPrecios()` falla, los planes y extras se dibujan sin montos y con `textos.sinPrecios`; los botones al
alta siguen. **Por qué:** un monto de respaldo escrito en el código es un precio viejo esperando a ser mentira, y el
CLAUDE.md lo prohíbe. **Si está mal:** si Fabricio prefiere que la página falle entera, es quitar el `null` de
`leerPrecios` (una línea y su test). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D8: Mensual y anual a la vista, sin interruptor (2026-12-20)

**Qué:** el mensual grande y, debajo, el anual con su ahorro. **Por qué:** funciona sin JavaScript, no esconde el
descuento, se lee igual con un lector de pantalla y no suma un componente de cliente al LCP. **Si está mal:** un
interruptor es un componente de cliente chico (media tarea). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D9: Los lugares de cada rubro los pone el armado desde el parámetro (2026-12-20)

**Qué:** `ContextoDeArmado.lugaresPorMolde`, leído solo si se muestra `axsRubros`; el texto lleva `{lugares}`. **Por
qué:** escribir «5 secciones» en el CMS quedaría viejo el día que Axs cambie `lugaresPorMolde`, y la vidriera prometería
lo que el panel no da. **Costo:** toca los tres llamadores del armado (riesgo compartido, cubierto con el test de antes y
después). [Propuesta]

## D10: Los ejemplos son capturas reales con su aclaración; Sabrina, solo con permiso (2026-12-20)

**Qué:** cada ejemplo inventado lleva una aclaración debajo de la captura («Sitio de muestra. Rocío Villalba es una
persona inventada.»), y una regla de publicación la exige. Sabrina y el negocio de decants, clientes reales, no aparecen
sin su permiso escrito. **Por qué:** el 4b ya decidió que la demo dice que es una demo (sección 11 de su diseño); mostrar el
sitio de una clienta en la publicidad de Axs sin preguntarle es un riesgo que no hace falta. **Si está mal:** sin la
aclaración, es quitar una regla y un texto; con el permiso de Sabrina, es un ejemplo más cargado desde el panel (sin
código). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D11: El lujo se muestra con una grabación que se reproduce al tocarla, y nace oculto (2026-12-20)

**Qué:** `axsLujo` muestra un video de la pasarela y el producto estrella de Casa Benítez, con póster, controles y
`preload="none"`, y un enlace a la demo. Nace oculta y se muestra cuando la prueba del material del 4b (su tarea 14) salga
bien. **Por qué:** «para ofrecerlas hay que mostrarlas» (modelo, 2.4), pero dibujar el lujo en vivo en la vidriera
duplicaría el material y los productos de la demo en otro cliente y sumaría su peso a la página; y el modelo deja abierto
si el lujo entra en el lanzamiento. **Si está mal:** sumar la pasarela en vivo al molde `axs` con productos propios son
una o dos tareas y el material producido otra vez. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D12: Sin formulario de contacto propio (2026-12-20)

**Qué:** `/contacto` usa la sección `contacto` del catálogo (arma un WhatsApp con nombre y mensaje) y el botón flotante de
WhatsApp. El pedido del plan a medida es el formulario breve del alta (modelo, 6.3, proyecto 6). **Por qué:** un
formulario propio necesita un endpoint, un control anti-bots y una bandeja: es el trabajo del 6. **Si está mal:** un
formulario que guarde consultas en el CMS es una colección y un endpoint (dos tareas). [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D13: Sin medición de visitas ni rastreadores en el lanzamiento (2026-12-20)

**Qué:** ningún script, píxel, fuente ni iframe de terceros; la conversión se mira en las altas del proyecto 6 (plan y
rubro). **Por qué:** la consigna del proyecto pide no sumar rastreadores sin una decisión registrada, y medir visitas sin
cookies necesita un servicio propio que es del proyecto 8 (el 5 ya dejó las visitas para el 8, su D16). **Si está mal:**
una herramienta propia sin cookies (del tipo de Plausible o Umami, alojada por Axs) es una tarea del 8, una línea en el
layout y un cambio en la política de privacidad. No se pierde nada de lo construido. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D14: Dos páginas legales que no se publican sin revisión, y el enlace de arrepentimiento en todas (2026-12-20)

**Qué:** privacidad y arrepentimiento (con la baja), que nacen como texto de ejemplo y bloquean la publicación hasta que
se carguen los revisados por un abogado. Las condiciones de contratación son las del alta (`/alta/condiciones`, parámetro
del proyecto 6, aceptadas al pagar): la vidriera enlaza ahí y no tiene otra página de términos, para que no haya dos
textos que digan cosas distintas. El enlace «Botón de arrepentimiento» va en el pie de todas
las páginas; su página explica el botón del panel (proyecto 5) y da un WhatsApp y un correo para quien no puede entrar.
**Por qué:** el modelo nombra la baja online y el arrepentimiento (sección 5) y pide confirmar lo legal antes de publicar;
un texto legal escrito por quien no es abogado no se publica como definitivo. **Si está mal:** si la norma exige el
enlace en la primera pantalla, pasa a la cabecera (un cambio chico); si exige arrepentirse sin iniciar sesión, hace falta
un formulario público del proyecto 5 (una o dos tareas allá). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio y
por un abogado]

## D15: Sin testimonios ni cifras inventados (2026-12-20)

**Qué:** `testimonios` nace oculta y no se muestra hasta tener opiniones reales con permiso; el molde no ofrece `cifras`.
**Por qué:** no hay clientas que paguen todavía (modelo, sección 1); un testimonio inventado en la vidriera de quien vende
confianza es lo primero que se nota. **Si está mal:** mostrar la sección es tocar «visible» en el panel; sumar `cifras` al
molde es una línea y su migración. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D16: La dirección de diseño, «el muestrario» (2026-12-20)

**Qué:** el producto a la vista (el mismo sitio en cuatro paletas abierto en abanico en la portada, capturas reales en
todo lo demás), con la paleta y la tipografía que fijó el borrador del 6 (azul cobalto `#2346B8` sobre gris frío y
Bricolage Grotesque, su D30), usadas con estrategia comprometida: el acento en superficies grandes, sin gradiente ni
brillo. **Por qué:** el objeto físico es el muestrario de una pinturería, que es literalmente lo que vende Axs (elegir
entre opciones ya diseñadas); una sola identidad para la vidriera y el alta, que viven en la misma aplicación; dos
propuestas distintas para el mismo sitio solo confundirían. **Alternativa considerada:** un amarillo de señal `#F5C21B`
con tinta `#15171C` y Archivo de Omnibus-Type (una grotesca argentina) angosta en los títulos; más propia y menos
«tecnológica», con el riesgo de leerse como advertencia. **Si está mal:** cambiar la paleta son los valores de `axsDia`,
`axsNoche` y `PALETA_DE_AXS` y sus capturas (media tarea); cambiar la familia es una línea del layout raíz del 6.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D17: Dos paletas, `axsDia` y `axsNoche` (2026-12-20)

**Qué:** la clara es la `PALETA_DE_AXS` del 6, que pasa al paquete como paleta del molde (`lib/paleta.ts` del 6 la
reexporta, así el alta no cambia); la oscura es nueva, con el cobalto aclarado a `#8FA6FF`. **Por qué:** todo sitio a medida ofrece al menos una
paleta oscura y un test lo exige [Decidido por Fabricio el 2026-12-20]; dos alcanzan para un sitio que no elige la
clienta. **Si está mal:** una tercera es un objeto de valores y su clave. [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]

## D18: Las preguntas frecuentes van en `/planes` (2026-12-20)

**Qué:** `faq` se dibuja solo en la página de planes. **Por qué:** las dudas aparecen frente al precio («¿hay
permanencia?», «¿puedo cambiar de rubro?», «¿y si me arrepiento?»); en el inicio alargarían el camino al botón. **Si
está mal:** pasarla al inicio es mover un tipo de lista en `paginas.ts` (minutos). [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio]

## D19: El copy le habla a marcas personales y perfumerías de Formosa, con voseo (2026-12-20)

**Qué:** los textos de partida nombran los dos rubros del lanzamiento y Formosa. **Por qué:** son los dos moldes que
existen (modelo, sección 4) y los primeros sitios son de Formosa (reglas anti-IA, sección 6); un texto genérico («para tu
negocio») es la frase del competidor. **Si está mal:** son textos del CMS: se cambian desde el panel. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio]

## D20: La cabecera repite el botón de la portada; el botón de la cabecera de los ajustes no se dibuja (2026-12-20)

**Qué:** el botón de la cabecera de la vidriera va al alta con el texto de `axsPortada.textoDelBoton`;
`ajustes.cabecera.boton` (una acción) queda sin efecto en este sitio. **Por qué:** todo botón de contratar lleva al alta
(límite con el 6) y la acción compartida no puede (D6). **Costo:** un campo del panel que no hace nada en un solo sitio;
ocultarlo por molde es un cambio aparte en el panel. [Propuesta]

## D21: Los rubros que ofrece la vidriera (2026-12-20)

**Qué:** los que tienen ítem en `axsRubros` y además están entre los `rubros` abiertos de `obtenerOpcionesDelAlta()` (el
parámetro `altas.rubrosAbiertos` del 6). Un rubro cerrado no tiene resumen en el inicio ni página. Si las opciones no
llegan, se muestran los del contenido y el alta resuelve. **Por qué:** un botón a un rubro que el alta rechaza es un
embudo roto. **Costo:** una petición más por página, guardada 60 segundos. [Propuesta]

## D22: Lenis queda como lo dejó el 6 (2026-12-20)

**Qué:** la base del 6 trae Lenis; la vidriera no lo usa para nada propio y queda apagado con menos movimiento. **Por
qué:** el desplazamiento suavizado no aporta a una página de lectura y decisión; quitarlo de la base es decisión del 6.
[Propuesta]

## D23: La vista previa copia las piezas de Casa Benítez o usa el paquete (2026-12-20)

**Qué:** si la mudanza de la vista previa al paquete (D18 de decants) ya se hizo, se usa; si no, se copian otra vez con el
comentario de dónde salen. **Por qué:** la mudanza es un cambio aparte y este proyecto no tiene que esperarla. **Costo:**
una quinta copia hasta la mudanza. [Propuesta]

## D24: Los presupuestos de rendimiento se miden con scripts propios, sin dependencias nuevas (2026-12-20)

**Qué:** `medirLcp.mjs` con el `playwright-core` de fuera de las dependencias que ya usan las capturas, y
`pesoDeLaPagina.mjs` adaptado. **Por qué:** el CLAUDE.md pide revisar cada dependencia y el build de los sitios no está en
el CI (CLAUDE.md, «Git»). [Propuesta]

## D25: Ningún parámetro nuevo; el plazo del a medida es texto (2026-12-20)

**Qué:** precios, descuento y cuotas salen del proyecto 5; lugares, del 4; el plazo de entrega del a medida («15 días»,
modelo sección 5) es un texto del CMS. **Por qué:** un parámetro que ninguna conducta usa es solo un texto con otro
nombre; cuando una conducta dependa del plazo (un aviso de atraso), pasa a parámetro y el texto suma `{dias}`. **Si está
mal:** el parámetro y su marca son media tarea. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D26: Las capturas de los ejemplos se generan con un script y no van a git (2026-12-20)

**Qué:** `sites/axs/pruebas/capturas/ejemplos.mjs` las saca de los sitios de muestra corriendo en local; la carga inicial
las sube. **Por qué:** cambian cuando cambia un sitio de muestra y pesarían en el repositorio para siempre. **Costo:**
cargar la vidriera en local pide correr el script antes. [Propuesta]

## D27: Una imagen para compartir por página, desde el CMS (2026-12-20)

**Qué:** la imagen del `seo` de la sección dueña de la página o, sin ella, la de `ajustes.seo`. Sin imágenes generadas
por código. **Por qué:** una imagen generada lleva texto escrito en el código o una tipografía más que cargar; una
captura buena es mejor tarjeta. [Propuesta]

## D28: Rutas en castellano (2026-12-20)

**Qué:** `/planes`, `/a-medida`, `/rubros/marca-personal`, `/rubros/perfumerias`, `/contacto`,
`/legales/privacidad`, `/legales/arrepentimiento`. **Por qué:** se leen en un enlace de Instagram y
dicen lo que hay; las claves internas (`marcaPersonal`, `perfumes`) no son para personas. **Si está mal:** son constantes
de `lib/`; cambiar una ruta publicada pide una redirección. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D29: El plan genérico es el botón principal (2026-12-20)

**Qué:** la portada, la cabecera y el cierre llevan al plan genérico; el a medida es el botón secundario. **Por qué:** el
genérico se contrata solo, con vista previa y pago (modelo 6.2); el a medida pasa por una conversación (6.3) y su cliente
llega igual por la página propia. El botón al a medida va sin rubro, porque el alta del 6 usa el rubro solo con el
genérico. **Si está mal:** es el plan de un botón en el código (`axsPortada` y `axsCierre`).
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D30: Sin dominio, no se indexa (2026-12-20)

**Qué:** `robots.ts` responde «no indexar» mientras `ajustes.urlDelSitio` sea nulo; con dominio, todo menos `/alta/` (las
páginas internas del alta, que el 6 marca `noindex`) y la vista previa. **Por qué:** sin dominio no hay direcciones canónicas, y una vidriera indexada en una dirección provisoria
compite después con la buena. Es lo mismo que decidió decants. [Propuesta]

## D31: El diseño se alinea con el borrador del proyecto 6 (2026-12-20)

**Qué:** al terminar este diseño apareció el borrador del 6 (`docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/`,
sin commitear). Este expediente toma de él: el paquete `@axs/sitio-axs` y el puerto 3106; Bricolage Grotesque y
`PALETA_DE_AXS` (D16 y D17); `CabeceraDeAxs` y `PieDeAxs` con sus huecos; `lib/textos.ts`; `direccionDelAlta` en lugar de
una función propia (D6); `obtenerOpcionesDelAlta` para los rubros abiertos (D21); el rubro solo con el plan genérico (D29
y la sección 6 del diseño); `/alta/condiciones` como las condiciones de contratación, en lugar de una página de términos
propia (D14); `/alta` indexable y `/alta/**` no (D30); Lenis en la base (D22); y que el 7 hace `robots.txt`, `sitemap.xml`
y el `Dockerfile` si va antes que el 8 (su D40). **Por qué:** las dos partes viven en la misma aplicación y el 6 se
construye primero; dos nombres o dos identidades para lo mismo serían un defecto. **Si el 6 terminado difiere:** vale el
6, y la tarea 1 anota cada diferencia desde D32. [Propuesta]

---

Las entradas D32 a D47 salen de la revisión del diseño del 2026-12-20 (`.superpowers/sdd/revision-diseno-sitio-axs.md`:
1 crítico, 12 importantes y 17 menores). No reescriben las anteriores: donde una cambia lo que dijo otra, lo dice. La
tarea 1 anota sus diferencias con el 6 desde la siguiente D libre, no desde D32 como decía D31.

## D32: El formulario de arrepentimiento sin sesión, llamado desde el navegador (2026-12-20)

Hallazgo C1. **Qué:** tarea 12b nueva. `/legales/arrepentimiento` vive en el grupo `(marco)` del 6 (D34) y arriba tiene
un formulario de cliente (`correo` y `sitio`) que llama `pedirArrepentimiento` del 5 y muestra su `mensaje` en una región
`aria-live`. Sus textos van en `TEXTOS_DEL_SITIO.arrepentimiento` (`lib/textos.ts`), no en el CMS; el documento
`arrepentimiento` de `axsLegales` va debajo y es opcional. La dirección es `RUTA_DEL_ARREPENTIMIENTO` de
`@axs/cms-client/claves`, la misma de los correos del 5 y del marco del 6. **Distinto de la revisión:** la revisión dejaba
elegir entre CORS y una acción de servidor que reenvíe la dirección, y pedía que el formulario ande sin JavaScript. Se elige
CORS (el 5 lo suma en su D64) y un componente de cliente. Con una acción de servidor, el límite de 5 por hora vería la
dirección del servidor del sitio: o el límite queda en 5 por hora para todo el mundo (y cualquiera deja sin servicio el
botón que pide la ley) o el CMS tiene que confiar en una dirección que le manda otro servidor, lo que pide un secreto
compartido nuevo. Sin JavaScript, la página dice que el botón lo necesita y que también se puede desde el panel.
**Cambia:** D14, en que el camino sin sesión ya no es una duda para el abogado (lo resolvió el 5, su D55), y la sección 15
del diseño. **Si está mal:** si el abogado exige que ande sin JavaScript, se suma la acción de servidor con el secreto
compartido y la cabecera de la dirección (una tarea acá y otra en el 5). [Propuesta]

## D33: El enlace al botón de arrepentimiento, en la cabecera y en el pie de todas las páginas (2026-12-20)

Pregunta 1 de la revisión. **Qué:** `CabeceraDeAxs` del 6 dibuja siempre el enlace (su D61, pedido por este proyecto),
además del que ya dibujaba `PieDeAxs` (su D56). La vidriera no lo repite en sus huecos. **Por qué:** la Resolución
424/2020 pide el botón accesible desde la primera pantalla, y la cabecera es lo único que está en la primera pantalla de
toda página; el pie no lo es. Ponerlo en el marco del 6 lo deja también en el alta, donde la persona paga. **Si está mal:**
si el abogado acepta solo el pie, quitarlo de la cabecera es una línea del 6; si pide algo más visible (un botón y no un
enlace), es el estilo de ese enlace. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D34: Un layout raíz por grupo, acordado con el 6 (2026-12-20)

Hallazgo I1. **Qué:** sin `app/layout.tsx` común. `(marco)` (del 6: `/alta/**` y la página de arrepentimiento),
`(vidriera)` (de este proyecto: la paleta del panel en `<html>`, el salto al contenido primero, `CabeceraDeAxs` y `PieDeAxs`
con sus huecos llenos) y `(vista-previa)` (sin marco), cada uno con su layout raíz; el 404 en `app/global-not-found.tsx`.
Lo cambió el 6 en su D61 (sección 14 y tarea 13). **Por qué:** un layout anidado no puede llenar el hueco de una cabecera
que dibuja el raíz; la paleta en el `<html>` del raíz dejaba una cabecera clara alrededor de una vidriera oscura (dos
modos en una página); el salto al contenido quedaba después de la navegación; y la vista previa de Casa Benítez es un
layout raíz. Es la forma que recomendaba la revisión. **Costo:** pasar del inicio al alta es una navegación completa.
[Propuesta]

## D35: La paleta de la vidriera la elige Axs en el panel; el marco queda en `axsDia` (2026-12-20)

Pregunta 2 de la revisión. **Qué:** con D34, la paleta elegida (`axsDia` o `axsNoche`) va en el `<html>` de la vidriera
entera; el alta y la página de arrepentimiento siguen en `axsDia`, porque no leen el CMS (D57 del 6). **Por qué:** el
principio del producto es que el cliente elige la paleta, y un selector que no hace nada sería un defecto en la vidriera
que prueba el sistema; que el alta no dependa del CMS vale más que la continuidad del color. **Si está mal:** dejar la
vidriera fija en `axsDia` es una línea del layout; que el alta siga la paleta elegida obliga al alta a leer el CMS, contra
D57 del 6. **Costo:** con `axsNoche` elegida, el salto de la vidriera oscura al alta clara se nota.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D36: La portada quieta, con dirección de arte para el celular, y el abanico de dos rubros (2026-12-20)

Pregunta 3 y hallazgo I7. **Qué:** la portada no tiene entrada animada (ni `Reveal` ni opacidad inicial 0): su imagen y su
título están en el HTML. El abanico es una sola imagen quieta desde 768 px, con Rocío Villalba y Perfumería Acosta en dos
paletas cada una; hasta 767 px, `imagenCelular`, una sola captura grande, con `<picture>`. **Por qué:** animar una imagen
plana no abre nada y la deja invisible hasta que hidrata (peor LCP); cuatro capturas en 390 px son miniaturas ilegibles; y
el criterio de «logrado» pedía que una dueña de perfumería vea su rubro. **Si está mal:** el abanico animado son cuatro
imágenes con `transform` y un presupuesto de peso nuevo (una tarea). Cambia lo que decía la sección 5 sobre la
coreografía de la carga. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D37: Con el alta sola cerrada, los botones dicen otra cosa (2026-12-20)

Pregunta 4 y parte de I11. **Qué:** con `altaSolaAbierta` falso o sin ningún rubro abierto, todo botón del genérico sigue
yendo a `/alta` (que muestra la consulta, D27 del 6), pero dice `axsPortada.textoDelBotonSinAlta` («Escribinos y lo
armamos»). Si las opciones no llegan, se toma como abierta. **Por qué:** «Armá tu sitio» promete el alta sola; llevar a un
formulario de consulta con esa promesa es un embudo que miente. Si las opciones fallan, el alta decide igual. **Si está
mal:** dejar siempre el mismo texto es quitar una condición; esconder los botones con el alta cerrada deja la vidriera sin
camino. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D38: El cierre va sobre la superficie y ninguna sección pinta su fondo con el acento (2026-12-20)

Pregunta 5 y hallazgo I5. **Qué:** el cierre se dibuja sobre `--superficie` con el botón lleno de siempre; tampoco hay
«franja del precio»: el precio destacado lleva el subrayado del acento. Un test busca fondos con `--acento` o
`--acento-texto` fuera de los botones, y otro mide el botón y su foco contra `--fondo` y `--superficie`. **Por qué:**
`BotonDeAccion` `principal` pinta fondo y foco con `--acento-texto`, que en `axsDia` es el mismo cobalto: sobre el acento,
botón y foco desaparecen (WCAG 1.4.11 y 2.4.7); y anti-IA §3 dice no invertir secciones a media página. **Si está mal:**
una variante «sobre el acento» del botón con su test de 3:1 y la excepción escrita en `PRODUCT.md` es media tarea. Cambia
lo que decía la sección 5 del diseño. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

## D39: Los textos de precio de toda la vidriera salen de `axsPlanes.textos` (2026-12-20)

Hallazgo I3. **Qué:** `crearRegistroDeLaVidriera({ precios, textosDePrecio, opciones })`, con `textosDePrecio` igual a
`axsPlanes.textos` (obligatoria: siempre está); `/a-medida` y el lujo los usan aunque `axsPlanes` no se dibuje ahí.
`axsRubros` sale de la lista de secciones que muestran precios. **Distinto de la revisión:** la revisión proponía tomar
«Desde» de `ajustes.textosDePrecios.desde` y quitar `axsPlanes.textos.desde`. Se deja `axsPlanes.textos.desde`: los
`textosDePrecios` de los ajustes se ven y se piden solo si el molde ofrece una sección con productos (D32 del 4b), así que
para `axs` llegarían vacíos; cambiar esa condición toca a todos los moldes por un solo texto. [Propuesta]

## D40: La regla de las familias corre también sobre lo que dibuja el inicio (2026-12-20)

Hallazgo I4. **Qué:** `VAN_AL_INICIO` pasa a `packages/cms-client/src/catalogo/axs/claves.ts` (lo leen el CMS y el sitio), y
una regla de publicación de `reglas/axs.ts` corre `reglaDeLaMismaFamilia` sobre las visibles que van al inicio, con su
mensaje propio. **Por qué:** `faq`, `contacto`, `axsLegales` y `axsLujo` no van al inicio; puestas en el medio, cortan la
regla del documento sin cortar la página, y el inicio podía mostrar tres «imagen y texto» seguidas (anti-IA §4). Precisa
D4. [Propuesta]

## D41: El presupuesto de JavaScript es la base del 6 más 15 KB (2026-12-20)

Hallazgo I6. **Qué:** primero se mide el 404 del 6 con `pesoDeLaPagina.mjs` y se anota; el inicio no puede pasar esa cifra
por más de 15 KB comprimidos. **Por qué:** la base trae Next 16, React 19, Framer Motion y Lenis, y la portada de Sabrina,
con ese stack, mide 228 a 229 KB (decisiones del proyecto 3); con 130 KB la tarea 15 no terminaba nunca, o terminaba
sacando piezas de una base que es del 6. **Si está mal:** si Fabricio quiere 130 KB, es una decisión sobre la base del 6
(Lenis, Framer Motion) y va como D nueva en los dos expedientes. Cambia la tabla de la sección 17. [Propuesta]

## D42: `next/image` con `remotePatterns` hacia el CMS y la imagen para compartir absoluta (2026-12-20)

Hallazgo I8. **Qué:** la tarea 7 suma `images.remotePatterns` con el origen del CMS de producción y el de desarrollo, y
comprueba si Next 16 bloquea las direcciones locales en desarrollo; la portada usa `preload` (en Next 16 reemplaza a
`priority`); `og:image` es siempre una dirección `https://` absoluta del CMS con ancho y alto, de 1200 por 630, y una
relativa no sale. **Por qué:** ningún sitio del repositorio usa `next/image` hoy, las fotos del CMS llegan de otro origen,
y ningún `metadatosDe` pone `og:image`: una dirección relativa se resolvería contra el dominio de la vidriera y la tarjeta
saldría rota. [Propuesta]

## D43: Las migraciones del sitio de Axs se niegan a revertir con datos (2026-12-20)

Hallazgo I9. **Qué:** el `down()` de las dos migraciones de bloques lanza, con su mensaje en castellano, si alguna tabla
de `axs` tiene filas; el de los enumerados, si algún sitio usa `axs`, `axsDia` o `axsNoche`. Cada una con el test
«revertir con una fila real se niega sin cambiar nada». **Por qué:** revertir se llevaba todo lo que Axs cargó en su
vidriera, también los textos legales revisados por el abogado. Sigue D55 del 6 y D52 del 5. [Propuesta]

## D44: La dirección del sitio sale de `URL_DEL_SITIO_DE_AXS`, y `robots` no bloquea `/alta/` (2026-12-20)

Hallazgo I10. **Qué:** metadatos, canónicas, `sitemap` y `robots` leen `URL_DEL_SITIO_DE_AXS` (DP9 del plan), la variable
que ya usan el 5 y el 6; `ajustes.urlDelSitio` no se usa en la vidriera, y la lista de despliegue pide que el dominio del
cliente `sitio-de-axs` sea el mismo. Con la variable, `robots` bloquea solo la vista previa. **Por qué:** dos fuentes de la
misma dirección pueden diferir (canónicas a un lado, correos a otro) o dejar la vidriera entera en «no indexar» sin que
nadie lo note; y un `Disallow: /alta/` impide que los buscadores lean el `noindex` del 6, así que `/alta/condiciones`,
enlazada desde todas las páginas, podía quedar indexada sin contenido. **Cambia:** D30, en la fuente de la dirección y en lo
que bloquea. [Propuesta]

## D45: Sin ningún rubro abierto, los rubros se muestran sin botón ni página (2026-12-20)

Hallazgo I11. **Qué:** `axsRubros` es obligatoria y no se puede ocultar; si `obtenerOpcionesDelAlta` da `rubros: []`, la
sección muestra los rubros del contenido sin su botón ni su enlace, no hay páginas de rubro, «Rubros» sale del menú y el
`sitemap` no los lista. El texto de los botones del genérico sigue D37. **Por qué:** dejar la sección con el título y sin
ítems, y un menú que lleva a un ancla vacía, se ve roto; mostrar los rubros sigue diciendo qué hace Axs. Precisa D21.
[Propuesta]

## D46: El `proxy.ts` de la vista previa se crea acá y solo corre en `/vista-previa/en-vivo` (2026-12-20)

Hallazgo I12. **Qué:** la tarea 13 crea `sites/axs/proxy.ts` (el 6 no lo crea) con `matcher: "/vista-previa/en-vivo"`, y
un test comprueba que `/alta/x` sigue con `frame-ancestors 'none'` después de sumarlo. **Por qué:** el de Casa Benítez pone
`Content-Security-Policy: frame-ancestors <panel>`; con un `matcher` más ancho pisaría el `frame-ancestors 'none'` de
`/alta/**`, que es la frontera de «Pagar» (D59 del 6). Lo que la revisión informaba al 6 (el `frame-src` de
`next.config.ts` queda fijo al construir) va como nota en su D61. [Propuesta]

## D47: Lo que falta de la revisión: el I2 y los 17 menores, todos corregidos (2026-12-20)

**Qué**, por hallazgo, con su test en la tarea que se nombra:

| Hallazgo | Corrección | Tarea |
|---|---|---|
| I2 | el pie suma solo contacto y privacidad; un test exige un solo enlace al arrepentimiento en la cabecera y uno en el pie (los del 6) y ningún enlace a `/alta/condiciones` puesto por el 7; la tabla del §2, el README y «Lo que este plan supone» nombran D56, D59 (cupón de 6 a 20 y `frame-ancestors 'none'`) y D61 del 6 | 7 |
| 1 | `direccionDelAlta` desde `sites/axs/lib/alta/direccion.ts` (la ruta del 6); el test de ida y vuelta compara `.parametros` y exige `habiaInvalidos === false` | 1 |
| 2 | el README ya no dice que falta decidir el sin sesión; robots y sitemap se atribuyen a la sección 14 del 6 y el `Dockerfile` a su D40; el §7 dice que sin cortesía el endpoint responde `noDisponible` con 200 (D61 del 5); `SitioNoDisponible` se atrapa y se dibuja la página neutra con `noindex` | 7 |
| 3 | `PRODUCT.md` lo crea el 6: la tarea 14 es un Modify, con una sola calibración para el alta y la vidriera | 14 |
| 4 | el detector de montos busca `/\$\s?\d/` y los números de los precios, no `$` a secas; `formatearPesos(29900)` se compara con `"$ 29.900"` | 2, 7 |
| 5 | los llamadores del armado se nombran con su línea (`leerBorrador.ts`, 110 y 127) | 4 |
| 6 | `PLANTILLAS.axs` en `catalogo/plantillas.ts` y `generacion` en la carga, como `casaBenitez.ts:88` | 6 |
| 7 | el script usa `MUESTRARIO=1`, el host sin slug y `/muestrario?tipo=portada&variante=<v>&paleta=<p>` | 8 |
| 8 | `obtenerOpcionesDelAlta` desde el servidor con `next: { revalidate: 60 }` | 7 |
| 9 | un plan que la lista no trae se dibuja con `sinPrecios`, con su test | 9 |
| 10 | `axsPanel` sin celulares iguales en fila (uno grande y los otros corridos) y sus capturas sin datos de clientes reales | 8 |
| 11 | `UnitPriceSpecification` con `unitCode: "MON"`; el diseño dice que Google no muestra fichas de `Service` | 9 |
| 12 | el test de la carga usa JPEG de prueba en una carpeta temporal; sin capturas, la carga usa las fotos de prueba de la aplicación genérica y la vidriera arranca; en producción las sube Axs desde el panel (proyecto 8). Cambia lo que decía D26 de «sin la carpeta» | 6 |
| 13 | «Rubros» lleva a `/#<ancla>` desde cualquier página, con el ancla de `anclaDe` | 7 |
| 14 | si la tarea 14 cambia `axsDia`, el test de `PALETA_DE_AXS` se actualiza a propósito y con una D nueva, porque cambia también el alta | 14 |
| 15 | el build necesita el CMS: lo dice el `Dockerfile` y queda para el proyecto 8 | 12 |
| 16 | una captura del inicio para Fabricio al cerrar la tarea 8, antes de repetir el lenguaje en cuatro páginas | 8 |
| 17 | la tarea 1 pasa a la fase 2; la fase 1 (tareas 2 a 6) ya no espera al 6, y el script de capturas pasa de la 6 a la 8 porque vive en `sites/axs/` | 1, 6, 8 |

**Ningún menor queda sin corregir.** **Distinto de la revisión** solo en el 2: la revisión pedía que `SitioNoDisponible`
«no se deje subir»; se atrapa una vez, en `leerVidriera`, y lo dibuja el layout, no cada página. **Con esto, el plan pasa
de 16 a 17 tareas** (la 12b) y de unas 22 a unas 24 horas. [Propuesta]

---

Las entradas D48 a D53 salen de la segunda lectura de la revisión, sobre `779738c`. Es la última ronda de correcciones del
diseño.

## D48: El formulario de arrepentimiento anda sin JavaScript (2026-12-20)

**Qué:** `AxsFormularioDeArrepentimiento` es un `<form method="post">` común hacia `POST /api/cobros/arrepentimiento` del
CMS, que con un formulario responde una página HTML con el mensaje y un enlace de vuelta (D65 del 5, pedido por este
proyecto); con JavaScript, el mismo formulario llama `pedirArrepentimiento` con CORS (D64 del 5) y muestra el mensaje sin
salir de la página. Un `<noscript>` muestra además el correo y el WhatsApp de Axs, que van en `TEXTOS_DEL_SITIO` porque la
página se dibuja sin el CMS. **Por qué:** sin JavaScript, D32 mandaba al panel, que pide iniciar sesión, y la Resolución
424/2020 pide el botón sin registrarse; un formulario común no necesita CORS y el límite sigue viendo a la persona. Precisa
D32 en el camino sin JavaScript. **Costo:** el correo y el WhatsApp de Axs quedan escritos en el código además del CMS; si
cambian, son dos lugares. [Propuesta]

## D49: La base del presupuesto de JavaScript se mide en `/alta` (2026-12-20)

**Qué:** la base de D41 se mide en `/alta`, comprobando que carga Framer Motion y Lenis; si no, en una página de la
vidriera sin secciones armada solo en una copia de prueba. El presupuesto del inicio es esa cifra más 15 KB. **Por qué:**
el 404 es `global-not-found` y no carga ninguna de las dos: medirlo daba una base baja y un presupuesto que no se cumple.
Precisa D41. [Propuesta]

## D50: Indexar pide una señal propia de producción (2026-12-20)

**Qué:** `INDEXAR_SITIO_DE_AXS=1`, que solo pone producción, apagada por omisión. Sin ella, `robots` no deja indexar nada,
el `sitemap` está vacío y cada página dice `noindex`; con ella y con `URL_DEL_SITIO_DE_AXS`, se indexa. Tests de los dos
estados en las tareas 7 y 12. **Por qué:** `URL_DEL_SITIO_DE_AXS` también está en desarrollo y en la copia de prueba (la
usan el 5 y el 6 para los correos y el pago), así que «sin la variable, no indexar» nunca se cumplía y una copia de prueba
se indexaba con canónicas hacia sí misma. Precisa D30 y D44. **Costo:** quien despliega producción tiene que poner la
señal; olvidarla deja el sitio fuera de los buscadores, y la lista de despliegue del proyecto 8 la nombra. [Propuesta]

## D51: Con el sitio `noDisponible`, cada página devuelve `noindex` en su `generateMetadata` (2026-12-20)

**Qué:** `metadatosDe` recibe el estado de `leerVidriera`, y con `noDisponible` devuelve `robots: { index: false, follow:
false }` aunque se pueda indexar; cada página de la vidriera lo usa en su `generateMetadata`, con un test por página.
**Por qué:** un layout no puede cambiar los metadatos de una página, y el `metadatosDe` de Casa Benítez pone siempre
`index: true`: con el sitio pausado, el layout dibujaba la página neutra pero la página seguía diciendo «indexar». Precisa
D47 (hallazgo 2). [Propuesta]

## D52: La imagen de la portada con `getImageProps` y `fetchPriority="high"`, sin `preload` (2026-12-20)

**Qué:** las dos fuentes del `<picture>` salen de `getImageProps` y la `<img>` lleva `fetchPriority="high"`; no hay
`preload`. **Por qué:** la portada sirve una imagen distinta según el ancho (D36), y la documentación de Next desaconseja
`preload` cuando la imagen del LCP depende del ancho: haría bajar la del otro ancho también. Precisa D42. [Propuesta]

## D53: La tarea 5 exporta `reglaDeLaMismaFamilia`, y el plan del 6 nombra sus rutas nuevas (2026-12-20)

**Qué:** la tarea 5 exporta `reglaDeLaMismaFamilia` de `reglas/publicacion.ts`, que hoy no se exporta, sin cambiar su
cuerpo, para que la regla del inicio (D40) la reuse. Y el 6 alinea su DP8 y los archivos de sus tareas 14, 16 y 17 con su
D61 (`app/(marco)/layout.tsx`, `app/global-not-found.tsx`, `app/(marco)/alta/**`), en su D62. **Por qué:** sin el export la
tarea 5 tenía que copiar la regla, y el plan del 6 todavía nombraba `app/layout.tsx`, `app/not-found.tsx` y `app/alta/**`.
[Propuesta]

## D54: El ejemplo del plan a medida y de la lujo pasa de Casa Benítez a decants (2026-12-28)

**Qué:** Casa Benítez se quitó (D1 y D4 de `docs/auditoria/cambios/2027-01-feat-rediseno-de-sitios/`) y D6 de ese expediente
manda que este proyecto use decants como ejemplo del plan a medida y de la sección de lujo. El `README.md`, el `diseño.md` y el
`tareas.md` de esta carpeta ahora nombran decants (`sites/perfumerias/decants/`, `apps/cms/src/seed/decants.ts`, puerto 3105,
`salida/decants.jpg`) donde decían Casa Benítez, con el mismo sentido: el ejemplo del a medida, la grabación del lujo (de la
portada con giro y la pasarela de giros, no de la pasarela por tramos y el producto estrella), los detectores y el `Dockerfile`
copiados, el sitio que no cambia entre antes y después y la captura de la tarea 6. Las entradas anteriores de este archivo (D11,
D23, D46, D47, D51 y otras) **no se reescriben**: nombran a Casa Benítez porque así se decidieron, y se leen con esta nota.
**Lo que cambia además:** el diseño decía que decants, como cliente real a medida, no aparecía como ejemplo sin permiso escrito;
ahora aparece con su nombre provisorio «Decants» y sus datos de prueba (D5 del rediseño), y el nombre real del negocio y sus
fotos propias siguen pidiendo ese permiso. La grabación de la tarea 11 necesita el material de los giros en `public/lujo/` de
decants (`lujo:traer`, ADR-007), que vive fuera de git. **Por qué:** sin esta nota, el plan de este proyecto apuntaba a un sitio y
a una carga que ya no existen. **Si está mal:** se vuelve a nombrar otro sitio a medida; la carga y el sitio de la tarea 6 son
los únicos puntos que dependen del nombre. [Decidido por Axs el 2026-12-28, a confirmar por Fabricio]
