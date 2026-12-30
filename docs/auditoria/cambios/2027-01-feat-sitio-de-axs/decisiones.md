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

Corregida por D54 (decants como ejemplo a medida).

## D11: El lujo se muestra con una grabación que se reproduce al tocarla, y nace oculto (2026-12-20)

**Qué:** `axsLujo` muestra un video de la pasarela y el producto estrella de Casa Benítez, con póster, controles y
`preload="none"`, y un enlace a la demo. Nace oculta y se muestra cuando la prueba del material del 4b (su tarea 14) salga
bien. **Por qué:** «para ofrecerlas hay que mostrarlas» (modelo, 2.4), pero dibujar el lujo en vivo en la vidriera
duplicaría el material y los productos de la demo en otro cliente y sumaría su peso a la página; y el modelo deja abierto
si el lujo entra en el lanzamiento. **Si está mal:** sumar la pasarela en vivo al molde `axs` con productos propios son
una o dos tareas y el material producido otra vez. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]

Corregida por D54 (la grabación sale del lujo de decants).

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

Corregida por D58 (es la propuesta de partida de la maqueta) y D59 (la alternativa Archivo).

## D17: Dos paletas, `axsDia` y `axsNoche` (2026-12-20)

**Qué:** la clara es la `PALETA_DE_AXS` del 6, que pasa al paquete como paleta del molde (`lib/paleta.ts` del 6 la
reexporta, así el alta no cambia); la oscura es nueva, con el cobalto aclarado a `#8FA6FF`. **Por qué:** todo sitio a medida ofrece al menos una
paleta oscura y un test lo exige [Decidido por Fabricio el 2026-12-20]; dos alcanzan para un sitio que no elige la
clienta. **Si está mal:** una tercera es un objeto de valores y su clave. [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio]

Corregida por D56 (punto 7: `axsDia` es `BASE_DE_AXS` entera) y D59 (c).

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

Corregida por D56 (punto 8: la base del 6 no monta Lenis).

## D23: La vista previa copia las piezas de Casa Benítez o usa el paquete (2026-12-20)

**Qué:** si la mudanza de la vista previa al paquete (D18 de decants) ya se hizo, se usa; si no, se copian otra vez con el
comentario de dónde salen. **Por qué:** la mudanza es un cambio aparte y este proyecto no tiene que esperarla. **Costo:**
una quinta copia hasta la mudanza. [Propuesta]

Corregida por D54 (se copia de decants) y D57 (punto 6: la mudanza está a medias).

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

Corregida por D56 (punto 1: el 6 sí creó `proxy.ts`).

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

Corregida por D56 (hallazgo 8: las opciones con la memoria del 6) y D57 (hallazgo 5: las entradas del armado).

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

Corregida por D56 (punto 8: `/alta` tampoco los carga; vale la copia de prueba).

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


---

Las entradas D54 a D59 salen de la puesta al día del 2026-12-29 contra el código de `5dc332c` (rama `feat/sitio-de-axs`),
con los proyectos 4, 4b, 5 y 6 ya construidos. No reescriben las anteriores: cada entrada vieja que cambia lleva al pie
«Corregida por D__». La tarea 1 anota lo que encuentre desde D60.

## D54: Casa Benítez ya no existe: el ejemplo a medida y el lujo salen de decants, y Sabrina es el segundo (2026-12-29)

**Qué:** Fabricio, el 2026-12-27: «Solo necesitamos 4 sitios, 2 de marca personal y dos de perfumes. Una de cada generico
y 2 personalizadas» y «si, quitá casa benitez y dejá decants». Los cuatro sitios son Rocío Villalba (genérico, marca
personal), Perfumería Acosta (genérico, perfumes), Sabrina (`sites/influencers/sabrina/`, a medida) y decants
(`sites/perfumerias/decants/`, a medida, con las dos secciones de lujo). La quita ya está en esta cadena (`1fd3c05`,
juntada en cobros con `fe0c752`): `CLAVES_DE_MOLDE_QUITADAS = ["casaBenitez"]`
(`packages/cms-client/src/catalogo/claves.ts:188`), sin `seed/casaBenitez.ts` ni `sites/perfumerias/casa-benitez/`.
En este expediente:

- **El ejemplo del plan a medida** (diseño, sección 14) es decants, con su nombre provisorio «Decants» y sus datos de
  prueba (D5 del rediseño de los sitios), cargado como ejemplo inventado: `inventado: true` y la aclaración «Sitio a
  medida en preparación. Los perfumes y los textos son de prueba.». El nombre real del negocio y sus fotos propias siguen
  pidiendo el permiso escrito de sus dueños (D10).
- **Sabrina es el segundo ejemplo a medida** (`axsAMedida.ejemplos` admite dos), real (`inventado: false`) y solo con su
  permiso escrito, que pide Fabricio (D10 sigue): hasta entonces la carga no la pone.
- **La grabación del lujo** (D11) sale de las secciones de lujo de decants. En esta cadena su manifiesto está vacío y las
  dos (`pasarelaDeProductos` en `escenario` y `productoEstrella` en `secuencia`) se dibujan estáticas (CLAUDE.md, ADR-007);
  los giros son del resto del rediseño, que no está en la cadena (D55). La tarea 11 graba lo que haya y `axsLujo` sigue
  oculta hasta que exista material filmado o los giros, como decía D11.
- **Los patrones que el plan copiaba de Casa Benítez se copian de decants:** la carga `apps/cms/src/seed/decants.ts` (pone
  `generacion` en el sitio en la línea 303), y de `sites/perfumerias/decants/` los archivos
  `lib/{sitio,metadatos,textosDelSitio,vistaPrevia,vistaEnVivo,cookiesDeLaVistaPrevia,registro}.ts`, `app/{robots,sitemap}.ts`,
  los grupos `(sitio)` y `(vista-previa)`, `proxy.ts`, `Dockerfile` y sus tests (`sinTextosEscritos`, `sinColoresEscritos`,
  `metadatos`, `vistaPrevia`, `vistaEnVivo`, `noEncontrado`, `dockerfile`). Decants se verifica en el puerto 3105 (D34 del
  sitio de decants).
- **Los sitios que no cambian** en la fase 1 (el contenido publicado igual antes y después) son Sabrina, Rocío Villalba,
  Perfumería Acosta y decants.

**Por qué:** el plan apuntaba a un sitio, una carga y un puerto que ya no existen. **El mismo número que en el rediseño:**
la rama `feat/rediseno-de-sitios` le escribió a este expediente una D54 con el mismo sentido (`cc17424`, fuera de esta
cadena). Esta la reemplaza: aquella cita `decants.ts:471`, `CARPETA_PROVISORIA_DE_DECANTS` y una grabación de los giros,
que son del código de aquella rama. Al juntar las ramas queda esta, con las líneas que el rediseño haya movido. Las entradas
viejas que nombran a Casa Benítez (D11, D23, D34, D46, D47, D51) no se reescriben: se leen con esta. **Si está mal:** otro
ejemplo a medida es un ejemplo cargado desde el panel; cambiar la aclaración es un texto. [Decidido por Axs el 2026-12-29,
a confirmar por Fabricio]

## D55: La rama, la cadena y lo que ya está construido (2026-12-29)

**Qué:** el proyecto 7 se construye en `feat/sitio-de-axs`, que nace de `feat/alta-con-vista-previa` en `5dc332c` y va como
PR #14 sobre el #13 (el del proyecto 6), no en `feat/molde-marca-personal`. Los proyectos 4, 4b, 5 y 6 están construidos en
esta cadena: el plan deja de suponerlos y los cita con archivo y línea («Lo que este plan usa del código», en `tareas.md`).
La fase 1 no espera nada; la tarea 1 sigue primera de la fase 2, pero su comparación con el 6 ya está hecha (D56 y D57) y
le queda la ida y vuelta de los botones.

**El rediseño de los sitios está a medias en la cadena.** Cobros juntó `feat/rediseno-de-sitios` hasta su D6 (`7b0448e`,
con el merge `fe0c752`): la quita de Casa Benítez y el lujo en el molde de decants. No están los 52 commits que siguen en
esa rama (PR #11, `git log HEAD..feat/rediseno-de-sitios`): las variantes `portada.giro`, `pasarelaDeProductos.giros`,
`catalogo.vitrina` y `enlaces.conFoto`, la banda de estudio (`paletas/estudio.ts`), las fuentes Piazzolla y Archivo de
decants (su D24) y sus cinco migraciones `20261228_*_rediseno_*`. **Por qué:** el plan nombraba otra rama y trataba las
piezas del 5 y del 6 como borradores. [Propuesta]

## D56: Lo que el 6 terminado tiene distinto de lo que este plan suponía (2026-12-29)

Es el paso 1 de la tarea 1, hecho por adelantado. Cada diferencia, con lo que cambia en el plan (las rutas son de
`sites/axs/` salvo que se diga otra cosa):

1. **`proxy.ts` ya existe** (líneas 10 a 16): pone la política de contenido del alta (`politicaDeContenidoDelAlta` de
   `lib/alta/politica.ts`: `frame-ancestors 'none'` y el `frame-src` de la vista previa) con `matcher: "/alta/:path*"`. La
   tarea 13 lo modifica, no lo crea: un solo `proxy` que decide por la ruta, con `matcher: ["/alta/:path*",
   "/vista-previa/:path*"]`, la rama de `/alta` igual que hoy y `tests/alta/politica.test.ts` sin cambios. Corrige D46.
2. **`next.config.ts` tiene `images: { unoptimized: true }`** (líneas 10 a 13, «El sitio no usa `next/image` todavía»). La
   tarea 7, al sumar `remotePatterns` (D42), quita `unoptimized` y su comentario.
3. **«Saltar al contenido» ya está:** `TEXTOS_DEL_SITIO.saltarAlContenido` (`lib/textos.ts:9`), primero del `<body>` del marco
   (`app/(marco)/layout.tsx:20-22`). La tarea 7 lo reusa en el layout de la vidriera, no lo suma.
4. **Las opciones y los precios se leen con la memoria del 6:** `leerLasOpcionesDelAlta(cms)` (`lib/alta/opciones.ts:17`, 60
   segundos) y `leerLosPrecios(cms)` (`lib/alta/precios.ts:17`, 300 segundos), con `opcionesDelCms()` (`lib/cms.ts:11`). El 6
   las hizo para no gastar el límite por dirección del CMS (sus comentarios lo cuentan), y `obtenerOpcionesDelAlta` no
   acepta `next: { revalidate }`:
   sus opciones son solo `baseUrl` (`packages/cms-client/src/cliente.ts:12-15`, `alta/index.ts:176-180`). `leerOpcionesDelAlta`
   y `leerPrecios` de la tarea 7 envuelven esas dos con `cache` de React y dan `null` ante un error. Corrige DP7, D47
   (hallazgo 8) y la sección 16 del diseño.
5. **`OpcionesDelAlta.rubros` es una lista de `{ clave, etiqueta }`** (`packages/cms-client/src/alta/index.ts:87`):
   `leerOpcionesDelAlta` la pasa a `readonly ClaveMoldeGenerico[]`, que es lo que pide `leerParametrosDelAlta`
   (`alta/claves.ts:184-187`).
6. **`direccionDelAlta` sale de `@axs/cms-client/claves`** (`packages/cms-client/src/alta/claves.ts:224`) y
   `lib/alta/direccion.ts:7` la reexporta: la tarea 1 no crea nada en `lib/alta/`.
7. **`PALETA_DE_AXS` es `armarPaletaDelCatalogo(BASE_DE_AXS)`** (`lib/paleta.ts:10-37`), con 24 valores propios, y su acento
   como texto es `#1C3AA0`, no `#2346B8` (línea 16): el botón lleno, que pinta con `--acento-texto`, es `#1C3AA0` en `axsDia`.
   La tarea 2 sube `BASE_DE_AXS` entera al paquete como base de `axsDia` (no cuatro valores copiados del diseño del 6), y
   `lib/paleta.ts` la reexporta en la tarea 7 con `tests/paleta.test.ts` sin cambios. Corrige DP4, D17 y la tabla de la
   sección 5 del diseño.
8. **La base del 6 no monta Lenis ni Framer Motion:** están en `package.json`, pero ningún archivo de `app/`, `components/` ni
   `lib/` los importa. La vidriera no monta Lenis (la razón de D22 vale igual) y usa Framer Motion solo por `Reveal` del
   paquete. La base de D49 ya no se puede medir en `/alta` con los dos cargados: se mide en una página de la vidriera sin
   secciones, armada en una copia de prueba (`mktemp -d`), que era la otra rama de D49. Corrige D22 y D49.
9. **`vitest` corre en `node`** (`vitest.config.ts:13`) y `happy-dom` se pide por archivo (`// @vitest-environment
   happy-dom`, como `tests/alta/condiciones.test.tsx:1`). Los tests `.tsx` nuevos hacen lo mismo.
10. **El sitio ya formatea los pesos:** `enPesos` (`lib/alta/formato.ts:6`) usa el mismo `Intl` que `EN_PESOS` de
    `packages/secciones/src/basicos/Precio.tsx:8`. Los componentes de la vidriera viven en `sites/axs/`, así que usan
    `enPesos` y la tarea 2 no toca `Precio.tsx`: lo compartido no cambia. Corrige la sección 10 del diseño. [Propuesta]
11. **El 404 del 6** (`app/global-not-found.tsx`) no tiene enlace de salto y dice su frase en un `<p>`, no en un `<h1>` (lo
    anota el cierre del 6, «MIRAR EN FINAL»). El test de estructura de la tarea 15 recorre las páginas de la vidriera; el
    404 queda para esa revisión del 6.
12. **El pie del 6 escribe `/alta/condiciones`** (`components/PieDeAxs.tsx:19`): el detector «ningún `/alta` escrito en la
    vidriera» de la tarea 7 mira solo los archivos del 7 (`app/(vidriera)/`, `components/vidriera/` y los `lib/` que suma),
    no los del marco ni `lib/alta/`.

Lo que coincide: el grupo `(marco)` con su layout raíz; `global-not-found.tsx` con `experimental.globalNotFound`
(`next.config.ts:20-23`); `CabeceraDeAxs` y `PieDeAxs` con el hueco `children` y sus enlaces fijos
(`components/CabeceraDeAxs.tsx:10-28`, `components/PieDeAxs.tsx:11-31`); `FUENTES_DE_AXS` (`lib/fuentes.ts:23`); el puerto
3106 (`package.json`); `PRODUCT.md`; el test de textos (`tests/textos.test.ts:32`); `/alta/**` con `Referrer-Policy:
no-referrer` y `X-Robots-Tag: noindex, nofollow` debajo de `/alta` (`next.config.ts:29-40`), como suponía D44. Y lo que el
6 deja para el 7 (su README, «Diferido»: las páginas salvo `/alta/**` y el 404, la navegación, los enlaces del pie,
`robots.txt`, `sitemap.xml`, `/legales/arrepentimiento` y los layouts `(vidriera)` y `(vista-previa)`) tiene cada cosa su
tarea: 7 a 13 y 12b. [Propuesta]

## D57: Lo que el CMS y los paquetes tienen distinto de lo que este plan suponía (2026-12-29)

1. **El armado tiene dos entradas, no tres llamadores:** lo publicado (`apps/cms/src/secciones/contrato/contenidoPublicado.ts:63-64`)
   y `armarVistaPrevia` (`secciones/vistaPrevia/leerBorrador.ts:273`, el contexto en las líneas 289 a 296), que arma la
   pestaña (`leerContenidoDeVistaPrevia`, línea 102), la vista al costado (`armarContenidoEnVivo`, 124) y la vista previa del
   alta (`leerVistaPreviaDelAlta`, 144, del proyecto 6). La tarea 4 pone `lugaresPorMolde` en esas dos entradas, y su test
   cubre las tres vistas previas. Corrige D47 (hallazgo 5).
2. **`ContextoDeArmado` ya suma `molde` y `ocultarSinPrecio`** (`contrato/comunes.ts:21-36`); `productosParaLasSecciones`
   vive en `secciones/productosDelSitio.ts:122`, no en `contrato/`.
3. **Las reglas:** `reglaDeLaMismaFamilia` está en `reglas/publicacion.ts:167` (sin exportar, como decía D53) y
   `reglaDelTextoDeEjemplo` en la 399. Los hooks de `sitios` son `reglasDeCadaGuardado` y `reglasDePublicacion`
   (`reglas/hooks.ts:54` y `71`).
4. **La cortesía la da `asegurarCliente(payload, datos, cortesia)`** (`apps/cms/src/seed/muestra.ts:69-87`, que llama
   `asegurarCortesia` de `cobros/servicios/cortesia.ts:98`): la carga del sitio de Axs lo llama con `{ plan: "aMedida",
   motivo: "Sitio propio de Axs" }`. Con una cortesía a medida, el sitio publica sin el pago del diseño
   (`secciones/reglas/contexto.ts:112-134` y `publicacion.ts:443`): la tarea 6 lo prueba.
5. **No hay un test de la paleta oscura que recorra todos los moldes:** el que existe recorre los genéricos
   (`packages/cms-client/tests/alta-claves.test.ts:169`) con `esPaletaOscura`, que acepta solo paletas del alta
   (`alta/claves.ts:136`). La tarea 2 escribe el suyo para `axs`, con el mismo criterio (la claridad OKLab del fondo).
6. **La vista previa está a medias en el paquete:** `@axs/secciones/vista-previa` trae `VistaEnVivo` y sus mensajes
   (`packages/secciones/src/vistaPrevia/index.ts`) y `@axs/secciones/panel` trae `origenDelPanel`. La tarea 13 usa esas
   piezas y copia de decants el resto, con el comentario de dónde salen. Precisa D23.
7. **El muestrario pide `molde=perfumes` para Acosta:** sin `molde` dibuja el de marca personal
   (`sites/genericos/lib/muestrario.ts:22-25`).
8. **Lo que coincide:** `lugaresDeMolde(payload, molde, req?)` (`apps/cms/src/globals/Parametros.ts:556`); `BLOQUES` y
   `MAPEADORES` (`secciones/bloques/index.ts:96` y `106`); `PLANTILLAS` (`packages/cms-client/src/catalogo/plantillas.ts:215`);
   `servicioDisponible` (`apps/cms/src/cobros/servicios/servicioDisponible.ts:19`); `obtenerPrecios` y `PreciosPublicosSchema`
   (`packages/cms-client/src/cobros/index.ts:75` y `13`); `CLAVES_DE_PLAN`, `CLAVES_DE_EXTRA` (con `productoDeLujo`) y
   `RUTA_DEL_ARREPENTIMIENTO` (`cobros/claves.ts:8`, `12` y `20`); `pedirArrepentimiento` (`cobros/index.ts:145`, con
   `credentials: "omit"`); `POST /api/cobros/arrepentimiento` con JSON y con formulario
   (`apps/cms/src/app/api/cobros/arrepentimiento/route.ts:32-36`); `SitioNoDisponible` (`cliente.ts:125`) y su página del
   paquete (`packages/secciones/src/basicos/SitioNoDisponible.tsx:9`); `combinarRegistros`, `REGISTRO_DE_CATALOGO`,
   `crearRegistroDeLujo`, `Reveal`, `useSeMueve` y `jsonParaUnScript`; `BotonDeAccion` con `--acento-texto` (líneas 11 y
   37). `TIPOS_DE_SECCION` es catálogo, Sabrina, decants y lujo (`claves.ts:68`): las exclusivas de Axs van entre las de
   decants y las de lujo. [Propuesta]

## D58: Una maqueta aprobada por Fabricio antes del código de las páginas (2026-12-29)

**Qué:** la tarea nueva 6b («Maqueta») va entre la fase 1 y las páginas, y registra la aprobación de Fabricio y lo que la
maqueta cambie del diseño. Las tareas 7 a 13 no empiezan sin esa aprobación anotada; la 1 sí (no dibuja nada). La maqueta
la hace otra persona en paralelo en `.superpowers/sdd/rediseno/maquetas/axs/`, fuera de git; la tarea no escribe código de
producto. D16 («el muestrario», el cobalto y Bricolage Grotesque) queda como la propuesta de partida para la maqueta, no
como una decisión cerrada. Si la maqueta cambia la paleta o la tipografía, cambian también las del alta (una sola
identidad, D16): los valores entran en la tarea 7, con el test de `PALETA_DE_AXS` (`sites/axs/tests/paleta.test.ts`) o el
de las fuentes (`tests/marco.test.tsx:130`) cambiados a propósito y una D nueva. La tarea 14 compara lo construido con la
maqueta aprobada en lugar de decidir la dirección. Todo lo que se le muestra a Fabricio (la maqueta, las capturas, la
vista previa) lleva fotos reales; los degradés de `sites/genericos/pruebas/fotos.mjs` quedan solo para los tests y para
que la vidriera arranque sin la carpeta (D47, hallazgo 12).
**Por qué:** es la regla de Fabricio para los sitios a medida, y el de Axs es uno: diseño real con las skills `impeccable` y
`modern-web-guidance`, fuentes que no sean las típicas de IA, fotos reales y la maqueta aprobada antes del código. La puso
el 2026-12-28, al ver decants: «El diseño es básico y se nota demasiado que es hecho por IA, usaste la skill modern?».
**Costo:** las tareas 7 a 13 esperan la aprobación; la fase 1 y la tarea 1 no. [Decidido por Fabricio]

## D59: El rediseño de los sitios (PR #11) y esta cadena: capturas, migraciones y la paleta oscura (2026-12-29)

**(a) Las capturas de los ejemplos** (tareas 8 y 14) se sacan cuando el #11 esté juntado con esta cadena, y las de Rocío
Villalba y Perfumería Acosta, cuando sus fotos reales estén cargadas. Hoy, en las dos ramas, los dos sitios de muestra
dibujan los degradés de `fotos.mjs`: D2 y D3 del rediseño (fotos de bancos con licencia libre) no tienen código en ninguna
de las dos (ningún archivo fuera de sus documentos nombra un banco de fotos), y solo las fotos de producto de Acosta pueden
salir de una carpeta local (`apps/cms/src/seed/muestra.ts:38-47`). Decants con su diseño nuevo corre solo desde el checkout
del rediseño. Las páginas se construyen igual, con las fotos de respaldo: lo que espera es la imagen que se sube al panel.
Si Fabricio quiere ver capturas antes, el script de la tarea 8 apunta a los sitios que corren desde aquel checkout, con su
propio CMS y su propia base `axs_verif_*` en otros puertos, porque sus migraciones no son las de esta cadena. **Si está
mal:** sacarlas ahora desde aquel checkout cuesta levantar dos CMS a la vez (una tarde), y se regeneran igual al juntar
(D26). [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

**(b) Las migraciones y `TIPOS_DE_SECCION` al juntar.** `TIPOS_DE_SECCION` es el mismo en las dos ramas: el rediseño no
suma tipos, suma variantes al final de cuatro listas de `VARIANTES` y `FAMILIAS` (`portada`, `catalogo`, `enlaces` y
`pasarelaDeProductos`). Las exclusivas de Axs entran entre las de decants y las de lujo (D57); el choque es de texto en
`claves.ts` y en `contrato.ts`, y se resuelve dejando las dos cosas. Los enumerados no chocan: Axs suma valores al de los
moldes (`axs`) y al de las paletas (`axsDia`, `axsNoche`), y el rediseño, a los de las variantes de cada bloque. Las
migraciones siguen la regla de la nota a D12 del rediseño: las cinco suyas se fechan, al juntar, después de la última
migración del árbol junto. Las de este proyecto se crean con la fecha del reloj (después de
`20261229_045858_coleccion_de_altas`, la última de hoy) y no se renombran: si el #11 se junta antes de la tarea 2, quedan
después de las del rediseño sin hacer nada; si se junta después, las del rediseño se fechan después de las de Axs. En los
dos casos se regeneran el `.json` de la más nueva sobre el árbol junto y `payload-types.ts`, y `NEGATIVAS` sigue el orden
de las fechas. Conviene juntar el #11 antes de la tarea 2: es la única forma de que nadie renombre nada dos veces.
[Propuesta]

**(c) La paleta oscura.** La regla de que todo sitio tenga una paleta oscura (Fabricio: «Si quiero la sunga paleta osucra,
todos los sitios deberian tenerlo.», D37 del sitio de decants y D86 del molde de marca personal) ya se cumple en esta
cadena: `noche` en marca personal, `oud` en perfumes, `sabrinaCacao` y `decantsNoche`. El #11 no suma paletas oscuras
(cambia `paletas/decants.ts` y suma la banda de estudio, `paletas/estudio.ts`). El molde `axs` la cumple con `axsNoche`,
que ya estaba planeada (D17): quedan las dos, una clara y una oscura, sin una tercera. El marco (el alta y el
arrepentimiento) sigue en `axsDia` porque no lee el CMS (D35). Los valores de `axsNoche` los fija la maqueta (D58). La
alternativa tipográfica de D16, Archivo, es la fuente de texto de decants en el #11 (su D24): deja de valer como
alternativa, y la tipografía la elige la maqueta. **Si está mal:** sumar una paleta oscura al marco obliga al alta a leer
el CMS (contra D57 del 6). [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]

## D60: El ejemplo del plan a medida y de la lujo pasa de Casa Benítez a decants (2026-12-28; era la D54 de la rama del rediseño)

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

## D61: Las dos D54 al juntar el rediseño de los sitios (2026-12-29)

**Qué:** la rama `feat/rediseno-de-sitios` (PR #11) le escribió a este archivo una D54 el 2026-12-28 (`cc17424`), y esta
rama escribió la suya el 2026-12-29 (`2ff85e1`) sin conocer aquella, por estar fuera de la cadena. Al juntar el #11 en
`feat/sitio-de-axs` las dos quedan sin perder texto. La correspondencia:

| En la rama del rediseño | En este archivo, desde la junta |
|---|---|
| D54 «El ejemplo del plan a medida y de la lujo pasa de Casa Benítez a decants» (2026-12-28) | **D60**, con el texto igual y solo el título renumerado |
| (no existía) | **D54** «Casa Benítez ya no existe: el ejemplo a medida y el lujo salen de decants, y Sabrina es el segundo» (2026-12-29), sin cambios |

Se renumeró la del rediseño y no la de acá porque D54 a D59 de esta rama ya los citan el `README.md`, el `diseño.md`, el
`tareas.md` de este expediente y el informe de la puesta al día; la del rediseño la citan solo, como «el detalle está en su
D54», el `README.md` (línea 42) y D28 (punto 5) del expediente del rediseño, que hablan de que este proyecto usa decants
como ejemplo: las dos D54 dicen eso, así que esas citas se leen igual con cualquiera de las dos. Donde D60 y D54 discrepan
manda D54, que es la más nueva y está escrita contra el código de esta cadena (Sabrina como segundo ejemplo, la grabación
del lujo estática hasta que haya material). Lo que D60 nombra del código del rediseño ya está en esta cadena: `CARPETA_PROVISORIA_DE_DECANTS` existe, y
`generacion` está hoy en `seed/decants.ts:469` (D60 dice 471 y D54 dice 303, cada una del código que leyó).
La tarea 1 anota lo suyo desde la entrada que siga a la última de este archivo, no desde D60 como decía el párrafo que
abre D54. **Por qué:** el archivo es append-only y ninguna de las dos se pierde. **Si está mal:** se
corrige con una entrada nueva; ninguna de las dos se reescribe. [Decidido por Axs el 2026-12-29]

## D62: El rediseño de los sitios queda juntado antes de la tarea 2 (2026-12-29)

**Qué:** se juntaron en esta rama los 52 commits de `feat/rediseno-de-sitios` que faltaban desde `7b0448e`, con un merge
sin reescribir nada (`merge: junta el rediseño de los sitios en el sitio de Axs`), como recomendaba D59 (b). Lo que esto
cambia para el plan: (1) **Las migraciones.** Las cinco del rediseño se fecharon después de la colección de altas (D30 del
rediseño): de `20261229_063105_rediseno_productos` a `20261229_121654_rediseno_contador`, que es hoy la última registrada y
cuyo `.json` es el que genera el CLI sobre el árbol junto (`payload migrate:create --skip-empty` no genera nada). Las del
molde `axs` (tarea 2) se crean con la fecha del reloj, posterior a esas cinco, y su negativa va primera en `NEGATIVAS`;
los tests de migraciones que cuentan desde el final suman una más cada vez, como hasta ahora. (2) **Dos reglas nuevas en
el tipo de los incumplimientos.** El alta le sumó a cada incumplimiento la regla que lo produjo (`regla`), y el rediseño
sumó dos que no la decían: la de la pasarela de giros, que pasa a ser la regla de publicación `pasarelaDeGiros` (al paso
«Secciones» de «Primeros pasos»), y la del énfasis de la portada con giro, que es `campo` como las demás reglas de un
campo. (3) **Las anclas también en la vista previa del alta.** Git juntó sin conflicto la llamada de
`leerVistaPreviaDelAlta` a `armarVistaPrevia`, que con el parámetro nuevo del rediseño pasaba `[]` como anclas; ahora las
calcula igual que la vista previa del panel, así la vitrina del sitio generado abre sus fichas. (4) **Lo que D54 a D59
daban por fuera de la cadena** (los giros, la vitrina, `enlaces.conFoto`, la banda de estudio, Piazzolla y Archivo) ya
está: lo que esas entradas dicen de «cuando el rediseño esté juntado» vale desde ahora, y las capturas de la tarea 8
siguen esperando solo las fotos reales de Rocío Villalba y Acosta (D59, a). **Por qué:** D59 (b): juntar antes de la tarea
2 es la única forma de que nadie renombre migraciones dos veces. **Si está mal:** la junta es un merge: se revierte con
`git revert -m 1` mientras no haya nada encima. [Decidido por Axs el 2026-12-29]

## D63: La maqueta de la vidriera queda aprobada, y lo que cambia del diseño (2026-12-29)

**Qué:** Fabricio miró la maqueta el 2026-12-29 y respondió: «si, aprobala así y seguí con el proyecto 7». Con esto la
tarea 6b está hecha y las tareas 7 a 13 pueden empezar (D58). [Decidido por Fabricio]

**La versión aprobada** está fuera de git, en `.superpowers/sdd/rediseno/maquetas/axs/` (la sirve
`http://127.0.0.1:4301/maquetas/axs/`, vistas `#inicio`, `#planes` y `#a-medida`), escrita el 2026-12-29 entre las 16:11 y
las 16:52. El informe de su autor está en `.superpowers/sdd/tareas-2027-01-feat-sitio-de-axs/maqueta-report.md`. Sus
huellas (SHA-256), para saber si lo que se mira después es lo mismo:

| Archivo | SHA-256 |
|---|---|
| `index.html` | `fd96ac44ee37d260e791ef53910a53afc8beea2c2d0f231e46300989eedaac3a` |
| `estilos.css` | `0fee6e8148eee8ccb0c4844f12762931ee71d97c7f41aec47dd28b6fdbf11083` |
| `assets/abanico.png` | `0f75da7fa93d5347b624ab3c2700f74844cb3699f0bfeaa845fbd7e18045fcdf` |
| `assets/portada-celular.png` | `0bd7f4af7543bfe117fc4ad46c6cd175e03912b7c0c2ec08288ba36fd63fafef` |
| `capturas/inicio-1440.png` | `84b6edc3aeb69672b245482d08ed1cde7875b9214e342c4f497a5e7de113d060` |
| `capturas/inicio-390.png` | `37ea132efb7fc215ec44f436f92d49a13c0bbee8ad239d85f1e133d6d0730716` |
| `capturas/planes-1440.png` | `184a2ff8f58a313bbc0cd5a26613c6df9153183ed7b8ec8d4b72e90fdb0d8a1c` |
| `capturas/planes-390.png` | `7e99f0a1e117e1c0c16d842146c9cde419759ba9dff9ddb0b16e91540e9a005e` |
| `capturas/a-medida-1440.png` | `194445944bd032d09d3ebca10087718719b3742a5c88f03b1e03b45e12c0244c` |
| `capturas/a-medida-390.png` | `d8c3bb839759325a18059cd0254af6ad2d2d8128d6a60bb98b61181f9252a5d3` |

**Lo que no cambia:** la paleta `axsDia` (los 24 valores de `BASE_DE_AXS`, uno por uno) y la tipografía (Bricolage
Grotesque sola, más los íconos de Phosphor, las dos locales). La tarea 7 no toca `sites/axs/lib/fuentes.ts` ni los tests
que fijan las fuentes y `PALETA_DE_AXS`, y el alta queda igual. La alternativa amarilla de D16 queda descartada. `axsNoche`
sigue de partida: la maqueta dibuja solo `axsDia`, así que la fijan el test de contraste de la tarea 2 y las capturas de la
tarea 14.

**En qué difiere de la sección 5 del diseño:**

1. **La portada:** el abanico es de cinco tiras de celular (Rocío Villalba en Lapacho, Laguna y Noche; Perfumería Acosta
   en Azahar y Oud), cada una con su rótulo debajo (nombre, paleta y dos muestras de color), en PNG con fondo
   transparente; el diseño decía cuatro portadas, dos por sitio. En el celular va la tira de Rocío en Lapacho, derecha.
   Debajo de la imagen, una leyenda dice que los sitios son de muestra.
2. **Los rubros:** cada uno muestra su captura en varias paletas (Lapacho, Bañado, Laguna y Noche; Azahar, Iris y Oud), y la
   persona las cambia con botones de opción nativos, sin JavaScript (`:has`) y con el teclado, con un fundido de 260 ms. El
   de perfumerías muestra el catálogo, no la portada. Las filas alternan 7 y 4 columnas.
3. **El panel:** recortes de capturas de computadora (una grande y dos chicas corridas), no de celular.
4. **La frase y los pasos:** la frase va en dos párrafos (la grande y la aclaración), y los tres pasos tienen anchos
   distintos, con la captura de la vista previa del alta en el del medio.
5. **El a medida:** los ejemplos son Decants (su catálogo) y Sabrina (su sitio en el celular); el lujo es el giro de un
   frasco de decants, que arranca con un botón «Ver la grabación», más la captura de la sección quieta con su leyenda. El
   diseño pedía la grabación de la sección entera.
6. **El movimiento:** el del diseño, con números: los bloques suben 14 px una vez, en 520 ms; la flecha de los enlaces se
   corre 3 px; nada con `prefers-reduced-motion`.
7. **El botón lleno** pinta con `--acento` (`#2346B8`); el diseño, con `--acento-texto` (`#1C3AA0`).

**Las reglas sobre la maqueta (paso 2 de la tarea 6b):**

- **Sin raya:** ninguna en `index.html`, `estilos.css` ni en el HTML del abanico. Pasa.
- **Un solo acento:** el cobalto, con sus dos derivados de `BASE_DE_AXS` (`#1C3AA0` y `#DCE3F5`); el resto son grises. Los
  colores escritos en línea (las muestras de las paletas de los rubros y el fondo `#0F2A22` del reproductor) no son un
  segundo acento, pero en el código no pueden ir escritos: salen de `PALETAS` y de los tokens (cambio al construir).
- **Ninguna sección pintada con el acento** (D38): rubros, extras y lujo van sobre `--fondo-alterno`, el cierre sobre
  `--superficie` y el pie sobre `--fondo-alterno`. Pasa. El acento llena solo controles: el botón y el círculo del botón de
  la grabación, que se acepta porque es un botón y no una sección.
- **Fuentes:** solo Bricolage Grotesque y Phosphor, locales. Ninguna prohibida ni Archivo. Pasa.
- **Fotos reales y ningún degradé de `fotos.mjs`:** Rocío y Acosta con las fotos de Unsplash del rediseño
  (`.superpowers/sdd/rediseno/fotos/fuentes.md`, «Ninguna es generada con IA»), Sabrina, decants y el panel con capturas
  reales; la de la vista previa del alta muestra la silueta del propio alta, que es lo que la persona ve antes de cargar
  sus fotos, no un degradé. Pasa.
- **Ninguna imagen generada con IA:** no pasa. El material de decants (los giros, los frascos) está hecho con Higgsfield.
  Queda como excepción (duda 2, abajo).
- **El panel solo con sitios de muestra:** no pasa. Un recorte es del panel de Sabrina (dice «Sabrina Báez» en el campo
  Cliente). Queda con la misma condición que su ejemplo (duda 1).
- **La aclaración de un ejemplo inventado:** no pasa. Decants se dibuja sin «Sitio a medida en preparación. Los perfumes y
  los textos son de prueba.». Cambio al construir: la aclaración va debajo de su captura, porque el esquema la exige a todo
  ejemplo inventado (D54, sección 14).
- **Sin «tells»:** sin etiquetas en mayúsculas, sin numeritos, sin tres tarjetas iguales, sin pastillas sobre fotos (los
  botones de las paletas van debajo de la captura), íconos de Phosphor. Pasa.
- **Sin JavaScript:** el cambio de paleta y el contenido de los bloques se ven sin él; el video del lujo no: en la maqueta
  no tiene `controls` y solo lo arranca el botón. Cambio al construir: el `<video>` lleva `controls` en el HTML y el botón
  es un agregado de JavaScript.
- **Toda combinación del panel en las dos paletas:** no se puede comprobar sobre la maqueta, que dibuja un solo orden y
  solo `axsDia`. Queda para las capturas de la tarea 14 (las dos paletas) y la regla de las familias del inicio (D40).

**Las siete dudas del informe, resueltas como están en la maqueta.** [Decidido por Axs el 2026-12-29, a confirmar por
Fabricio]

1. **Sabrina y decants como ejemplos, y el panel de Sabrina:** se muestran. Decants va con su nombre provisorio y su
   aclaración (D54). Sabrina entra en la carga como segundo ejemplo, real; esto cambia lo que D54 decía («hasta entonces la
   carga no la pone»). Su permiso escrito, y el de los dueños de decants para su nombre real, siguen siendo condición para
   publicar la vidriera (proyecto 8); sin él, su ejemplo y la captura de su panel se cambian desde el panel antes de
   publicar.
2. **El material de decants hecho con IA:** vale en la vidriera, como excepción a «ninguna imagen generada con IA»: es el
   trabajo entregado de un sitio, tal como se ve en él. Nada más de la vidriera puede ser generado.
3. **El proceso del encargo:** queda como lo dice la maqueta: «Nos contás qué vendés y cómo lo contás hoy. Te mostramos una
   dirección de diseño, la ajustamos juntos y la construimos.» y, en el cierre del a medida, «Te respondemos con una
   propuesta y el precio del diseño para tu caso.».
4. **«Tu sitio en una dirección de Axs, o en tu dominio con el extra»:** queda así, sin nombrar el dominio; la forma real de
   la dirección es del proyecto 8.
5. **Las preguntas frecuentes:** «Pagás el mes o el año y te das de baja cuando quieras, desde tu panel.» y el aviso por
   correo antes de un aumento quedan como textos de partida.
6. **«Si sabés mandar una foto por WhatsApp, sabés cambiar tu sitio.»:** queda.
7. **El enlace «Ver la sección en Decants»:** la carga pone la dirección provisoria de la maqueta (`https://decants.example`),
   y `axsLujo` nace oculta hasta que el enlace tenga la dirección real (proyecto 8), así nadie ve un enlace roto.

Los textos de la maqueta son los de partida de la plantilla (tarea 6) donde hay un campo para ellos.

**Lo que cambia en el diseño y en las tareas** [Propuesta]:

- **Diseño, sección 5:** la portada, los rubros, la composición por página, las imágenes (las dos excepciones), el
  movimiento y la paleta (la alternativa descartada, `axsNoche` todavía de partida).
- **Sección 8.1:** `axsPortada` suma `leyenda` y `leyendaCelular` (120 cada una, obligatorias), que no cuentan entre los
  cuatro elementos de la portada. Tareas 3 y 8.
- **Sección 8.2:** `axsRubros` suma `textoDeLasPaletas` (20) y cada rubro cambia `imagen` por `muestras` (de 1 a 4, cada una
  `{ paleta, imagen, imagenCelular }`, con una paleta del molde del rubro y sin repetir); la etiqueta y los dos colores de
  cada botón salen de `ETIQUETAS_DE_PALETA` y de `PALETAS`, nunca escritos. Tareas 4, 6, 8 y 10. Es un cambio de esquema,
  pero la tarea 4 todavía no empezó: no hay migración que rehacer.
- **Sección 8.3:** las capturas del panel pueden ser de computadora; la variante sigue llamándose `celulares`.
- **Sección 8.6:** `axsLujo` suma `textoDelBoton` (30), `detalleDelVideo` (40) y `captura` (opcional, `{ imagen, leyenda
  (160) }`); el video es el giro de un producto de decants; el `<video>` lleva `controls` en el HTML y el botón tapa el
  póster solo con JavaScript. Tareas 3, 6 y 11.
- **Sección 14:** Sabrina entra como ejemplo real; Decants con su aclaración; las capturas del panel; el script saca una
  captura por paleta de cada rubro y arma el abanico de cinco tiras con sus rótulos en PNG. Tareas 6 y 8.
- **Lo que no se construye como en la maqueta, y la tarea 14 no cuenta como diferencia:** el botón lleno es `BotonDeAccion`
  `principal` (con `--acento-texto`), como pide la sección 8 para todo botón; la frase y los pasos se dibujan con los
  componentes del catálogo (`proposito` tiene un ícono y un solo texto, `comoTrabajo` un copete y ningún paso con foto), sin
  los dos párrafos ni la captura del paso del medio, porque cambiarlos cambia esas secciones en todos los sitios
  (restricción «lo compartido no cambia»); los colores que la maqueta escribe en línea salen de la paleta.
- **Tareas:** la 7 (lo que no se toca y lo que vale al construir para las 8 a 14), la 3, la 4, la 6, la 8, la 10, la 11 y
  la 14 (la pasada compara con esta versión y las capturas con `axsNoche` hacen la comprobación que la maqueta no da). La
  tarea 6b pedía corregir solo las tareas 7 a 14, pero los campos nuevos son de los esquemas y la carga (tareas 3, 4 y 6),
  que todavía no empezaron.

**Por qué:** es la regla de D58: la maqueta aprobada fija la dirección y el código la sigue; lo que no se construye igual se
dice acá con su razón, para que la tarea 14 no lo cuente como un error. **Si está mal:** cambiar un texto de partida, un
ejemplo o una captura se hace desde el panel. Si la baja desde el panel no existe al publicar (el informe de la maqueta no
encontró nada que la haga), la respuesta de esa pregunta se cambia desde el panel antes de publicar. Volver a una captura
fija por rubro es quitar `muestras` antes de la tarea 4; después, una migración más. Si Fabricio no acepta el material de
IA de decants, el lujo sigue oculto y el ejemplo de decants usa una captura sin él.

## D64: Las correcciones del escaneo previo del plan y de la revisión de la maqueta (2026-12-29)

**Qué:** antes de la tarea 2, el plan se contrastó con el código de `ef2f5c7` (después de la junta del rediseño, D62) y la
tarea 6b tuvo su revisión. Los dos encontraron puntos donde el plan, tal como estaba, no se podía ejecutar o dejaba la suite
roja en archivos que no autorizaba. Se corrigieron en `tareas.md` y en `diseño.md`, con la spec como autoridad; los demás
hallazgos menores quedan para la revisión de cada tarea. Lo que se decidió:

- **B1. Los textos del formulario de arrepentimiento** van en un grupo nuevo, `TEXTOS_DEL_SITIO.formularioDeArrepentimiento`.
  `TEXTOS_DEL_SITIO.arrepentimiento` ya existe (`sites/axs/lib/textos.ts:11`) y es el texto del enlace de la cabecera y el
  pie del 6: convertirlo en grupo rompía el marco y el alta. Tarea 12b y sección 15 del diseño. [Propuesta]
- **B2. La línea del `matcher` en `sites/axs/tests/alta/politica.test.ts:71`** cambia a propósito, de `toBe("/alta/:path*")`
  a `toEqual(["/alta/:path*", "/vista-previa/:path*"])`, porque fija el `matcher` como texto y la tarea 13 tiene que
  sumarle la vista previa. El resto de ese archivo, que prueba las respuestas de `/alta` (líneas 61 a 67), queda igual: la
  rama de `/alta` no cambia (D46, D56). Esta es la D que la tarea 13 cita. [Propuesta]
- **B3. La pestaña de la vista previa tiene su página,** `app/(vista-previa)/vista-previa/borrador/page.tsx`, y el
  `route.ts` copiado de decants redirige ahí y no a `/`: el de decants lee el borrador desde las páginas del sitio y su
  proxy corre en todas, y la vidriera tiene las páginas estáticas y fuera del proxy. Tarea 13 y sección 20. [Propuesta]
- **B4. El `action` del formulario de arrepentimiento sale de `NEXT_PUBLIC_URL_DEL_CMS`,** por una función nueva en
  `sites/axs/lib/arrepentimiento.ts`, porque `opcionesDelCms()` da en el servidor `URL_DEL_CMS`, que puede ser interna, y
  sin JavaScript el navegador mandaría el formulario a una dirección que no alcanza. `lib/cms.ts` del 6 no cambia. Tarea 12b
  y sección 15. [Propuesta]
- **B5. Las fotos y el video obligatorios de una exclusiva que se puede ocultar** (`axsLujo.video` y `poster`,
  `axsAMedida.imagen`, `axsPanel.capturas[].imagen`) se piden solo si la sección se ve, con `SOLO_SI_LA_SECCION_SE_VE`
  (`apps/cms/src/secciones/bloques/comunes.ts:246-259`). Sin eso, `axsLujo` no podía nacer oculta sin su video y la carga no
  publicaba. La carga deja el video vacío y pone el póster de respaldo. Tareas 3 y 6, sección 8. [Propuesta]
- **B6. Las migraciones de las tareas 2, 3 y 4 entran en la tanda:** cada una suma su negativa, primera en `NEGATIVAS`
  (`apps/cms/src/lib/tandaDeMigraciones.ts:169`), se suma a la lista de `migracion-tanda-de-los-moldes.test.ts:71`, cambia el
  test de la que deja de ser la última y lleva el par de tests de la colección de altas (con la tanda y sin ella). Sin
  esos archivos en Files, `pnpm test` quedaba rojo. [Propuesta]
- **B7 y los hallazgos 1 y 2 de la revisión. Los nombres de las capturas** quedan en una constante,
  `CAPTURAS_DEL_SITIO_DE_AXS`, exportada de `apps/cms/src/seed/sitioDeAxs.ts` (tarea 6), que dice para cada nombre el campo
  que llena y quién lo produce; la tarea 8 la consume y su test compara los nombres del script con ella. `<clave>` es la
  clave del molde (`marcaPersonal`), nunca la ruta, y `<paleta>` una `ClavePaleta`. El script de la tarea 8 saca la portada,
  las muestras de los rubros, las dos de decants y la de Sabrina; los tres recortes del panel se hacen a mano en la tarea 8;
  el video, el póster y la captura del lujo se suben desde el panel en la tarea 11. Lo que falta usa la foto de respaldo.
  [Decidido por Axs el 2026-12-29, a confirmar por Fabricio]
- **Hallazgo 3 de la revisión y menor m2. La numeración:** D60 a D64 ya existen, así que la tarea 1 anota desde D65. La
  revisión pedía «desde D64», pero D64 es esta entrada.
- **Hallazgo 4 de la revisión. El aislamiento entre clientas en las fotos nuevas:** la tarea 4 suma «una foto de otro cliente
  sale ausente» para `rubros.muestras[].imagen` e `imagenCelular`, y la tarea 3 lo extiende a `axsLujo.captura.imagen`.
  [Propuesta]
- **Menores del texto del plan** [Propuesta]:
  - Las líneas que corrió la junta, en «Lo que este plan usa del código» y en las tareas 4, 5 y 6: `CLAVES_DE_MOLDE_QUITADAS`
    en la 194, `SeccionSchema` en la 373, `productosParaLasSecciones(req, sitio, bloques, opciones)` en
    `productosDelSitio.ts:148`, `armarVistaPrevia` en la 276 con su contexto en las 292 a 300, `armarContenidoEnVivo` en la
    125, `leerVistaPreviaDelAlta` en la 146, lo publicado en `contenidoPublicado.ts:64-66`, `reglaDeLaMismaFamilia` en la
    170, `reglaDelTextoDeEjemplo` en la 421, `incumplimientosDePublicacion` en la 474, `incumplimientosDeCadaGuardado` en
    `cadaGuardado.ts:238` y `generacion` de decants en `seed/decants.ts:469`.
  - Los archivos que las tareas tocaban sin nombrarlos: `apps/cms/src/collections/Sitios.ts:50`, `catalogo/index.ts`, las
    reexportaciones de `catalogo/claves.ts` y `packages/cms-client/tests/catalogo.test.ts` (tareas 2 a 4);
    `apps/cms/src/altas/dominio/primerosPasos.ts:37` (tarea 5); `packages/cms-client/tests/plantilla.test.ts:89` (tarea 6).
  - En la tarea 7, un tipo propio, `OpcionesDeLaVidriera`, para las opciones del alta ya pasadas a claves, en lugar de
    `OpcionesDelAlta` de `cms-client`, y `metadatosDe(lectura: LecturaDeLaVidriera, pagina)`, porque con `noDisponible` no
    hay ajustes y la página tiene que decir `noindex` (D51).
  - `BotonAlAlta` es un `Link` con los estilos que `BotonDeAccion` exporta, sin cambiar lo que dibuja `BotonDeAccion`:
    `BotonDeAccion` pide una acción del contrato, que no puede ir a `/alta`, y copiar sus estilos sería duplicarlos. Esto
    ajusta lo que D63 decía («se construye con `BotonDeAccion`»).
  - El test de `generateMetadata` de cada página (título, descripción, imagen, canónica con y sin la variable y `noindex`
    con `noDisponible`) va en el paso 1 de la tarea dueña de la página: 8, 9, 10, 11 y 12.
  - `lib/registro.ts` entra en Files de las tareas 10 (`axsRubros` completa), 11 (`axsAMedida`, `axsLujo`) y 12
    (`axsLegales`, `contacto`), porque la vista previa de la 13 las dibuja todas.
  - Los tests de la tarea 1 prueban `PEDIDOS_DE_LA_VIDRIERA`, que pasa a ser un registro (`{ generico, porRubro, aMedida
    }`), y no `direccionDelAlta` del 6, que ya está probada y no se veía fallar.
  - La tarea 2 no escribe su propio test de la paleta oscura ni del AA: suma `axsNoche` y `axsDia` a las listas de
    `packages/secciones/tests/paletas.test.ts:259-268`, que ya recorre todo molde con el criterio de D86, y el AA lo cubren
    sus bucles.

**Por qué:** cada resolución es la corrección mínima que deja ejecutable la tarea, con la spec mandando sobre el plan. **Si
está mal:** son cambios de texto del plan; el más caro de revertir es B5, que, una vez construida la tarea 3, pide otra
migración si se quiere volver a pedir siempre las fotos. Otra convención de nombres para las capturas es cambiar la
constante antes de la tarea 6.


## D65: La forma de `MARCAS_DE_AXS` (2026-12-29)

**Qué:** `MARCAS_DE_AXS` (`packages/cms-client/src/catalogo/axs/claves.ts`) es un objeto cuya clave es el camino del campo tal cual lo
escribe DP5 (`"axsRubros.rubros.textoDeLugares"`, `"axsPlanes.textos.conPagoInicial"`, `"axsLujo.textoDelPrecio"`) y cuyo valor es la lista
de marcas con llaves (`["{monto}", "{cuotas}"]`), con el tipo `MarcaDeAxs` para cada una. El camino nombra el campo, no la fila: no lleva
el número de elemento de una lista (`rubros.textoDeLugares`, no `rubros.0.textoDeLugares`). Sale también por `@axs/cms-client/claves`, sin
Zod. **Por qué:** DP5 fijaba los campos y las marcas pero no la forma, y la leen dos consumidores que no comparten código: el panel (qué
marcas decirle a quien edita) y la regla de cada guardado de la tarea 5 (rechazar una marca de otro campo o inventada). Un objeto
indexado por el camino se consulta sin recorrer una lista. Un test de cada tarea (la 3 y la 4) comprueba que cada camino cae en un texto
de su esquema y de su bloque. **Si está mal:** cambiar la forma a una lista de `{ seccion, campo, marcas }` es cambiar una constante y
dos consumidores, ninguno de los cuales existe todavía salvo el test de la tarea 3. [Propuesta]

## D66: Los valores de `axsNoche` que derivó la tarea 2 (2026-12-29)

**Qué:** `axsNoche` (`packages/secciones/src/paletas/axs.ts`) tiene los seis valores de la sección 5 del diseño (`fondo #111318`,
`superficie #1A1D24`, `texto #ECEEF2`, `acento #8FA6FF`, `textoSobreAcento #111318`, `acentoTexto #8FA6FF`) y el resto derivado de
ellos, en el mismo tinte frío: `fondoAlterno #171A21`, `acentoSuave #232B45`, `textoSecundario #C3C8D3`, `textoTenue #A1A8B6`, `borde
#2C313C`, `bordeTenue #22262F`, `textoDeTarjeta #ECEEF2`, `fondoTenido #161920`, `fondoTenidoIntenso #1D212A`, `fondoProposito #161920`,
`botonSecundarioBorde #3A404D`, `marcoFotoFin #232B45`, `destacadoInicio #1A1D24`, `destacadoFin #171A22`, `franjaBorde #272C36`,
`campoFondo #171A21`, `campoBorde #6B7487` y `tinteDeSombra #05060A`. **Por qué:** la maqueta aprobada dibuja solo `axsDia` (D63), así
que la sección 5 solo fijaba seis valores y la paleta necesita todos los tokens del catálogo. Los derivados salen de la escala de grises
fríos del propio `axsDia` espejada hacia lo oscuro, y pasan la matriz de contraste AA y la regla de la paleta oscura (luminancia menor
que 0,05, D86) que ya recorren todo molde. **Si está mal:** la tarea 14 los ajusta con capturas de las dos paletas; cambiar un valor es
una línea de ese archivo y `paletas.test.ts` solo fija los seis de la sección 5, así que el ajuste no rompe tests. [Propuesta]

## D67: `sitios.test.ts` cambió: el panel de Axs ya ofrece el molde `axs` (2026-12-29)

**Qué:** el test de `apps/cms/tests/integracion/sitios.test.ts` que fija la lista de valores y de opciones del campo `molde` de
`sitios` pasó a incluir `axs` (valores: `sabrina`, `marcaPersonal`, `perfumes`, `casaBenitez`, `decants`, `axs`; ofrecidas: las mismas
sin `casaBenitez`). **Por qué:** el campo `molde` lo edita solo Axs (`clientas.crear` y `clientas.editar`: «Lo fija Axs», no una
clienta) y sus opciones son todos los moldes vigentes, así que desde la tarea 2 Axs puede elegir `axs` para cualquier sitio. El alta
no se ve afectada: ofrece los rubros de `CLAVES_DE_MOLDE_GENERICO`, que no incluye `axs` (`collections/Altas.ts`). La tarea 2 no lo
listaba en sus archivos porque el plan no lo preveía. **Costo si está mal:** un sitio de otra clienta con el molde `axs` mostraría
secciones de la vidriera de Axs; hoy ese molde lista cinco tipos de catálogo y las cinco exclusivas con bloque, y la clienta no lo
puede elegir. Ocultarlo del panel hasta la tarea 6 es un `filterOptions` más. [Propuesta]

## D68: Las cinco exclusivas de la tarea 3, sus fotos y el ejemplo (2026-12-29)

**Qué:** (a) Toda foto obligatoria de las cinco llega al contrato como `MedioOSiluetaSchema` (un medio, o `null` en la vista previa si falta
o es de otro cliente, que el sitio dibuja como silueta) y todo video como `{ url }` con la dirección vacía si falta o es ajeno: es lo
que ya hacen las fotos de catálogo y los reels. Lo publicado trae siempre un medio. (b) La captura de la sección de lujo y la imagen
para compartir de cada `seo` son opcionales: sin foto del cliente, `captura` es `null` y `seo.imagen` es `null`. (c) Un ejemplo nace
**inventado**: `inventado` es una casilla que parte tildada, así que lo que no se toca exige su aclaración y un negocio real se marca
a propósito. (d) El enlace de un ejemplo y la demo del lujo son opcionales y llegan como `{ texto, url }` o `null` (nulo si falta el
texto o la dirección; la dirección va por la regla 8). (e) Las listas con mínimo (`axsPanel.capturas` de 2 a 4, `axsAMedida.puntos` de
3 a 5, `axsAMedida.ejemplos` de 1 a 2) las pide Payload (`required`, `minRows` y `maxRows`) solo si la sección se ve, y están en
`LISTAS_SIN_MINIMO` con su razón: `LISTAS_CON_MINIMO` guarda un mínimo por sección y «A medida» tiene dos listas. **Por qué:** las
secciones nacen ocultas y a medio cargar (B5, D64), y una sección oculta no se publica: quien la oculta no puede quedar sin publicar
el resto. Sin el mínimo en el contrato, un borrador con una sola captura no rompe la vista previa. **Si está mal:** (a) y (b) cambian
tipos que ya consumen las tareas 7 a 13, que todavía no empezaron; (c) invertir el valor de partida es una línea y una migración de
datos de ninguna fila, porque la tabla nace en esta tarea; (e) mover las listas a una regla de publicación propia es una regla más en
la tarea 5. [Propuesta]

## D69: Una sola migración para las tablas y los destinos de la tarea 3 (2026-12-29)

**Qué:** `20261229_214028_bloques_de_axs_1` crea las tablas de las cinco secciones y suma sus cinco claves al destino de una acción
(`enum_accion_destino`) en la misma migración, a diferencia de `20261226_185037` y `20261226_185038` de decants, que los separaron.
Su `down()` corre las negativas de la tanda y después las propias: se niega, sin tocar nada, si alguna de las cinco secciones está
guardada (tabla principal o versiones) o si una acción lleva a una de ellas. En la tanda va con dos negativas, primeras de `NEGATIVAS`
(las secciones y los valores). **Por qué:** D39 separa el valor nuevo de lo que lo usa porque Postgres no deja usar un valor agregado
en la misma transacción, y acá ninguna tabla nueva tiene una columna `enum_accion_destino` (los bloques de Axs no tienen acciones:
sus botones guardan solo el texto, D6, y el destino del enlace secundario de la portada es un tipo propio de dos valores). El brief
de la tarea pedía una sola migración y el CLI generó una. **Si está mal:** separarla es mover los cinco `ALTER TYPE` y su `down()` a
una migración anterior, como hizo decants; no cambia el esquema. [Propuesta]

## D70: Una lista de transición para `TIPOS_DE_SECCION` hasta la tarea 4 (2026-12-29)

**Qué:** `TIPOS_DE_AXS_CON_BLOQUE` (portada, panel, a medida, lujo y cierre, en el orden de `TIPOS_DE_AXS`) y sus variantes, familias y
etiquetas (`catalogo/axs/claves.ts`) son lo que `TIPOS_DE_SECCION`, `VARIANTES`, `FAMILIAS` y `ETIQUETAS_DE_TIPO` suman hasta que la
tarea 4 sume `axsRubros`, `axsPlanes` y `axsLegales` y los reemplace por `TIPOS_DE_AXS` entero. `MOLDE_AXS` lista esas cinco, con la
portada obligatoria y al principio (`minimoDeVisibles` sigue en 3 hasta la tarea 4). **Por qué:** m7 del preflight: `BLOQUE_POR_TIPO`
exige un bloque por cada tipo del catálogo, así que una exclusiva entra con su bloque. **Si está mal:** nada: es una constante que la
tarea 4 borra. [Propuesta]

## D71: Una sola migración para las tablas y los tres destinos de la tarea 4, con cada valor en su lugar (2026-12-29)

**Qué:** `20261229_223201_bloques_de_axs_2` crea las tablas de rubros, planes y legales (con sus versiones y sus listas) y suma
`axsRubros`, `axsPlanes` y `axsLegales` a `enum_accion_destino` en la misma migración, como D69 hizo con las cinco de la tarea 3.
Cada valor entra con `ALTER TYPE ... ADD VALUE ... AFTER` el que le precede en `TIPOS_DE_AXS` (`axsRubros` después de `axsPortada`,
`axsPlanes` después de `axsPanel`, `axsLegales` después de `axsCierre`): el tipo queda en el orden de DP2 y de `TIPOS_DE_SECCION`
(`axsPortada`, `axsRubros`, `axsPanel`, `axsPlanes`, `axsAMedida`, `axsLujo`, `axsCierre`, `axsLegales`, `pasarelaDeProductos`,
`productoEstrella`) y `payload migrate:create --skip-empty` no genera una reconstrucción. El CLI los había puesto `BEFORE` el
siguiente, que da el mismo orden; se pasaron a `AFTER` como pidió el aviso de la revisión de la tarea 3. Ninguna tabla nueva tiene
una columna de ese tipo, así que ningún valor se usa en la misma transacción que lo agrega. Las migraciones que bajan un tramo que
rearma `enum_accion_destino` suman la nueva a lo que bajan antes y suben después (los 30 tests de migraciones que cuentan desde el
final corrieron uno más). **Por qué:** D69 y el orden de DP2; separar los valores sería mover tres `ALTER TYPE` a otra migración, sin
cambiar el esquema. **Si está mal:** esa separación. [Propuesta]

## D72: Las muestras y los ejemplos de un rubro llevan `dbName` (2026-12-29)

**Qué:** las listas `rubros.muestras` y `rubros.ejemplos` tienen `dbName` (`sitios_axs_rubros_muestras` y `sitios_axs_rubros_ejemplos`, con
`_v` al final en las versiones). `listaDeAxs` y `campoEjemplos` reciben un `dbName` opcional. **Por qué:** con el nombre de toda la ruta
(`_sitios_v_blocks_axs_rubros_rubros_muestras_imagen_celular_id_medios_id_fk`) cuatro claves foráneas de las fotos pasaban de los 63
caracteres de Postgres, que los corta en silencio; la migración no puede tener identificadores de 64 caracteres o más. **Si está mal:**
cambiar el nombre de una tabla es una migración nueva, y todavía no hay datos. [Propuesta]

## D73: Qué rechaza cada capa en las muestras de un rubro (2026-12-29)

**Qué:** (a) El `select` de la paleta de una muestra ofrece las paletas de los moldes genéricos (`lapacho`, `banado`, `laguna`, `noche`,
`azahar`, `iris` y `oud`): una paleta que ningún rubro ofrece se rechaza ya en un borrador, con la regla 7 de cada guardado. (b) Que la
paleta sea del molde de **ese** rubro y que no se repita lo comprueba el `validate` de la lista `muestras` al publicar, con su mensaje
(«La paleta «Azahar» no es de este rubro. Las de este rubro son Lapacho, Bañado, Laguna y Noche.» y «Cada paleta va una sola vez en las
muestras de un rubro.»), junto con la cantidad de 1 a 4 que pide Payload. (c) El contrato (`MuestraDeUnRubroSchema`) acepta cualquier
paleta del catálogo: no cruza la paleta con el molde, así un molde que cambie sus paletas no deja inválido lo ya publicado. **Por qué:**
D63 dice «una de las paletas del molde del rubro, sin repetir»; un `select` no puede filtrar por el rubro de la fila de arriba, y la
regla de cada guardado es de la tarea 5. **Si está mal:** si Fabricio quiere que un borrador también lo rechace, es sumar una regla a
`reglas/axs.ts` en la tarea 5 (la tabla de la sección 13 no la trae). [Propuesta]

Corregida por D79 (la regla (b) también corre en cada guardado).

## D74: Lo que el contrato dice de los rubros, los planes y los legales (2026-12-29)

**Qué:** (a) `lugares` de cada rubro es un entero desde 0 que pone el armado; el bloque no lo guarda. (b) Los planes son como mucho dos,
cada uno con la clave de `CLAVES_DE_PLAN`, de 3 a 6 cosas que incluye (el mínimo lo pide Payload, no el esquema) y sus textos; los nueve
`textos` son obligatorios. (c) Cada documento legal lleva `actualizadoEl` como `AAAA-MM-DD` (`z.iso.date()`, por `diaDeCalendario`: el
día UTC del valor guardado, como la bandera); sin día, el mapeador lo deja vacío y el contrato lo rechaza (lo publicado es `invalido`; la
vista previa, una sección incompleta). El título de un apartado es opcional y llega `null` si está vacío. (d) Los textos de un apartado
son un `textarea` de hasta 3000 caracteres, con el tope de Payload y el de la regla de cada guardado (también en un borrador). (e) Sin
`lugaresPorMolde` en el contexto, el mapeador de rubros lanza: es un error de quien arma. **Por qué:** sección 8.2, 8.4, 8.8 y 11 del
diseño; (c) y (e) siguen la regla de `comunes.ts` («lo que falta queda ausente y lo rechaza el contrato»). **Si está mal:** son
constantes del esquema y del bloque; una fecha como texto libre no se puede ordenar ni dar en el encabezado del documento. [Propuesta]

## D75: `lugaresParaLasSecciones` lee un valor por molde y se llama una vez por entrada (2026-12-29)

**Qué:** `lugaresParaLasSecciones(payload, bloques, req?)` (`apps/cms/src/secciones/lugaresDelArmado.ts`) devuelve indefinido si ninguna de
las secciones que se van a mostrar es `axsRubros`; si no, pide el parámetro de cada molde genérico con `lugaresDeMolde` (dos lecturas del
global), una tras otra por compartir la transacción. Lo llama `leerContenidoPublicado` y, para las tres entradas de la vista previa (la
pestaña, la vista al costado y la vista previa del alta), `armarVistaPrevia`, que es por donde pasan las tres: un solo lugar en lugar de
tres. Solo trae el parámetro del molde, sin los `lugaresAdicionales` de ningún cliente. **Por qué:** la tarea nombra `lugaresDeMolde`
como lo que consume; una lectura única del global habría pedido otra función en `Parametros.ts`, fuera de los archivos de la tarea.
**Si está mal:** una función `lugaresDeTodosLosMoldes` leería el global una sola vez, y es cambiar este archivo. [Propuesta]

## D76: Los íconos de las tres secciones nuevas (2026-12-29)

**Qué:** `axsRubros` lleva `swatches`, `axsPlanes` `receipt` y `axsLegales` `scales` (existen en Phosphor 2.1.2 y ninguno repite el de otra
sección del molde `axs`). **Por qué:** `ICONOS_DE_TIPO` no compila sin ellos y un test exige que no se repitan. **Si está mal:** una
palabra en `panel/editorDelSitio.ts`. [Propuesta]

## D77: El molde `axs` queda como la sección 7 y el sitio de los tests lo cumple (2026-12-29)

**Qué:** `MOLDE_AXS` lista los trece tipos de la tabla de la sección 7, con las cuatro obligatorias (`axsPortada`, `axsRubros`,
`axsPlanes` y `axsLegales`) y un mínimo de 6; las constantes de transición de D70 se borraron y `TIPOS_DE_SECCION`, `VARIANTES`,
`FAMILIAS` y `ETIQUETAS_DE_TIPO` suman `TIPOS_DE_AXS` entero. Desde ahora un sitio del molde `axs` no se publica sin esas cuatro, y los
tests de la tarea 3 usan un sitio que las trae (`tests/soporte/seccionesDeAxs.ts`, que también arman las secciones completas para los
tests del armado). **Por qué:** sección 7 del diseño y D70. **Si está mal:** el panel de Axs ya ofrecía el molde `axs` desde la tarea 2
(D67); un sitio de otra clienta con ese molde no se publicaría sin las cuatro. [Propuesta]


## D78: Los tests de «no lee el global» espían `lugaresDeMolde`, no `payload.findGlobal` (2026-12-29)

**Qué:** el test de «un sitio sin axsRubros no lee el global de parámetros» (`lugares-en-el-armado.test.ts`) espía `lugaresDeMolde`, la
función que lee el parámetro de lugares, y mira de qué molde se pidió, en lugar de espiar `payload.findGlobal` con el slug `parametros`
como pedía el brief. Un sitio de un molde genérico puede pedir los lugares de **su** molde (el aviso de lugares de la vista previa), y
nunca los de otro; uno a medida, ninguno. Además, `lugaresParaLasSecciones` sin `axsRubros` se prueba con el espía literal sobre
`payload.findGlobal` (cero llamadas). Se prueban cuatro moldes publicados (Sabrina, marca personal, perfumes y decants, este con una
sección más para llegar a las cuatro visibles que pide) en lo publicado, la pestaña, la vista al costado y la vista previa del alta, y el
JSON entero de lo publicado de cada uno contra armarlo sin ningún dato de lugares. **Por qué:** lo publicado ya lee el global de
parámetros por `servicioDisponible` (`diasDeCobros`, `cobros/servicios/servicioDisponible.ts`) en todo sitio con suscripción, así que
un espía literal falla también en la base y no distingue los lugares. **Si está mal:** el espía literal solo sirve en los flujos que no
pasan por `servicioDisponible`. [Propuesta]

## D79: La paleta de una muestra se comprueba también en cada guardado (2026-12-29)

**Qué:** la regla «cada paleta es del molde de su rubro y no se repite» (D73, b) corre ahora en cada guardado, también en un borrador, desde
`reglas/axs.ts` (`reglaDeLasPaletasDeLasMuestras`), con el mismo mensaje y el nombre de regla `paletaDeLasMuestras`. El `validate` de la lista
`muestras` sigue (es lo que Payload corre al publicar, antes de los hooks) y las dos capas comparten una sola función,
`incumplimientoDeLasMuestras(rubro, paletas)`, que ahora vive en `bloques/axs/rubros.ts` y devuelve el mensaje o `null`. La ruta del rechazo
en un borrador es la lista de las muestras de ese rubro (`secciones.<i>.rubros.<j>.muestras`), la misma que usa Payload al publicar. A
diferencia del `validate`, que se salta una sección oculta, la de cada guardado juzga también las ocultas, como la de lo que va una sola vez:
una paleta de otro rubro es un dato mal puesto y no uno a medio cargar. Se suma una fila a la sección 13 del diseño. **Por qué:** D73 dejó
esta decisión a la tarea 5 y la sección 13 pone las otras reglas de «una sola vez» (rubro, plan, documento) en cada guardado; sin esta, un
borrador guardaba lo que luego no se podía publicar. **Si está mal:** quitar `reglaDeLasPaletasDeLasMuestras` de `reglasDeAxsAlGuardar`
devuelve el comportamiento de D73; el cambio de rubro con las muestras de antes sin tocar queda rechazado en un borrador hasta que se cambien
las dos cosas. [Propuesta]

## D80: `reglas/axs.ts` recibe la regla de las familias en lugar de importarla (2026-12-29)

**Qué:** `reglasDeAxsAlPublicar(visibles, reglaDeLaMismaFamilia)` recibe la regla 5 de siempre como segundo argumento, y `publicacion.ts` se la
pasa; por eso `reglaDeLaMismaFamilia` **no** se exporta (D53 pedía exportarla) y el cuerpo de la función no cambia. Se sumó el `export` de la
interfaz `Seccion`, que usa el tipo. **Por qué:** `cadaGuardado.ts` importa `reglas/axs.ts` (la regla de cada guardado), y `bloques/index.ts` carga
`cadaGuardado.ts` por `decants/combos.ts`; si `axs.ts` importa `publicacion.ts` (que carga `bloques/index.ts` y `referencias.ts`), `referencias.ts`
lee `SLUGS_DE_BLOQUE` antes de que exista y la carga falla con «SLUGS_DE_BLOQUE is not iterable». Pasar la función evita el ciclo sin copiar la
regla. **Si está mal:** mover `Seccion` y `reglaDeLaMismaFamilia` a una hoja que no cargue `bloques/index.ts` y exportarla desde ahí permite la
firma de un solo argumento. [Propuesta]

## D81: Lo que miran las reglas de Axs, y lo que no (2026-12-29)

**Qué:** (a) **Marcas:** solo se juzgan los seis campos de `MARCAS_DE_AXS` (el resto de los textos no se mira: una llave en un título es texto),
en toda sección de Axs, también las ocultas. Una marca es lo que va entre llaves sin otras llaves adentro (`{monto}`, `{}`); hay un mensaje por cada
marca distinta, y la lista de las que sí se pueden usar va con «y» (`Se puede usar {monto} y {cuotas}.`). (b) **Los dos documentos:** el mensaje
nombra los que **faltan**, con sus títulos de partida, que quedan en `TITULOS_DE_LOS_DOCUMENTOS` de `catalogo/axs/claves.ts` (m10 del preflight; la
tarea 6 los usa para la plantilla): «Política de privacidad» y «Botón de arrepentimiento». (c) **Los dos planes:** falta el genérico o el a medida
(no importa el orden). (d) **Ejemplo inventado:** uno que no dice si es inventado cuenta como inventado, como en `aEjemplos`, y una aclaración
de puros espacios es una aclaración vacía; vale en «A medida» y en cada rubro, solo en secciones visibles. (e) **Las familias del inicio:** una tercia
que ya está seguida en el documento la nombra la regla de siempre (con su mensaje «No pueden ir...») y el inicio no la repite; solo rige donde hay
secciones de Axs. (f) **Los nombres de regla nuevos** (`marca`, `unaSolaVez`, `paletaDeLasMuestras`; `faltanPlanes`, `faltanDocumentos`,
`ejemploSinAclaracion`) van todos al paso «Secciones» de «Primeros pasos»; las familias del inicio usan `mismaFamilia`. (g) **La foto:** `TIPOS_DE_AXS`
entra en `CON_LA_REGLA_DE_LA_FOTO`, así que «Falta la foto en «Portada»» (y las de «El panel», «A medida», «Lujo» y «Rubros», por cada muestra) sale
en la vista al costado y en «Primeros pasos». **Por qué:** sección 13 del diseño, m9 y m10 del preflight. **Si está mal:** son constantes y filtros
de `reglas/axs.ts`. [Propuesta]

## D82: La vista al costado avisa también lo de cada guardado de Axs (2026-12-29)

**Qué:** `avisosDeVistaPrevia` suma los mensajes de `reglasDeAxsAlGuardar` a los de publicación. **Por qué:** la vista al costado muestra lo que la persona
está escribiendo, todavía sin guardar, y la tarea pide que avise una marca que no existe sin esperar al rechazo del guardado; un sitio ya guardado
nunca trae una (el guardado la rechaza), así que solo se ve en la vista en vivo. Para un molde que no es el de Axs no cambia nada. Los hooks de `sitios` corren antes que la validación de campos de Payload (comprobado con un `PATCH` real): al publicar, las reglas de Axs responden primero, con sus mensajes («Faltan planes», «Faltan documentos legales», «Falta la foto en «Portada».»), y por eso los tests de planes y legales de la tarea 4 con tres filas iguales ahora reciben las filas repetidas (D79) y no el tope de Payload. Quitar una foto con un `PATCH` pide mandar `null`: omitir el campo conserva el valor guardado de la fila (Payload junta las filas por `id`). **Si está mal:** quitar el spread en `avisos.ts`. [Propuesta]


## D83: Qué textos de la maqueta cambian en la plantilla, y cuáles se escribieron sin maqueta (2026-12-29)

**Qué:** `PLANTILLA_AXS` (`packages/cms-client/src/catalogo/axs/plantilla.ts`) usa los textos de la maqueta aprobada (D63) en todo campo que
la maqueta llena, con cuatro cambios a propósito, todos porque la maqueta escribe un dato que el CMS entrega y que quedaría viejo el día
que cambie: (a) la lista del plan genérico no repite «5 secciones en marca personal, 6 en perfumerías» (esas cantidades son el parámetro de
lugares y salen de `{lugares}` en cada rubro); (b) la pregunta «¿Cuántas secciones tengo?» responde «Las que trae el molde de tu rubro, que
ves en la página de cada rubro» y no «5 en marca personal y 6 en perfumerías»; (c) «¿Y si me arrepiento?» dice «Tenés un plazo desde tu
primer pago, que está en la página del botón de arrepentimiento» y no «10 días corridos» (es el parámetro `diasDeArrepentimiento`, que la ley
fija como mínimo en 10 y Axs puede subir); (d) «¿Puedo usar mi propio dominio?» nombra el extra «de configuración del dominio» y no «$ 15.000»
(un precio escrito en un texto sin marca contradice la restricción «ningún precio escrito»). Un test (`plantilla-de-axs.test.ts`) prohíbe
el `$` y un plazo en días corridos en toda la plantilla. El único plazo escrito es el de entrega del a medida («15 días», sección 8.5), que
es del producto y no de un parámetro. Donde la maqueta no tiene campo, los textos son nuevos, en la voz de la maqueta: el contacto
(«Hablemos»), los textos de precio que cambian con un dato (`sinPagoInicial`, `pagoInicialDeContado`, `cambioDePrecios`, `sinPrecios`,
`ahorroAnual`), el `seo` de cada página, los textos de los ajustes y los dos documentos legales. El título de la sección de procesos de la
maqueta («De las preguntas al sitio publicado», 35 caracteres) pasa a `titulo` y el copete es «Cómo se arma» (el tope del copete es 30). La
frase del propósito junta en un solo texto las tres oraciones de la maqueta, la grande y las dos del segundo párrafo (el campo es uno, hasta
260 caracteres, y entra en 230; D63 ya decía que no se construyen los dos párrafos). «Cómo es el encargo» de la maqueta es el cuarto punto de `axsAMedida.puntos` (el campo del encargo no
existe), y `textoDelEnlace` dice «Ver cómo es el encargo». El nombre de un ejemplo es lo que cabe en 60 caracteres de la leyenda de la
maqueta («Decants, perfumes árabes en decants de 5 y 10 ml», «Sabrina Báez, creadora de contenido»): la segunda frase de cada leyenda («Catálogo
con filtros...», «Su diseño, sus tipografías.») no tiene campo y no entra. **Por qué:** la regla de D63 («los textos de la maqueta son los de
partida donde hay un campo») y la de «parámetros» del CLAUDE.md. **Si está mal:** cada texto se cambia desde el panel; devolver «10 días
corridos» o un monto a un texto es una línea de la plantilla, pero queda viejo cuando el parámetro cambie. [Decidido por Axs el 2026-12-29, a
confirmar por Fabricio]

## D84: El sitio nace en borrador, con dos textos de ejemplo, y los testimonios sin ninguno (2026-12-29)

**Qué:** `cargarSitioDeAxs` guarda el sitio en borrador y no lo publica. Lo que le impide publicarse es lo que la regla de siempre pide
reemplazar: los apartados de los dos documentos legales (`reemplazar` en cada `texto`, los títulos de partida no) y el WhatsApp de Axs
(`5493704000000`, el que no es de nadie, como en las otras plantillas; hasta que Fabricio pase el real). `testimonios` nace oculta y con la
lista vacía: una opinión inventada de un servicio propio se leería como real, y la regla de las listas con mínimo la frena si alguien la muestra
sin cargarla. `actualizadoEl` de los dos documentos nace con el día del diseño (`2026-12-29`) y quien revise los textos lo cambia. **Por qué:**
sección 15 del diseño («ningún texto legal de este diseño se publica como definitivo»); el test `publicarlo se rechaza por los textos legales
de ejemplo` ve fallar la publicación por cada apartado y por el WhatsApp, y ningún otro rechazo (ni foto, ni el pago del diseño). **Si está
mal:** que el sitio nazca publicado exige texto legal revisado antes de la carga, que es del proyecto 8. Marcar solo los legales y no el
WhatsApp deja publicar un número que no existe. [Propuesta]

## D85: `PLANTILLAS.axs` y lo que una plantilla de Axs no trae (2026-12-29)

**Qué:** (a) `PLANTILLAS.axs` existe: un sitio del molde `axs` que Axs crea desde el panel sin secciones nace de la plantilla, como los
otros (`llenarConLaPlantilla`); la regla del texto de ejemplo ya la usa para ese molde. (b) El tipo de lo que una plantilla escribe
(`DeLaPlantilla`) deja fuera dos campos de Axs: los `lugares` de cada rubro (los pone el armado con el parámetro, sección 11) y el `video`
del lujo (se sube desde el panel y la sección nace oculta, sin él: un video sin dirección habría que tratarlo como «sin archivo» en
`enFormaDePayload`, que no cambia). (c) `plantilla.test.ts` (línea 89, D64) suma `axs` a la lista de plantillas y, antes de pasar cada
sección por el contrato, le pone esos dos campos con el mismo gesto con que le pone el mínimo de los filtros al catálogo. **Por qué:** una
plantilla pura no puede escribir un dato del armado ni un archivo, y el contrato los exige. **Si está mal:** llenar `lugares: 0` y
`video: { url: "" }` en la plantilla obliga a que `enFormaDePayload` y Payload los ignoren. [Propuesta]

## D86: La carpeta de capturas, el respaldo y los nombres de las fotos de la carga (2026-12-29)

**Qué:** (a) `CAPTURAS_DEL_SITIO_DE_AXS` vive en `apps/cms/src/seed/capturasDelSitioDeAxs.ts`, sin importaciones, y `sitioDeAxs.ts` la
reexporta: así `sites/axs` (tarea 8) la lee sin cargar Payload. Cada entrada trae `nombre`, `campo`, `produce` y `textoAlternativo` (el de la maqueta).
Son 23: la portada (2), las muestras de los rubros (14: cuatro paletas de marca personal y tres de perfumerías, a 1440 y a 390), decants
(2), Sabrina (1) y el panel (3). (b) La carpeta la dice la variable de entorno `CARPETA_DE_CAPTURAS_DE_AXS` (no `CAPTURAS_DEL_SITIO_DE_AXS`,
que es la constante: dos cosas con el mismo nombre), absoluta o relativa a donde se escribió el comando; si no hay variable, la de por omisión
(`sites/axs/pruebas/capturas/salida/`) si existe; una carpeta pedida que no existe frena antes de conectarse. (c) Una foto de la tabla que no
está en la carpeta usa `public/muestrario/foto-N.png` de la aplicación genérica (la N sigue la posición en la tabla) y se sube con el nombre
`sitio-de-axs-<nombre>-respaldo.png`; la real, con `sitio-de-axs-<nombre>.<extensión>`. Así el respaldo y la real no comparten nombre y la carga
siguiente, con la carpeta ya llena, sube la real en lugar de encontrar el respaldo (`asegurarFotoConNombre` busca por nombre y devuelve lo que
halla). (d) El póster del lujo no está en la tabla y es siempre de respaldo (`sitio-de-axs-lujo-poster-respaldo.png`): se reemplaza desde el panel
junto con el video. (e) Un archivo con un nombre que la tabla no tiene no se sube. (f) La imagen del ejemplo de un rubro es el mismo medio que
la primera muestra a 1440. **Por qué:** B7 y D64; los tests de la tarea 8 comparan sus nombres con esta lista. **Si está mal:** una foto real
que ya existe con ese nombre no se reemplaza al volver a cargar (`asegurarFotoConNombre` no actualiza el archivo, como en decants y las muestras):
la tarea 8 o 14, al regenerar capturas, la reemplazan desde el panel o borran la foto antes de cargar. [Propuesta]


## D87: El cierre de la página del a medida no tiene campo, y qué hace la carga al repetirse (2026-12-29)

**Qué:** (a) La maqueta cierra la página del a medida con «Contanos qué vendés.» y «Te respondemos con una propuesta y el precio del diseño para tu
caso.» (D63, duda 3, con los botones «Pedí tu sitio a medida» y «Escribinos primero»). Ni `axsAMedida` ni `axsCierre` (uno solo, el del inicio) tienen
un campo para ese cierre, así que la plantilla no lo carga y ese texto no existe en el CMS. Lo resuelve la tarea 11, que dibuja la página: o suma un campo
de cierre a `axsAMedida` (con su migración y su bloque) o anota que la página termina con el botón de `axsAMedida`; en ningún caso se escribe el texto en
el componente (restricción «ningún texto escrito»). (b) Correr la carga de nuevo vuelve el borrador del sitio a la plantilla (lo editado en el panel se
pierde) y no toca lo publicado ni las versiones anteriores: lo fija un test de `carga-del-sitio-de-axs.test.ts`. (c) El plazo de arrepentimiento no está
en ningún texto cargado: el documento `arrepentimiento` dice «el plazo que fija la ley» y la pregunta frecuente manda a la página del botón; la tarea 12b
tiene que mostrar ahí el parámetro `diasDeArrepentimiento`. **Por qué:** revisión de la tarea 6. **Si está mal:** un campo más en `axsAMedida` es una migración
y un bloque. [Propuesta]

## D88: Lo que decidió la tarea 7 al construir los layouts y la base de las páginas (2026-12-29)

**Qué:**

(a) **Dónde vive cada función** (la tarea no lo decía, m18 del preflight): `leerVidriera`, `leerOpcionesDelAlta`, `OpcionesDeLaVidriera` y
`tieneArchivo` en `lib/contenido.ts` (lo que se lee del CMS); `leerPrecios` en `lib/precios.ts`; `RUTAS`, `PEDIDOS_DE_LA_VIDRIERA`,
`seccionesDelInicio`, `seccionDe`, `menuDe`, `enlacesDelPie` y `textoDelBotonDelGenerico` en `lib/paginas.ts`; `completarMarcas` y
`fechaLarga` en `lib/marcas.ts` (los dos llenan un texto con un dato; `fechaLarga` también la usan los legales); `rutaDelRubro` y
`rutaDelDocumento` arman la dirección entera desde `RUTA_DE_RUBRO` y `RUTA_DE_DOCUMENTO`. `tieneArchivo` trata como foto que falta la de
dirección vacía, que es como llega en lo publicado la foto de otro cliente.

(b) **`next/image` y el CMS local.** Next 16 no optimiza una foto de una dirección local o privada sin `images.dangerouslyAllowLocalIP`
(«Local IP Restriction», guía de la versión 16; `fetchExternalImage` en `next/dist/server/image-optimizer.js` responde 400), también en
desarrollo. `remotePatterns` abre solo la carpeta de fotos de Payload (`/api/medios/file/**`) del CMS de `NEXT_PUBLIC_URL_DEL_CMS` (la de
`serverURL`, con que llegan las fotos) y, en desarrollo, la del CMS local `http://localhost:3101`. `images.unoptimized` y su comentario se
quitaron (D42, D56). Cuándo se enciende el permiso lo corrigió D89.

(c) **El 404 del grupo.** Un layout raíz de grupo sin `not-found.tsx` recibe la página de fábrica de Next, en inglés
(`next-app-loader` la inserta para el primer nivel de un grupo); `app/global-not-found.tsx` del 6 atiende solo las direcciones que no son de
ninguna ruta. Por eso existe `app/(vidriera)/not-found.tsx`: la frase de siempre (`TEXTOS_DEL_SITIO.noEncontrado`) en un `h1`, dentro del
layout de la vidriera. Lo usan las páginas de las tareas 10 a 12 cuando llaman `notFound()`.

(d) **El sitio sin servicio conserva el marco.** Con `noDisponible`, el layout dibuja la página neutra del paquete con la paleta neutra y
`noindex`, dentro de `CabeceraDeAxs` y `PieDeAxs` sin sus huecos: nada del contenido ni del menú, y el botón de arrepentimiento sigue en la
primera pantalla y en el pie (sección 1, «aunque el CMS no entregue el contenido», y sección 15). La página neutra de los otros sitios no
lleva ninguna marca porque esconde a una clienta pausada; acá el sitio es el de Axs y el marco es el mismo del alta.

(e) **La cabecera:** el orden es el de `CabeceraDeAxs` del 6, que no se toca: la marca, el hueco (el menú y el botón al alta) y el botón de
arrepentimiento al final. La maqueta pone el arrepentimiento antes del botón lleno; moverlo exigía cambiar la cabecera del alta. En el
celular, como en la maqueta, el botón lleno no va y el menú pasa a su propia fila. El menú es de cliente solo para marcar la página actual
con `aria-current="page"` y el subrayado del acento.

(f) **`BotonAlAlta`:** sin ícono (los botones de la maqueta no llevan) y sin `prefetch`, porque el alta es otro layout raíz y entrar es una
carga completa igual; en la cabecera, más bajo (44 px). El pie suma el menú, el contacto y la privacidad.

(g) **Los metadatos:** la imagen para compartir es la de la página o, si no vale, la de `ajustes.seo` (el título, corregido por D89).
El layout usa `metadatosDelLayout`, los del inicio sin canónica ni `og:url`, para que el 404 del grupo no herede la del inicio.

(h) **Los detectores:** el de montos mira los archivos del 7 (`tests/soporte/vidriera.ts`, `LIB_DE_LA_VIDRIERA`: cada tarea que suma un
`lib/` lo agrega ahí) y, en `lib/textos.ts`, solo el signo de pesos y los precios de la lista (el teléfono de ejemplo del alta tiene siete
cifras). `sinTextosEscritos` y `sinColoresEscritos` no se copiaron de decants: `tests/textos.test.ts` del 6 ya recorre `components/` y
`app/` con el mismo detector (m15 del preflight).

(i) **`sin-animacion`:** la regla de decants que apaga las transiciones bajo `[data-movimiento="sin-animacion"]` va en
`app/(vidriera)/vidriera.css`, que importa el layout, porque `app/globals.css` es del 6 y no está entre lo que este plan modifica.

**Por qué:** la tarea dejaba esas piezas sin lugar o sin decir, y cada una es la forma más corta de cumplir la spec sin tocar lo del 6.
**Si está mal:** (b) apagar el permiso en la copia de medición deja sus fotos sin optimizar (400); (d) quitar la cabecera y el pie de la
página neutra es borrar dos líneas del layout; (e) poner el arrepentimiento antes del botón es un cambio en `CabeceraDeAxs` y en el alta.
[Propuesta]

## D89: La ronda 1 de la revisión de la tarea 7: el permiso de las fotos locales, el título y el error de todo el sitio (2026-12-29)

**Qué:**

(a) **`dangerouslyAllowLocalIP` solo en desarrollo.** Se enciende únicamente con `NODE_ENV === "development"`; cualquier otro valor
(`production`, `test`, uno desconocido o vacío) lo deja apagado y deja afuera el CMS local `localhost:3101`. Para una copia de medición
construida contra un CMS local (tareas 15 y 17, `next start`) hay una señal propia, `OPTIMIZAR_FOTOS_DEL_CMS_LOCAL=1`, apagada por
omisión y que el despliegue no pone; otro valor que `1` no la enciende. Además, `images.maximumRedirects` es 0: Next 16.4.6 sigue las
redirecciones sin volver a mirar `remotePatterns` (`image-optimizer.js:259` y `:646-704`) y, con el permiso encendido, sin mirar si cada
salto es una dirección privada; las fotos de Payload se sirven sin redirigir. Reemplaza lo que decía D88 (b) («también en producción con un
CMS local»). Tests: producción con CMS local y sin la señal da apagado; con la señal en `1`, encendido; un `NODE_ENV` desconocido da apagado
y sin el CMS local; las redirecciones en 0.

(b) **El título de cada página, tal como lo escribe el CMS.** `metadatosDe` pone `title: { absolute: pagina.titulo }` y el layout no deja
plantilla: los `seo.titulo` de partida ya terminan en «· Axs» y la plantilla `%s · Axs` del layout se aplicaba al `default` de cada página
(«Planes y precios · Axs · Axs»). Corrige D88 (g) y la frase «`title.template` con el nombre del sitio» de la sección 16 del diseño: la marca
la pone quien escribe el `seo` en el panel. Test: el título resuelto con `resolveTitle` de Next (la plantilla del layout sobre el de la
página) lleva la marca una sola vez.

(c) **La imagen para compartir, solo del CMS.** Vale una dirección del origen de `NEXT_PUBLIC_URL_DEL_CMS` (y `https://`), no cualquier
`https://`; sin esa variable, ninguna imagen (D42).

(d) **La página sin servicio también empieza con «Saltar al contenido»,** que lleva a lo que envuelve la página neutra del paquete (su
`<main>` no tiene `id`).

(e) **`app/global-error.tsx`:** con el CMS en 500 y sin caché, el layout de la vidriera lanza y Next dibujaba su página de fábrica, en
inglés. El archivo dibuja `TEXTOS_DEL_SITIO.errorGlobal` (una frase y «Volver a intentar», del código porque el CMS puede ser lo que
falló), con la paleta clara del marco y sin contar qué falló, como el de decants. Atiende también un error del layout del marco.

**Por qué:** la revisión de la tarea 7 (Important 1 y 2, Minor 1 a 3). **Si está mal:** (a) una medición sin la señal ve sus fotos en
400; (b) volver a la plantilla pide quitar «· Axs» de los `seo.titulo` de la plantilla y del panel. [Propuesta]

## D90: Lo que decidió la tarea 8 al construir el inicio y el script de los ejemplos (2026-12-29)

**Qué:**

(a) **El build necesita el CMS** (sección 16, como decants). Con una página en `(vidriera)`, `next build` prerenderiza `/` y lee el contenido:
sin un CMS que responda, el build se corta («Error occurred prerendering page "/"», `fetch failed`). Se comprobó las dos cosas: con
`URL_DEL_CMS=http://127.0.0.1:9` falla, y con un CMS de mentira que sirve la plantilla (valores de prueba, ningún `.env`) compila y deja `/`
estática con revalidación de un minuto. El `Dockerfile` de la tarea 12 y el proyecto 8 lo tienen que decir.

(b) **El resumen de los planes** muestra, de cada plan, el nombre y la descripción de la lista y el mensual con `enPesos`, subrayado con el
acento, y lleva a `/planes` con `textoDelEnlace`. La línea del anual con su ahorro, la del pago del diseño y el «Desde» del a medida que dibuja
la maqueta quedan en `/planes`: se arman con `textosDePrecioDelPlan`, que es de la tarea 9 (su «Produces»), y la tarea 8 no la adelanta. La
línea «Tenés 10 días...» de la maqueta no tiene campo (D83 sacó el plazo de los textos). Sin precios, un solo `sinPrecios` y los dos botones.

(c) **El resumen del a medida** dibuja sus ejemplos (el grande y el chico, cada uno con su nombre y, si es inventado, su aclaración); la
maqueta ponía la portada de decants, que es `axsAMedida.imagen` y va en la página `/a-medida` (tarea 11).

(d) **El texto de los botones del genérico con el alta cerrada** sale de la portada (`textoDelBotonSinAlta`), pero los botones están en otras
secciones: `DatosDelRegistro` suma `textoDelBotonSinAlta`, `datosDelRegistroDe(contenido, precios, opciones)` lo arma con los textos de
precio, y `textoDelGenericoDe` (`lib/paginas.ts`) da a cada sección la función que decide su texto con `textoDelBotonDelGenerico`.
`rubrosQueSeOfrecen` acepta `Pick<ContenidoDeSitio, "secciones">` para que el resumen la llame con su sección.

(e) **El muestrario de paletas** (`MuestrarioDePaletas.tsx`, m21): cada botón de opción va dentro de su `<label>` (sin `id`), con `value` del
1 al 4, y `vidriera.css` tiene una regla `:has` por número. Solo se anima la opacidad (lo exige `tokensDelPaquete.test.ts`): las capturas no
elegidas quedan transparentes, no ocultas, porque ocultarlas cortaría el fundido; cada texto alternativo dice su paleta. Una muestra cuya
captura es de otro cliente no se ofrece.

(f) **Las entradas con `Reveal` se ven sin JavaScript:** el paquete las arma en el servidor con opacidad 0, así que sin JavaScript el
muestrario y los resúmenes no se verían. `vidriera.css` las muestra quietas con `@media (scripting: none)` (clase `revelar`). La portada no
usa `Reveal` (D36).

(g) **Los íconos:** `vidriera.css` importa la hoja fina de Phosphor (`@phosphor-icons/web/light`, ya en las dependencias): la usan el ícono
del propósito (del catálogo) y los de las exclusivas (la tilde de la lista y la flecha de los enlaces).

(h) **`EnlaceComoBoton`:** los estilos de `BotonDeAccion` en un enlace de Next, para el secundario de la portada, que va a otra página;
`BotonAlAlta` lo usa y su HTML no cambia.

(i) **La cabecera del 6 y el lint:** con la página `/`, la regla `no-html-link-for-pages` marca el `<a href="/">` de `CabeceraDeAxs`, que no
se toca: `eslint.config.mjs` la apaga solo para ese archivo (la cabecera está en los dos layouts raíz y pasar de uno al otro es una carga
completa igual, D34).

(j) **`ejemplos.mjs`:** escribe sus nombres desde su propia tabla (no importa `CAPTURAS_DEL_SITIO_DE_AXS`), así el test que los compara con la
constante es una comprobación cruzada. Rocío muestra su portada (`retratoAlCostado`), Acosta su catálogo (`catalogo`, `grilla`) y sus tiras
del abanico son su portada (`fotoCompleta`); los colores de los rótulos se leen de la página capturada (m22); el abanico y la tira del
celular se capturan al doble de densidad, con fondo transparente; `--fuente` da la letra de los rótulos. Se probó contra la aplicación
genérica: las 14 muestras y los dos PNG salen con su tamaño, y el muestrario dibuja el catálogo con sus productos. Las capturas para la carga
no se sacaron: el muestrario todavía dibuja los degradés de prueba (D59, a), y decants y Sabrina no se probaron (no había servidores propios).

**Por qué:** la tarea dejaba esas piezas sin decir, y cada una es la forma más corta de cumplir la spec sin tocar lo del 6 ni adelantar la
tarea 9. **Si está mal:** (b) la tarea 9 puede sumar el anual y el pago inicial al resumen con su función; (c) cambiar el ejemplo grande por
`imagen` es una línea; (f) quitar la regla deja el inicio en blanco sin JavaScript. [Propuesta]

## D91: La ronda 1 de la revisión de la tarea 8: el ancho de la página y el enlace secundario de la portada (2026-12-30)

**Qué:**

(a) **El contenido empieza donde la cabecera.** `CONTENEDOR` (`components/vidriera/clases.ts`) usaba `box-content` con `max-w-[1328px]`, y no
tenía efecto: `* { box-sizing: border-box }` de `app/globals.css` (del 6) está fuera de toda capa y le gana a `@layer utilities`, así que a
1440 el texto empezaba en x=112 y la cabecera en 56. Ahora el ancho máximo ya suma el relleno, `max-w-[calc(1328px+2*clamp(20px,5vw,56px))]`
con `px-[clamp(20px,5vw,56px)]`, el mismo de `CabeceraDeAxs`, y no depende de `box-sizing`; `globals.css` no se toca. Un test fija que el
relleno es el de la cabecera y que no vuelve `box-content`; la alineación se mide en el navegador (happy-dom no calcula el layout).

(b) **El enlace secundario de la portada nunca lleva a un 404.** `axsAMedida` no es obligatoria: si Axs elige `aMedida` como destino y oculta
la sección, el enlace pasa a `/planes` (`axsPlanes` es obligatoria), como el menú y el pie dejan de nombrarla. `destinosConPagina(contenido)` y
`rutaDelEnlaceSecundario(destino, destinos)` viven en `lib/paginas.ts`; `DatosDelRegistro` suma `destinosConPagina`, que arma
`datosDelRegistroDe`, y el registro se lo pasa a la portada. El texto del enlace sigue siendo el del CMS. Una regla del panel que avise es otra
cosa y queda aparte.

**Por qué:** la revisión de la tarea 8 (Important 1 y 2). **Si está mal:** (a) con otra cabecera, el relleno se cambia en los dos lugares (el
test lo pide igual); (b) omitir el enlace en lugar de llevarlo a `/planes` es una línea en `AxsPortada`. [Propuesta]

## D92: Lo que decidió la tarea 9 al construir `/planes` y los textos de precio (2026-12-30)

**Qué:**

(a) **La forma de `textosDePrecioDelPlan`** (`lib/precios.ts`). El plan la escribía `{ mensual; anual; pagoInicial }`, pero la maqueta dibuja el
mensual grande y subrayado con «Desde» chico delante, el anual en negrita seguido de su ahorro, y el monto del diseño en negrita dentro de su
frase: con tres frases cerradas el componente tendría que partirlas. Devuelve `{ desde, mensual, anual, ahorro, pagoInicial, montoDelPagoInicial }`:
`mensual` es el monto con `enPesos` («por mes» es `textos.porMes`); `anual` es el monto con `textos.porAno`, `null` si la lista no lo trae;
`ahorro` es `textos.ahorroAnual` con el porcentaje, `null` con el descuento en 0 o sin anual (nunca «0 % menos»); `pagoInicial` es
`sinPagoInicial`, `pagoInicialDeContado` con una cuota o `conPagoInicial` con dos o más (nunca «en hasta 1 cuotas»); `montoDelPagoInicial`, el
monto para destacarlo. Los tres campos del plan siguen ahí, con el mismo tipo. Al lado: `montoDelExtra(extra, textos)` («Desde» si la lista
dice `desde`, también para el lujo de la tarea 11) y `avisoDelCambioDePrecios(precios, textos)` (con `fechaLarga`, D88 a: un día de calendario).

(b) **«Desde» va con el plan `aMedida`.** La lista de precios no dice si el mensual de un plan es un piso (solo los extras tienen `desde`); el
del a medida lo es, porque las secciones y el diseño se acuerdan al contratar (modelo, 2.2), y así lo dibujan la maqueta y la sección 10. Si
algún día la lista lo trae por plan, se cambia una línea.

(c) **El número y su «%» no se separan:** a 390 px el «20» quedaba al final del renglón y el «%» al principio del otro. `textosDePrecioDelPlan`
pone duro el espacio entre un número y «%» en el ahorro, como `Intl` hace entre «$» y el monto; el texto del CMS no cambia.

(d) **`PrecioDelPlan`** (`components/vidriera/PrecioDelPlan.tsx`) dibuja ese bloque y lo usan `/planes` y el resumen del inicio; las tareas 10 y
11 lo pueden reusar. Entre el anual y el ahorro pone una coma, que no es un texto (no tiene letras) y la maqueta tampoco tiene un campo para el
«O» de adelante: la línea dice «$ 287.040 por año, pagando el año, 20 % menos».

(e) **El resumen del inicio, como la maqueta** (Important 3 de la revisión de la tarea 8, que corrige D90 b): el genérico con el mensual y el
anual con su ahorro; el a medida con «Desde», el mensual y el pago del diseño, sin la línea del anual (en la maqueta va más callado). El «Sin pago
inicial» del genérico no va en el resumen (la maqueta no lo muestra) y sí en `/planes`, donde lo pide la tarea. La línea «Tenés 10 días...» sigue
sin campo (D83).

(f) **La página `/planes`:** el título de `axsPlanes` es su `h1`, los planes son `h2` y los extras, un `h2` con un `h3` por extra (una sola
jerarquía, sin saltos). Sin precios, `sinPrecios` una sola vez debajo del texto, lo que incluye cada plan (es del CMS) y los dos botones, y sin la
lista de extras (sale de la lista de precios: sin ella, el título de los extras no tendría nada debajo). En la maqueta los dos botones de
`/planes` son llenos, y así quedan; en el inicio el del a medida sigue secundario (D90). Las preguntas frecuentes son la sección `faq` del
catálogo, dibujada por su componente, siempre después de los planes aunque el documento las ponga antes.

(g) **El cierre de la maqueta en `/planes` («Miralo antes de pagar.») no se dibuja:** no tiene campo (como el del a medida, D87) y la sección 6
dice que `/planes` es `axsPlanes` y `faq`. Si se quiere, la página puede dibujar el `axsCierre` del inicio o `axsPlanes` sumar un campo.

(h) **El `Service`** (`datosEstructuradosDePlanes(precios, servicio)` en `lib/metadatos.ts`) recibe además el nombre y el texto de `axsPlanes` y
el nombre de Axs (`ajustes.nombre`) como `provider`: sin un nombre, el `Service` no dice qué es. Va escapado con `jsonParaUnScript`, como la
`Organization` del inicio.

**Por qué:** la tarea dejaba esas piezas sin decir, y la revisión de la tarea 8 pidió el resumen como la maqueta. **Si está mal:** (a) volver a
tres frases es armar las cadenas en la función y partirlas en el componente; (e) el anual del a medida en el inicio es `conAnual` en una línea;
(g) dibujar el cierre es sumar `axsCierre` a la lista de la página. [Propuesta]

## D93: Los textos de precio salen de `lib/precios.ts` a su propio módulo (2026-12-30)

**Qué:** `textosDePrecioDelPlan`, `montoDelExtra`, `avisoDelCambioDePrecios` y sus tipos (`TextosDePrecioDelPlan`, `PlanDeLaLista`,
`ExtraDeLaLista`) pasan de `sites/axs/lib/precios.ts` a `sites/axs/lib/textosDePrecio.ts`, sin cambiar lo que hacen. `lib/precios.ts` queda
solo con `leerPrecios`, la lectura del servidor (`cache` de React, `unstable_rethrow` de Next y el cliente del CMS). El módulo nuevo importa
solo tipos del contrato, `enPesos` y `completarMarcas`/`fechaLarga`: un test lo fija (`tests/precios.test.ts`), y entra en
`LIB_DE_LA_VIDRIERA`, así el detector de montos y el de direcciones del alta lo recorren. Cambian los imports de `AxsPlanesResumen`,
`AxsPlanesCompletos`, `PrecioDelPlan` y `tests/planes.test.tsx`.

**Por qué:** la revisión de la tarea 9 lo marcó y el ruling del orquestador lo puso al principio de la tarea 10: los componentes síncronos
de las páginas y la vista al costado de la tarea 13, que dibuja en el navegador, usan las funciones puras, y no tienen que arrastrar la
lectura del servidor. Hacerlo antes de que las tareas 10 y 11 sumen usos evita mover los imports dos veces. **Si está mal:** volver a
juntarlas es mover un archivo y cuatro imports. [Propuesta]

## D94: Lo que decidió la tarea 10 al construir las páginas de los rubros (2026-12-30)

**Qué:**

(a) **La página pasa por el registro.** `axsRubros` entera (la `completa` del registro) es `AxsRubroDetalle`: el detalle de cada rubro que
`rubrosQueSeOfrecen` ofrece, uno debajo del otro. `/rubros/<ruta>` le da la sección con su rubro solo; la vista previa de la tarea 13, con
todos. En la vista previa, con ningún rubro abierto, los rubros se ven sin el botón del genérico (como el resumen del inicio, D45) y con el
del a medida, que no depende de los rubros.

(b) **La composición** (la maqueta no dibuja la página de un rubro; la sección 5 dice qué lleva): la cabeza como la de `/planes` (el nombre del
rubro es el `h1`, la frase debajo); la captura grande con el muestrario, a todo el ancho del contenido; y sobre `--fondo-alterno` (nunca el
acento, D38), a 4 columnas cuántas secciones trae, lo que trae y los dos botones, y a 7 los ejemplos. Los botones van una vez, después de lo
que trae, como en la fila del inicio: el genérico lleno con el rubro y el a medida secundario, sin rubro. La página no muestra precios (la
sección 5 no los pide) y no los lee.

(c) **La captura del muestrario es la imagen principal de la página:** se ve en la primera pantalla a 1440 y a 390, así que su primera muestra
se pide sin diferir y con `fetchPriority="high"` (`MuestrarioDePaletas` suma `principal`), sin `Reveal` alrededor (como la portada, D36); las
otras muestras van con `fetchPriority="low"` (D95), y el inicio no cambia. La sección 17 decía que la de la portada era «la única» con
prioridad alta; ahora dice una por página, la principal de su primera pantalla, y la de un rubro está entre las páginas que mide el LCP.

(d) **Las aclaraciones van debajo del muestrario y debajo de cada ejemplo inventado.** La del muestrario, como en el inicio, porque la captura
de un sitio inventado se ve primero; la del ejemplo, porque la pide la sección 14. Con el contenido de partida el único ejemplo de cada rubro
usa la misma foto que la primera muestra (D86 f), así que la página muestra esa captura dos veces, una grande y una chica, y la aclaración
dos veces. Es contenido: Axs cambia la foto del ejemplo o suma otros desde el panel.

(e) **`Ejemplos`** (`components/vidriera/Ejemplos.tsx`, que la tarea 11 puede usar) es una lista de figuras en una grilla de tantas columnas
como entran (260 px o más): la captura, y debajo el nombre y, solo si es inventado, la aclaración (la de un ejemplo real no se dibuja aunque
venga). El enlace va debajo de la figura con `EnlaceConFlecha`, solo si está. La foto de otro cliente (dirección vacía) deja la leyenda sin
foto; sin foto (la vista previa), la silueta.

(f) **Un rubro sin página no dice metadatos propios:** `generateMetadata` devuelve `{}`, así queda lo del layout (sin canónica, D88 g) y el
`noindex` que Next pone a todo 404, y no una canónica a una dirección que no existe. Con el sitio `noDisponible`, `noindex` como en las otras
páginas (D51).

(g) **Lo que se vio en `next start`:** `/rubros/perfumes`, `/rubros/constructor` y `/rubros/Perfumerias` dan 404. `/rubros/%2e%2e` no llega a la
página: Next normaliza el camino a `/` y sirve el inicio, con su canónica `/` (un navegador ya lo manda así). En macOS, la primera vez que se
pide `/rubros/MARCA-PERSONAL` con la página vencida se sirve el HTML de `marca-personal` (el disco no distingue mayúsculas; la respuesta dice
`x-nextjs-cache: STALE`) y la regeneración en segundo plano la deja en 404 desde el pedido siguiente; en un disco que distingue mayúsculas,
como el de un contenedor Linux, no hay archivo que encontrar. No se agrega nada al `proxy.ts` por esto (inferido, no probado en Linux).

(h) **El test de la página** se llama `tests/rubros.test.tsx`, como pide la tarea, y convive con `tests/rubros.test.ts`, el de `lib/rubros.ts`.

**Por qué:** la tarea dejaba esas piezas sin decir, y cada una es la forma más corta de cumplir la sección 5 y la 8.2 sin tocar lo del inicio.
**Si está mal:** (b) mover los botones a la cabeza es mover un bloque; (c) volver a diferir la captura es quitar `principal`; (d) quitar la
aclaración del muestrario en la página es pasarle una lista vacía. [Propuesta]

## D95: La ronda 1 de la revisión de la tarea 10: las capturas ocultas del muestrario y la grilla de los ejemplos (2026-12-30)

**Qué:**

(a) **Las otras capturas del muestrario, con prioridad baja.** En la página de un rubro el muestrario está en la primera pantalla y sus capturas
apiladas, las no elegidas con `opacity: 0`: `loading="lazy"` no las difiere, porque decide por la distancia a la pantalla y no por si se ven.
Con `principal`, la primera va con `fetchPriority="high"` y las demás con `loading="lazy"` y `fetchPriority="low"`; en el inicio, todas
siguen diferidas y sin `fetchPriority`. No se les saca el `src` hasta elegirlas: el muestrario tiene que andar sin JavaScript (D63). La
sección 17 del diseño dice ahora una imagen con prioridad alta por página, y D94 c queda igual.

(b) **La grilla de los ejemplos, con `auto-fit` y pistas de 220 px.** Con `auto-fill` y 260 px, el único ejemplo del contenido de partida
quedaba en un tercio de su columna a 1440 y dejaba dos tercios vacíos. `auto-fit` junta las pistas que sobran: uno solo ocupa la columna
entera, dos se la reparten y tres entran en la misma fila (con 260 px el tercero bajaba solo a otra). La leyenda sigue debajo de la captura,
como en los ejemplos del a medida de la maqueta y como pide la sección 14 («debajo, nunca encima»); ponerla al costado, la otra salida que
proponía la revisión, ya no la dejaría debajo. `sizes` pasa a lo que ocupa uno solo: el ancho entero hasta 1080 px y 56vw después.

**Por qué:** Important 1 y 2 de la revisión de la tarea 10. **Si está mal:** (a) quitar la prioridad baja es borrar un campo; (b) volver a
pistas fijas es cambiar `auto-fit` por `auto-fill`. [Propuesta]

## D96: El propósito, los pasos y las preguntas se dibujan con componentes de Axs (2026-12-30)

**Qué:** el sitio de Axs registra sus propios componentes para `proposito.frase`, `comoTrabajo.pasos` y `faq.acordeon` y `faq.abierta`
(`AxsProposito`, `AxsPasos`, `AxsPreguntas` y `AxsPreguntasAbiertas`), con el diseño de la maqueta aprobada y sobre `CONTENEDOR`: el
propósito con un filete arriba y dos columnas alineadas abajo (la frase a 8 de 12 columnas y la aclaración en la angosta de la derecha); los
pasos en una lista ordenada de tres columnas iguales con filetes en el hueco y sin los numeritos; las preguntas en `<details>`/`<summary>`
nativos, que andan sin JavaScript, alineadas a la izquierda y de 860 px como máximo. El propósito no suma un campo: `partirElProposito` parte
el texto del CMS por oraciones (la primera mitad es la frase y el resto la aclaración; con el texto de partida da los dos párrafos de la
maqueta), y el ícono del CMS no se dibuja. El número y el copete de los pasos tampoco. `combinarRegistros` no deja dos registros para la
misma variante: el registro de la vidriera parte de una copia del catálogo sin esos tres tipos. Los componentes del catálogo y su registro
no cambian: un test comprueba que armar el registro de la vidriera deja igual `REGISTRO_DE_CATALOGO` y que otro sitio sigue dibujando la
frase del catálogo. Esto reemplaza lo que D63 decía de la frase y los pasos («se dibujan con los componentes del catálogo»).

**Por qué:** la crítica de Fabricio: «No me gusta del todo el diseno del sitio, revisalo. hay cosas que no se ven simetricas, cuadros mas
pequenos, otros mas grandes en la misma fila, etc.». Los componentes del catálogo traían su propia columna centrada (980 y 820 px), sus
rellenos y sus títulos en peso 500, y rompían la columna de la página en la primera pantalla después de la portada. **Si está mal:** volver
a registrar los del catálogo es borrar `PROPIAS_DE_AXS` de `lib/registro.ts`. **A confirmar por Fabricio.**

## D97: El panel con las capturas alineadas arriba y abajo (2026-12-30)

**Qué:** las capturas chicas del panel van en la columna angosta, sin el corrimiento de 72 px de la maqueta, todas con la misma proporción
(4:3, recortadas desde arriba a la izquierda), y dan el alto de la fila; la grande lo llena recortada desde arriba a la izquierda, así las dos
columnas empiezan y terminan a la misma altura y las leyendas de abajo cierran en la misma línea. Con una sola chica es al revés: la grande
guarda su proporción y la chica llena el alto. Hasta 1080 px, una debajo de la otra con su proporción; en el celular la grande se recorta a
su mitad izquierda en una proporción de 2:3, porque entera sus textos quedaban de 4 o 5 px. `FotoDeLaVidriera` suma `recorte` (un marco con
`object-cover`, con la proporción de la foto en `--proporcion`).

**Por qué:** la crítica de Fabricio citada en D96; el panel dejaba unos 400 px vacíos debajo de la grande y dos chicas de alturas distintas.
**Si está mal:** volver al corrimiento es sumar el margen a la columna y quitar el recorte. **A confirmar por Fabricio.**

## D98: Los dos ejemplos del a medida a la misma altura (2026-12-30)

**Qué:** en el resumen del a medida la apaisada (Decants) da el alto y la vertical (Sabrina) lo llena, recortada desde arriba (se ve la
cabecera y la foto); las dos figuras comparten las dos filas de la grilla (`subgrid`), así las leyendas quedan en una línea. En el celular
las dos van al ancho entero con la misma proporción (16:10), sin la de Sabrina al 62 % pegada a la izquierda.

**Por qué:** la crítica de Fabricio citada en D96; las leyendas quedaban a dos alturas, 135 px de diferencia. **Si está mal:** alinear abajo
en lugar de recortar es la otra salida que daba la crítica. **A confirmar por Fabricio.**

## D99: Los dos planes en la misma caja y con la misma altura (2026-12-30)

**Qué:** en el inicio y en `/planes` los dos planes van a media página cada uno (`MITAD`), en la misma caja de superficie con el mismo radio
y el mismo relleno (`CAJA_DEL_PLAN`), estirados a la misma altura y con los botones al pie (`PIE_DEL_PLAN`). El genérico se destaca por su
precio más grande y su botón lleno; el a medida lleva el botón secundario, también en `/planes` (antes, lleno). Reemplaza lo que pedía la
sección 5 del diseño («asimétricos: el genérico sobre la superficie y protagonista, el a medida sobre un filete»).

**Por qué:** la crítica de Fabricio citada en D96: era «uno con caja y su hermano sin», con los títulos a alturas distintas y dos bordes
izquierdos en el celular. **Si está mal:** volver a la asimetría es devolverle el filete al a medida. **A confirmar por Fabricio.**

## D100: Una sola forma de botón en todo el sitio (2026-12-30)

**Qué:** todo botón del sitio es el rectángulo de 6 px de la maqueta: el token `--radio-boton` (en `app/globals.css`, vale `--radio-sm`) lo
lee `EnlaceComoBoton`, que además apaga la sombra del acento debajo del lleno (`box-shadow: none`) y centra el texto. El botón de
arrepentimiento y el de la página de error de todo el sitio usan el mismo radio; los del alta ya eran de 6 px. `BotonDeAccion` del paquete
no cambia: sigue con su píldora y su sombra para los otros sitios (un test lo fija). En la cabecera el botón lleno va al final, después del
de arrepentimiento, como en la maqueta (`CabeceraDeAxs` suma el hueco `acciones`).

**Por qué:** la crítica de Fabricio citada en D96: en la misma fila de la cabecera había una píldora con sombra azul y un rectángulo.
**Si está mal:** la píldora en todo el sitio es cambiar el valor de `--radio-boton`. **A confirmar por Fabricio.**

## D101: La columna de lo que trae, en la página del rubro, sin campo nuevo (2026-12-30)

**Qué:** no se suma un campo al CMS (pediría una migración). La columna empieza con el texto de los lugares como su título (`h2`, en el
tamaño de un título de columna, sin los filetes), y debajo la lista y los botones, en la columna angosta de la izquierda de la grilla. Cada
aclaración se dibuja una sola vez, junto a la captura que explica: la de un ejemplo que repite la captura de una muestra va debajo del
muestrario; la de un ejemplo que es otro sitio, debajo de su captura. Nada de lo que manda el CMS se esconde: el ejemplo que repite la
muestra sigue con su captura y su nombre.

**Por qué:** la crítica de Fabricio citada en D96; la columna arrancaba con un filete y una frase en negrita, sin título, y la aclaración se
leía dos veces. **Si está mal:** el título propio («Qué trae») pide un campo en `axsRubros` y su migración. **A confirmar por Fabricio.**

## D102: La grilla de 12 columnas, el aire entre secciones y los detalles del pase de diseño (2026-12-30)

**Qué:**

(a) **Una grilla para todas las filas** (`GRILLA`, `components/vidriera/clases.ts`): 12 columnas con un solo hueco, `--hueco`
(`clamp(24px, 3vw, 40px)`, en `app/globals.css`). Las filas de una captura y su texto van de la 1 a la 7 y de la 9 a la 12 (o en el espejo,
de la 1 a la 4 y de la 6 a la 12), así la columna angosta de la derecha arranca en la misma x en los rubros, el panel, el propósito, los
pasos y el cierre. Los planes van a media página. Ninguna sección arma su propia fila en fracciones (un test lo fija).

(b) **El aire entre secciones:** cada sección declara su fondo en `data-fondo` (`base`, `alterno`, `superficie`) y `vidriera.css` saca el aire
de arriba de una sección `base` que sigue a otra `base`: dos secciones seguidas sobre el fondo de la página quedan a un solo aire (eran
unos 265 px entre el panel y los planes). Es una regla y no un `pt-0` fijo porque el orden lo elige Axs en el panel. Un solo aire de sección
(`AIRE_DE_SECCION`, también en el cierre y abajo de la portada) y una sola distancia entre la introducción y lo que muestra
(`DEBAJO_DE_LA_INTRO`).

(c) **Los detalles:** el anillo de los puntos del muestrario es `--texto-tenue`, que contrasta 3:1 o más con la superficie en `axsDia` y
`axsNoche`, así se ven los dos colores de cada paleta; hasta 760 px los botones de un mismo grupo (la portada, la página del rubro) van uno
debajo del otro y al ancho entero; la imagen de la portada en el celular ocupa la columna del texto (`sizes` a `100vw`); el marco del
muestrario en el celular pasa de 390/600 a 390/740, que corta debajo del texto de la portada de muestra y no por la mitad de su título; la
cabecera y el pie van dentro de `CONTENEDOR`, y el pie se arma sobre la grilla, con las dos listas de enlaces una debajo de la otra en la
columna angosta.

**Por qué:** la crítica de Fabricio citada en D96 y los problemas 4, 9 a 14, 16 y 17 de la crítica de diseño. **Si está mal:** cada punto es una
constante de `clases.ts` o una regla de `vidriera.css`. **A confirmar por Fabricio.**

## D103: El propósito y los pasos dibujan todos sus campos (2026-12-30)

**Qué:** corrige D96 en lo que no dibujaba. Los campos obligatorios del panel se ven con el estilo de la maqueta: el `numero` de cada paso,
chico, en el texto tenue y al tamaño del texto, arriba de su título (los pasos son una secuencia de verdad y el número la dice; no es el
numerito grande en el acento del catálogo); el `copete` de los pasos, en una línea discreta sobre el título de la sección, en texto
secundario y sin mayúsculas espaciadas; el `icono` del propósito, chico, de Phosphor como llega, en el texto tenue y arriba de la frase. La
frase destacada del propósito es la primera oración del texto y la aclaración, el resto (antes, la primera mitad de las oraciones: sumar una
corría el corte). El esquema no separa los dos textos, así que se sigue cortando por el signo final, pero solo donde empieza una oración (una
mayúscula, un número o un «¿» después del espacio): una abreviatura («Dra.», «Av.», «etc.»), una inicial o el punto de los miles de un monto
no cortan.

**Por qué:** Important 2 de la revisión del pase: quien edita la vidriera tenía que elegir un ícono y escribir un copete y tres números que
no cambiaban nada de lo que se ve, y el corte se corría al editar. Decisión del controlador. **Si está mal:** que el panel no pida esos
campos para el molde `axs` pide cambiar los bloques del CMS. **A confirmar por Fabricio.**

## D104: El panel y los pasos se arman según la cantidad (2026-12-30)

**Qué:** corrige D97 y D96 para toda cantidad que el panel deja. El panel: con dos chicas (el contenido de partida) van en 16:9, así la
grande pierde menos del 10 % de su ancho y se lee casi entera (con 4:3 perdía un 27 % y cortaba palabras); con una, la grande guarda su
proporción y la chica llena el alto; con tres (el máximo, porque el esquema deja hasta 4 capturas), la grande guarda su proporción con su
leyenda al costado, en la columna angosta, y las chicas van debajo en una fila de columnas parejas en 16:10. Los pasos: de 1 a 4, columnas
parejas en una sola fila (12, 6, 4 o 3 columnas de la grilla); con 5 o más, cada paso es una fila completa con su filete, el título a la
izquierda y la descripción en la columna angosta. No se suma ningún tope al esquema.

**Por qué:** Important 1 y Minor 1 de la revisión del pase: con tres chicas la grande mostraba menos de la mitad, y con 2, 4 o 5 pasos
quedaba un tercio vacío o pasos sueltos en una fila a medias; CLAUDE.md pide que toda combinación que el panel permita se vea bien.
Decisión del controlador. **Si está mal:** cada disposición es una rama de `AxsPanel` o de `AxsPasos`. **A confirmar por Fabricio.**

## D105: El ejemplo de partida de cada rubro es su última muestra (2026-12-30)

**Qué:** la carga del sitio de Axs (`apps/cms/src/seed/sitioDeAxs.ts`) pone en el ejemplo de cada rubro la captura de su última muestra a
1440 (Rocío en Noche, Acosta en Oud), no la de la primera: es el mismo sitio en otra paleta, y la página del rubro ya no repite la captura que
se ve al entrar. Su aclaración sigue yendo debajo del muestrario, que también apila esa captura (D101).

**Por qué:** Minor 3 de la revisión y el problema 15 (b) de la crítica: la misma captura dos veces, sin esconder nada del CMS. Decisión del
controlador. **Si está mal:** cargar un ejemplo de otro sitio es cambiar el nombre del archivo en la carga y sumarlo a
`CAPTURAS_DEL_SITIO_DE_AXS`. **A confirmar por Fabricio.**

## D106: Los testimonios y el contacto, con componentes de Axs (2026-12-30)

**Qué:** como D96, la vidriera dibuja con componentes propios `testimonios.destacadoYLista` (`AxsTestimonios`) y `contacto.formulario`
(`AxsContacto`), así ninguna variante del molde `axs` la dibuja un componente del catálogo (un test lo fija). Los testimonios: sin tarjetas,
degradés ni sombras; el destacado grande en la columna ancha y los otros en la angosta, separados por filetes; un segundo destacado va con los
otros (el del catálogo lo perdía); sin destacado, columnas parejas hasta 3 y filas completas con más. El contacto: el título y la descripción
en la angosta de la izquierda y el formulario en la ancha, con los campos del alta y el botón con la forma de todo botón del sitio, sin la
sombra del acento (`estiloDelBotonDelSitio`, D100); hace lo mismo que el del catálogo (abre el WhatsApp del sitio con lo escrito). Las dos
declaran `data-fondo`. Los del catálogo no cambian: un test fija que otro sitio sigue viendo el botón en píldora con su sombra.

**Por qué:** Important 3 de la revisión del pase: las dos están en `MOLDE_AXS` y se dibujaban con su columna centrada, sus títulos en 500 y
el botón en píldora con la sombra azul. Decisión del controlador. **Si está mal:** volver al catálogo es borrar sus dos entradas de
`PROPIAS_DE_AXS`. **A confirmar por Fabricio.**

## D107: Lo que decidió la tarea 11 al construir `/a-medida` y el lujo (2026-12-30)

**Qué:**

(a) **La imagen de `axsAMedida` es la principal de la página.** El panel la pide (obligatoria si la sección se ve, B5) y hasta acá nada la
dibujaba (D90 c la dejó para esta página). Va debajo del título, al ancho de la página y sin entrada, pedida primero (`loading="eager"` y
`fetchPriority="high"`, la única de la página), como la captura grande de un rubro: con la carga de partida es la portada de decants.
`FotoDeLaVidriera` suma `principal`. La maqueta no la tiene (pasa de la cabeza a los ejemplos).

(b) **El cierre de la maqueta no se dibuja (D87 a).** «Contanos qué vendés.» y su respuesta no tienen campo, y ninguno de `axsAMedida` sirve
(su título ya es el `h1`); `axsCierre` lleva al plan genérico. Sumar un campo es una migración: la página termina con el precio, el plazo y
el botón al alta del a medida. Con el lujo a la vista, el lujo queda último, sin otro botón después.

(c) **Cada fila se arma según la cantidad que deja el panel**, sobre la grilla de 12 columnas (D102): dos ejemplos a la misma altura, el
grande en la ancha (de la 1 a la 7, recortado a 16:10) y el chico en la angosta (de la 9 a la 12, llena el alto recortado desde arriba), con
las leyendas en una línea por `subgrid` (D98), y juntos hasta 760 px; uno solo, al ancho entero en 16:10. Los puntos: de 1 a 4 en columnas
parejas (tres en una fila de tres; dos y cuatro, de a dos), y con 5 cada uno es una fila con el título en la ancha y el texto en la angosta,
como los pasos (D104). Cada punto es un `h2` (la página no tiene otro título para ellos). El precio va sobre un filete: `PrecioDelPlan` con
«Desde», el mensual y el pago del diseño, sin el anual (como la maqueta), y el plazo debajo, en la ancha; el botón, al pie, en la angosta.

(d) **El lujo, con su captura o sin ella.** Con la captura: el título, el texto y el precio arriba, y debajo la grabación en la angosta de la
izquierda (de la 1 a la 4) y la captura en la ancha de la derecha (de la 6 a la 12), a la misma altura (la captura da el alto y la
grabación lo llena con `object-cover`), la leyenda debajo de la captura y el enlace debajo de la leyenda. Sin ella, la grabación en 3:4 y el
texto al costado, centrado, como la maqueta. La maqueta ponía la captura dentro de la columna del texto, al costado de un video más bajo:
las dos columnas no terminaban juntas.

(e) **El precio del lujo** (`textoDelPrecioDelLujo`, en `lib/textosDePrecio.ts`): `{monto}` es el extra `productoDeLujo` tal como está en la
lista (la ayuda del campo en el panel lo dice así): con el «Desde» de `axsPlanes.textos` si la lista dice que es un piso, en minúscula dentro
de una oración. El texto de partida ya dice «desde {monto}»: si el texto dice el «Desde» delante de la marca, no se repite. Sin precios, o
sin ese extra, el lujo no dice el precio y queda la nota; `sinPrecios` lo dice una sola vez el a medida, arriba (en el lujo no hay nada que
armar, y el texto habla del alta).

(f) **El video:** un solo archivo, MP4 (la biblioteca de videos del CMS acepta solo `video/mp4` y el contrato trae una sola dirección; la
maqueta tenía WebM y MP4). El HTML del servidor lleva `controls`, el póster, `preload="none"` y `playsinline`, sin `autoplay` ni `loop`, con
el tamaño del póster y `aria-describedby` al texto de la sección. Con JavaScript (`useSyncExternalStore`, que da `false` en el servidor y al
hidratar), el botón tapa el póster y el video espera sin controles; al tocarlo, controles, sin sonido, `play()` y el foco al video. No lleva
`loading="lazy"`: los tipos de React no lo tienen para `<video>` y `preload="none"` ya no baja el video. Un video de otro cliente (dirección
vacía) deja el póster quieto; sin póster ni video (la vista previa), la silueta.

(g) **El material del paso 1 no se subió al CMS:** esta tarea no escribe en ninguna base ni en `apps/cms/media`. Para mirar la página, el CMS
de mentira sirve copias de la maqueta aprobada (D63): `lujo-giro.mp4` (H.264, 720 × 960, 10,3 s, sin pista de sonido, 1,28 MB), el póster
`lujo-poster.webp` (1080 × 1440) y la sección quieta, `decants-vivo-giros-1440.jpg`, la de decants a 1440. Subirlos desde el panel al cliente
`sitio-de-axs` queda para cuando se publique la vidriera; `axsLujo` sigue oculta (D63).

(h) **`COLUMNAS_DE_LA_GRILLA`** (`clases.ts`): la grilla sin el hueco entre filas. Un `gap-y-*` sumado a `GRILLA` no le gana a su `gap-y-10`
(Tailwind ordena las dos por su valor): las leyendas quedaban a 40 px de su captura y los puntos, separados de su filete. `AxsPasos`, con
cinco pasos o más, suma `gap-y-0` a `GRILLA` y tiene el mismo problema; no se tocó acá.

(i) **La prueba con JavaScript va en su propio archivo** (`tests/reproductorDelLujo.test.tsx`, en happy-dom): el resto de `aMedida.test.tsx`
corre en node, como las otras páginas.

**Por qué:** la tarea dejaba esas piezas sin decir, y la página tenía que nacer sobre el sistema del pase de diseño (D96 a D106). **Si
está mal:** (a) sacar la imagen es una línea, pero el panel la sigue pidiendo; (b) un campo de cierre es una migración y un bloque; (e) que
`{monto}` sea solo el número es cambiar una rama. [Propuesta]

## D108: La ronda 1 de la revisión de la tarea 11: el llamado después del lujo, las filas de los pasos y la imagen del a medida (2026-12-30)

**Qué:** (a) **Con el lujo a la vista, la página cierra con el botón al alta del a medida** (`LlamadoDelEncargo`, en
`AxsAMedidaCompleta.tsx`): una fila después del lujo, sobre el fondo de la página y la grilla, con `BotonAlAlta` y `axsAMedida.textoDelBoton`
(el texto es del CMS, ninguno escrito), como la maqueta aprobada, que repite «Pedí tu sitio a medida» después del lujo. Sin el lujo no se
dibuja: el botón del precio ya es lo último y no se repite dos veces seguidas. Esto corrige D107 b («con el lujo a la vista, el lujo queda
último, sin otro botón después»); el cierre con su título sigue sin campo (D87 a). (b) **Los pasos con 5 o más** usan
`COLUMNAS_DE_LA_GRILLA` en la rama de filas: el `gap-y-0` sumado a `GRILLA` no le ganaba a su `gap-y-10` y entre filas quedaban 64 px debajo
del contenido y 24 arriba (D107 h). Un test fija que la lista no lleve `gap-y-10`. (c) **La imagen principal de `/a-medida` en la carga de
partida es la portada de Sabrina**, no la de decants: con la carga, decants se veía tres veces seguidas (la portada, el catálogo del primer
ejemplo y la sección de giros del lujo). `CAPTURAS_DEL_SITIO_DE_AXS` cambia `decants-portada.jpg` por `sabrina-1440.jpg` (la primera
pantalla de Sabrina a 1440, para `axsAMedida.imagen`); el script de la tarea 8 la saca con `--sabrina`, junto con `sabrina-390.jpg`, y ya no
saca la portada de decants. Sin la carpeta, la carga sube la foto de prueba con el sufijo `-respaldo` (`sitio-de-axs-sabrina-1440-respaldo`),
que no pisa la real (D86). Decants queda en el ejemplo y en el lujo. **El permiso escrito de Sabrina sigue pendiente (D63):** ahora aparece
dos veces en `/a-medida` (la imagen principal y su ejemplo) y en el panel; sin el permiso, las dos se cambian desde el panel antes de
publicar. Corrige D107 a en lo que dice de la carga.

**Por qué:** Important 1 y 2 de la revisión de la tarea 11, con la decisión del controlador de seguir la maqueta; (c), pedido de Fabricio el
2026-12-30 («si, dejalo así», sobre la recomendación del controlador). **Si está mal:** (a) quitar el llamado es una línea de la página; un
cierre con título es un campo de `axsAMedida` y su migración; (c) volver a decants es cambiar el nombre en la tabla y en la carga.
[Decidido por Fabricio el 2026-12-30 en (c); el resto, Propuesta]

## D109: Lo que decidió la tarea 12 al construir el contacto, la privacidad, el mapa del sitio, `robots` y el `Dockerfile` (2026-12-30)

**Qué:**

(a) **`/contacto` dibuja `contacto` con el componente de Axs** (`AxsContacto`, D106), no con el del catálogo: el test que el brief llamaba
«contacto dibuja la sección del catálogo» es de antes del pase de diseño y pasa a ser «contacto dibuja la sección de contacto con el
componente de Axs (D106)». El catálogo no cambia. La página no pide precios ni opciones del alta: no muestra ninguno.

(b) **El título del contacto es el `h1`.** El contacto no va al inicio (`VAN_AL_INICIO`) y es lo único de su página; una página lleva un solo
`h1` (sección 18). Tiene la forma y la distancia a la cabecera del de las otras páginas propias: dos constantes nuevas en `clases.ts`,
`TITULO_DE_PAGINA` y `CABEZA_DE_PAGINA`, que ahora usan también los planes, el a medida y el rubro (las mismas clases que tenían escritas,
sin cambio a la vista). En la vista previa de la tarea 13 el contacto arranca a esa distancia, no al aire de una sección.

(c) **El título de las dos páginas sin `seo` propio** (el contacto y la privacidad): su título y el nombre del sitio (`tituloConLaMarca`,
«Hablemos · Axs», «Política de privacidad · Axs»), con la forma de los `seo.titulo` de partida, tal cual (`absolute`, D89). La sección 16
pedía el título de la sección o del documento; solo, la pestaña diría «Hablemos». La descripción y la imagen para compartir son las de
`ajustes.seo`, como pedía la sección 16 para el contacto.

(d) **El documento legal** (`AxsDocumentoLegal`, en `components/vidriera/AxsDocumentoLegal.tsx`, con `AxsLegales` para el registro de la
página completa; el inicio no dibuja los legales): el título, «Actualizado el» y la fecha en un `<time datetime>` con `fechaLarga` (un día
de calendario, D88), y cada apartado como una fila de la grilla con su filete: el título en la columna angosta de la izquierda y el texto en
la ancha, a 68 caracteres como máximo, también sin título (todos los textos arrancan en la misma x). Cada línea en blanco, también con espacios
o con saltos de Windows, separa un párrafo (`parrafosDe`, en `lib/legales.ts`); el texto se escribe como texto, ningún HTML del panel corre.
Para la 12b recibe `nivel` (2: el título es un `h2` y los apartados `h3`, debajo del `h1` del formulario) y `valores` para las marcas del
texto, que se llenan con `completarMarcas` (el plazo de arrepentimiento). «Actualizado el» es un texto del código: el CMS no tiene un campo
para él. Va en `TEXTOS_DEL_SITIO.vidriera.actualizadoEl`, aunque el plan nombraba `lib/textos.ts` solo en las tareas 7 y 12b.

(e) **Las rutas de los legales:** `/legales/[documento]` tiene página solo para los documentos de `RUTA_DE_DOCUMENTO` (hoy `privacidad`) que
trae `axsLegales`; `arrepentimiento` (la página del marco, 12b), `terminos`, `otro` o `Privacidad` dan el 404 del grupo, y sin el documento
también, sin página al construir.

(f) **`sitemap.ts` y `robots.ts` se arman en cada pedido** (`dynamic = "force-dynamic"`): la señal y la dirección son las del servidor que
corre, no las del build (D50); el contenido y las opciones del alta salen igual de sus cachés de 60 segundos. Sin la señal o sin la
dirección el mapa está vacío sin leer el CMS. El mapa lista el inicio, los planes, el a medida y el contacto si sus secciones están, cada
rubro con página, la privacidad si `axsLegales` la trae, el arrepentimiento siempre (se dibuja aunque el CMS no responda) y la puerta del
alta (`direccionDelAlta({})`). `robots` bloquea solo `/vista-previa`, un prefijo: la tarea 13 tiene que dejar ahí sus páginas y su ruta (B3).
Los dos archivos entran en `archivosDeLaVidriera`, así los detectores de montos y de direcciones del alta los miran.

(g) **El `Dockerfile`** copia el de decants sin el material de lujo ni `public/` (este sitio no tiene la carpeta). `next.config.ts` suma
`output: "standalone"` y el rastreo desde la raíz del monorepo, que su comentario dejaba al 7 si lo necesitaba (D40 del 6). El builder pide
`URL_DEL_CMS` y `NEXT_PUBLIC_URL_DEL_CMS` (la pública queda escrita en el código del navegador y en los patrones de las fotos al construir),
y `URL_DEL_SITIO_DE_AXS` e `INDEXAR_SITIO_DE_AXS` para los metadatos de las páginas que se arman ahí; no pone
`OPTIMIZAR_FOTOS_DEL_CMS_LOCAL` (D89). Copia `apps/cms/src/seed/capturasDelSitioDeAxs.ts`, porque `next build` revisa los tipos de los
tests y `ejemplos.test.ts` lo importa (D86); un test exige que se copie todo archivo de fuera del sitio que importe un `.ts` del sitio. La
imagen no se construyó: esta tarea no corre Docker y el test lee el archivo; construirla queda para el proyecto 8.

**Por qué:** la tarea dejaba esas piezas sin decir o las pedía antes del pase de diseño (D96 a D106). **Si está mal:** (b) volver al `h2`
es una línea, pero la página queda sin `h1`; (c) sacar la marca es una línea de `tituloConLaMarca`; (f) con `revalidate` en lugar de
`force-dynamic`, una imagen construida sin la señal sirve `Disallow: /` hasta la primera revalidación. [Propuesta]

## D110: La ronda 1 de la revisión de la tarea 12: el formulario de contacto sin JavaScript y la caché del mapa del sitio (2026-12-30)

**Qué:** (a) **Lo escrito en un formulario de contacto nunca va en la dirección.** Sin JavaScript, o si se manda antes de hidratar, el
formulario sin `method` hacía `GET /contacto?nombre=...&contacto=...&mensaje=...`: los datos quedaban en el historial y en los registros del
servidor y del proxy, y el mensaje se perdía sin aviso. `AxsContacto` y el formulario del catálogo (`packages/secciones/src/catalogo/contacto/
Formulario.tsx`, el de los genéricos, Sabrina y decants) se mandan ahora con `method="post"` y sin `action`, a la misma página, que no lee
nada de lo mandado; con JavaScript nada cambia (`preventDefault` y el WhatsApp con lo escrito). Comprobado en `next start` (Next 16.4.6, la
página de `/contacto` armada al construir): el POST con el formulario responde 200 con la página de siempre, en `/contacto`, sin los campos en
la dirección. Debajo del formulario, un `<noscript>` ofrece el enlace al WhatsApp del sitio con el texto del CMS que ya existe para eso,
`confirmacion.textoDelEnlace` («Seguir la charla por WhatsApp» en la plantilla de Axs); no se suma un campo. En el catálogo es un commit aparte
(`fix(secciones)`), con su test; el HTML de esos sitios cambia solo en el `method` y el `<noscript>`. (b) **El mapa del sitio no tiene caché
del contenido:** con `force-dynamic`, Next no guarda los `fetch` de la ruta (equivale a `fetchCache = 'force-no-store'`), así que el
`revalidate: 60` de `obtenerSitio` no vale ahí y cada pedido de `/sitemap.xml` lee el contenido del CMS. Corrige lo que D109 (f) decía («el
contenido y las opciones del alta salen igual de sus cachés de 60 segundos»): las opciones del alta sí salen de su memoria de 60 segundos. Se
deja así: pasa solo con la indexación encendida y es una lectura. El comentario de `sitemap.ts` lo dice.

**Por qué:** Important 1 y Minor 2 de la revisión de la tarea 12; el arreglo del catálogo, decisión del controlador. **Si está mal:** (a)
otro texto para el enlace sin JavaScript pide un campo en `contacto` y su migración; (b) una caché del mapa es `unstable_cache` sobre la
lectura del contenido. [Propuesta]

## D111: Lo que decidió la tarea 12b al construir el botón de arrepentimiento (2026-12-30)

**Qué:**

(a) **El plazo llega con los precios públicos.** Ningún contrato público del CMS decía `cobros.diasDeArrepentimiento` (D87 c pedía mostrarlo), y
el sitio no lee el global de parámetros. `GET /api/cobros/precios` suma `diasDeArrepentimiento` (lo lee `diasDeCobros`, como el resto de los
cobros) y `PreciosPublicosSchema` lo acepta como entero positivo **opcional**: un CMS de antes no lo manda y los precios no se pierden por eso.
La sección 19 del diseño de cobros lo anota. Es un campo nuevo de una respuesta que ya existía: no cambia ni quita nada de lo que leen el alta
y la vidriera. Con la lista de precios sin vigente (503) el plazo tampoco llega, y la página lo dice como sin el CMS.

(b) **La marca `{plazo}`.** El texto de partida del documento `arrepentimiento` decía «dentro del plazo que fija la ley», sin marca, así que la
de la revisión de la tarea 12 no existía: se crea. `MARCAS_DE_AXS` suma `axsLegales.documentos.apartados.texto: ["{plazo}"]` (`MarcaDeAxs`
suma `{plazo}`), la regla de cada guardado rechaza ahí cualquier otra marca, la ayuda del campo en el panel lo dice, y el primer apartado de
partida pasa a «Tenés {plazo} desde tu primer pago para arrepentirte de tu contratación, sin explicar el motivo.» (sigue con `reemplazar`:
lo revisa un abogado). El valor es una frase, «10 días corridos», y no solo el número, para que el texto se lea bien también sin el dato. El
camino es el de los dos documentos: la privacidad también admitiría `{plazo}`, pero su página no la llena (no lee los precios).

(c) **Sin el dato, el mínimo de la ley.** Con el CMS caído, con los precios sin el campo o sin lista vigente, la página dice «al menos 10 días
corridos» (`plazoSinDato`) en el texto de arriba y en la marca del documento: es el mínimo del artículo 34 de la Ley 24.240, el piso del
parámetro (`minimo: 10`), así que es cierto con cualquier valor guardado y no inventa uno. No es un parámetro de negocio escrito en el código:
el valor elegido por Axs sigue saliendo del CMS.

(d) **La página.** En `app/(marco)/legales/arrepentimiento/page.tsx`, con `revalidate = 60`. El `h1` es «Arrepentimiento de la contratación»
(el título de las páginas del arrepentimiento del CMS, la que responde sin JavaScript), no «Botón de arrepentimiento»: así se llama el
documento de partida que va debajo como `h2`, y la página no repite el mismo título dos veces; el enlace de la cabecera y del pie sigue
diciendo «Botón de arrepentimiento». Debajo del título, una fila de la grilla con filete, como los apartados del documento (D102): el plazo y
qué hacer en la columna angosta de la izquierda, el formulario en la ancha. El grupo `(marco)` no carga `vidriera.css`: con el documento, la
sección del formulario no suma su aire de abajo y el documento pone el suyo (un solo aire, D102). Los metadatos no leen el CMS
(`metadatosSinElCms`, en `lib/metadatos.ts`: el título tal cual con la marca, la canónica y el `index` de siempre, sin imagen).

(e) **El formulario** (`AxsFormularioDeArrepentimiento`). Sin JavaScript, `<form method="post" action>` a la dirección pública del CMS
(`accionDelFormularioDeArrepentimiento`, en `lib/arrepentimiento.ts`, B4), con la validación del navegador (`required`, `type="email"`,
`maxLength` del esquema): ningún dato va en la dirección. Con JavaScript, `noValidate` (con `useSyncExternalStore`, como el reproductor del
lujo) y la validación de `PedidoDeArrepentimientoSchema`, el mismo esquema que el CMS; cada campo con `aria-invalid="false"` hasta el primer
envío y su error en `aria-describedby` solo mientras está mal, y el foco al primero con error (modern-web-guidance, `forms` y
`accessible-error-announcement`). `pedirArrepentimiento` va con lo escrito tal cual (el CMS recorta). El mensaje del CMS sale en una región
`aria-live` que ya estaba y recibe el foco; el formulario se va. Un 429 dice «muchos pedidos seguidos»; cualquier otra falla, el error de red.
Las dos suman el correo y el WhatsApp de Axs, los mismos del `<noscript>`, y el foco va al error: el botón se deshabilita mientras manda (no
se manda dos veces) y pierde el foco. Hasta 760 px el botón va al ancho entero, como los de un grupo (D102 c). Nunca el panel.

(f) **El correo y el WhatsApp de Axs del código** (`hola@axs.com.ar`, y `5493704000000`, el número de las plantillas que no es de nadie)
**son de ejemplo**: el código no tiene una regla que frene su publicación, como sí la tiene el WhatsApp del CMS (D84). Antes de publicar la
vidriera se cambian por los reales en `lib/textos.ts`.

(g) **La prueba con JavaScript va en su propio archivo** (`tests/formularioDeArrepentimiento.test.tsx`, en happy-dom), como en D107 (i); el
brief nombraba solo `tests/arrepentimiento.test.tsx`, que corre en node.

(h) **Los detectores del 7 miran también la página y `lib/arrepentimiento.ts`** (`archivosDeLaVidriera`, `LIB_DE_LA_VIDRIERA`).

**Por qué:** el arrastre de la revisión de la tarea 6 (la página tiene que decir el plazo) y de la tarea 12 (la marca del texto de partida);
la tarea no decía de dónde sacar el plazo. **Si está mal:** (a) otra fuente del plazo es un endpoint propio o un dato del armado de
`axsLegales`; (b) quitar la marca es una entrada de `MARCAS_DE_AXS` y una oración de la plantilla; (c) sin el mínimo de la ley, «el plazo que
fija la ley» es una línea de `lib/textos.ts`; (d) volver al `h1` del enlace es una línea, con el documento repitiéndolo. **A confirmar por
Fabricio:** (f) el correo y el WhatsApp reales; (d) el título de la página. [Propuesta]

## D112: La ronda 1 de la revisión de la tarea 12b: `{plazo}` solo en el arrepentimiento y el contacto de ejemplo que no se publica (2026-12-30)

**Qué:** (a) **`{plazo}` va por documento.** Corrige D111 (b): el camino de `MARCAS_DE_AXS` valía para los dos documentos, así que la privacidad
aceptaba `{plazo}` y su página lo mostraba tal cual. La entrada sale de `MARCAS_DE_AXS` (vuelve a sus seis caminos) y las marcas de los
apartados legales pasan a `MARCAS_DE_LOS_DOCUMENTOS_LEGALES` (`privacidad: []`, `arrepentimiento: ["{plazo}"]`, en
`catalogo/axs/claves.ts`, también por la entrada liviana). Una regla nueva de cada guardado en `reglas/axs.ts` (sin importar nada más que
`@axs/cms-client`, así no se arma el ciclo de D80) rechaza en la privacidad cualquier marca, con «La marca {plazo} no existe en este texto.
Este documento no admite marcas.», y en el arrepentimiento cualquier otra que no sea `{plazo}`. Antes, los apartados legales no se miraban:
una llave en la privacidad ahora se rechaza (el contenido guardado de hoy, la carga del sitio de Axs, no lleva ninguna). (b) **La red del
sitio:** `AxsDocumentoLegal` nunca dibuja una marca sin llenar. Sin `valores`, `{plazo}` dice el mínimo de la ley (como la página del botón
sin el CMS), y cualquier otra marca que quede se quita con su espacio (`sinMarcasSueltas`, en `lib/marcas.ts`). Esto corrige lo que decía D109
(d) («deja tal cual las marcas sin valor»), y cubre también la vista previa de la tarea 13, que dibuja los dos documentos sin `valores`.
(c) **El contacto de ejemplo no se publica.** El correo y el WhatsApp de Axs del `<noscript>` y del error salen de `CONTACTO_DE_EJEMPLO`
(`lib/textos.ts`), no de una copia. Con la señal de indexar (`sePuedeIndexar()`), la página lanza al armarse si alguno sigue siendo el de
ejemplo (`comprobarElContactoDeAxs`, en `lib/arrepentimiento.ts`), con un mensaje en castellano que nombra `correoDeAxs` y `whatsappDeAxs`:
así el build de producción falla. Sin la señal (desarrollo, la copia de prueba), la página se arma igual. Queda en `tareas.md` como pendiente
de Fabricio: pasar los reales.

**Por qué:** Important 1 y 2 de la revisión de la tarea 12b; los arreglos, del controlador. **Si está mal:** (a) volver a una sola entrada
es devolverla a `MARCAS_DE_AXS` y borrar la regla por documento; (b) dejar las marcas a la vista es quitar `sinMarcasSueltas`; (c) publicar
con los de ejemplo es quitar la llamada de la página, pero entonces el sitio publicado da un contacto que no es de Axs. [Propuesta]

## D113: Lo que decidió la tarea 13 al construir la vista previa del panel (2026-12-30)

**Qué:**

(a) **La cookie del token vive solo debajo de `/vista-previa`.** Decants la guarda con `path: "/"`, porque su portada lee el borrador; acá la
lee solo la pestaña (`/vista-previa/borrador`), así que la cookie se guarda y se borra con `CAMINO_DE_LA_VISTA_PREVIA`
(`lib/cookiesDeLaVistaPrevia.ts`) y no viaja a la vidriera ni al alta. `apagarLaVistaPrevia` la borra con el mismo camino (una cookie solo
se borra con el suyo). La cookie del modo borrador de Next sigue en `/`, porque la pone Next: con la vista previa abierta, las páginas de la
vidriera se arman en el pedido para ese navegador, pero siguen dibujando lo publicado (no leen el modo borrador; se comprobó en `next start`).

(b) **La pestaña se arma en cada pedido** (`dynamic = "force-dynamic"`). Sin eso, `next build` la dejaba estática: al construir no hay modo
borrador, la página lleva a cerrar sin leer la cookie y Next guardaba esa redirección; el borrador se veía solo porque la cookie del modo
borrador salta la caché.

(c) **La dirección del CMS de `opcionesDelCms`** en la entrada, la pestaña, la vista al costado y la ruta del contenido en vivo: las copias de
decants usan `CMS_URL`, y el sitio de Axs lee `URL_DEL_CMS` (la del alta y la vidriera).

(d) **El proxy decide así:** `/vista-previa/en-vivo` exacta, con `frame-ancestors` del panel (`origenDelPanel`), `Cache-Control: private,
no-store` y `Referrer-Policy: no-referrer`; `/vista-previa` y todo lo de debajo, sin que la enmarque nadie (también `X-Frame-Options: DENY`),
sin caché y sin referente, como decants; y todo lo demás, que con el `matcher` es solo `/alta/**`, con la política del alta sin cambios. Lo
visto en `next start`: `/alta/%2e%2e/vista-previa/en-vivo` llega normalizado a la vista al costado (el proxy y el enrutador ven la misma
ruta); `/vista-previa/en-vivo/` redirige a la ruta sin barra antes del proxy; `/Vista-Previa/en-vivo` da el 404 sin pasar por él.

(e) **Los enlaces que no navegan van en `VistaEnVivoDeLaVidriera`:** el manejador de `sites/genericos/components/SinSalir.tsx` (cancela el clic
y el clic del medio en todo enlace que no sea un ancla de la misma página, en la fase de captura del documento, antes que `Link`), copiado
dentro del componente y no como un archivo más. Solo en la vista al costado, como pide la sección 20: en la pestaña los enlaces llevan a lo
publicado.

(f) **Sin `axsPlanes`, solo los avisos.** Es obligatoria, pero un borrador a medio escribir puede dejarla incompleta y el CMS no la manda (con
el aviso de que «Planes» está incompleta y no se muestra todavía); sin ella no hay textos de precio para el a medida y el lujo. La vista dibuja
entonces solo la franja de avisos en lugar de romperse.

(g) **El layout de la vista previa carga también `vidriera.css`** (el aire entre secciones, las entradas sin JavaScript, los íconos), y sus
páginas y las dos vistas entran en los detectores de montos, de direcciones del alta y del fondo con el acento (`archivosDeLaVidriera`).
Cada página de la vista previa y su layout dicen `noindex`; `robots.txt` ya bloquea el prefijo (D109 f).

(h) **Las pruebas:** la de los enlaces corre en su propio archivo en happy-dom (`tests/vistaAlCostado.test.tsx`, como D107 i);
`RAIZ_DEL_SITIO` de `tests/soporte/vidriera.ts` se arma con `node:path`, porque el `URL` de happy-dom resuelve mal una dirección relativa
a un `file://`; y la línea del `matcher` de `tests/alta/politica.test.ts` cambia a propósito (B2 de D64).

(i) **Lo que se ve y no se cambió:** la vista previa apila las páginas, así que tiene varios `h1` (el de cada página propia); no se indexa.

**Por qué:** la tarea dejaba esas piezas sin decir, y la vista previa del sitio de Axs no es la de decants: las páginas de la vidriera no leen el
borrador (D64). **Si está mal:** (a) volver a `/` es una línea en la entrada y otra en `apagarLaVistaPrevia`; (e) sacarlo es borrar el efecto;
(f) dibujar las demás secciones pide textos de precio de reemplazo para el a medida y el lujo. [Propuesta]

## D114: La pasada final contra la maqueta aprobada, `PRODUCT.md` y las capturas de la tarea 14 (2026-12-30)

**Qué:** la tarea 14 comparó cada página construida con la maqueta aprobada (D63; lo que D63 y D96 a D113 cambiaron al construir no cuenta
como diferencia) en `axsDia` y `axsNoche`, a 1440 y 390, y revisó lo que las tareas 7 a 13 y la pasada de simetría dejaron para acá.

(a) **El pie dice el lema y la nota del CMS**, como la maqueta: `ajustes.pie.descripcion` debajo de la marca y `ajustes.pie.nota` en su
propia fila, al final, sobre un filete. Los dos ya estaban en el contenido de partida y nada los dibujaba. `PieDeAxs` los recibe como
`lema` y `nota`; el marco del alta, el 404 y la página sin servicio se dibujan sin el CMS y no los pasan, y un texto vacío no deja un
párrafo vacío. No se construyen los títulos de las columnas de la maqueta («El sitio», «Hablemos», «Legales»), su columna «Hablemos» ni el
aviso «Precios en pesos de la lista vigente desde el...»: no tienen campo y serían textos escritos en el código (D48).

(b) **Corregido en D115 (c).** **El llamado del final de `/a-medida`** (con el lujo a la vista, D108) ya no es una franja de unos 310 px con un botón solo: se arma como
el cierre del inicio, sobre la grilla, con el plazo del a medida (`axsAMedida.plazo`, del CMS) en la columna ancha, en el tamaño de un
título chico, y el botón en la angosta, la misma línea del botón del precio. El cierre con su título de la maqueta («Contanos qué vendés.»)
sigue sin campo (D87 a): esto mejora la composición sin escribir un texto.

(c) **Retirado en D115 (b).** **Debajo de los planes del inicio, el plazo para arrepentirse** con el enlace al botón de arrepentimiento, como la maqueta («Tenés 10
días desde tu primer pago...»). D83 y D90 lo habían dejado sin campo; desde la tarea 12b el plazo llega con la lista de precios
(`diasDeArrepentimiento`, D111) y el texto ya existe en `lib/textos.ts` (`formularioDeArrepentimiento.plazo`, uno de los textos del
arrepentimiento que la vidriera puede escribir, D48): es el mismo de la página del botón, con el mismo `{plazo}`. El enlace dice
`TEXTOS_DEL_SITIO.arrepentimiento`, el de la cabecera y el pie. Sin precios no se dibuja (el resumen no dice ningún número sin la lista);
sin el dato de los días, el mínimo de la ley (`plazoSinDato`).

(d) **La marca de las preguntas frecuentes** es el «+» de la maqueta, al final de la fila, y al abrirse gira a «×» (solo `transform`).
Antes iba una flecha delante de la pregunta.

(e) **Las capturas del muestrario que no están elegidas salen del árbol de accesibilidad** (Minor 1 de la revisión de la tarea 8): quedan
con `visibility: hidden`, así un lector de pantalla oye solo la de la paleta elegida y, al cambiar de botón, la nueva. Sigue sin
JavaScript. `visibility` no se interpola: con movimiento, la que se va cambia recién al terminar su fundido (una demora de 260 ms) y la
que llega, al principio del suyo, así el fundido cruzado queda igual. Para eso el detector de movimiento (`tests/tokensDelPaquete.test.ts`)
acepta `visibility` en una transición junto a `transform` y `opacity`; cualquier otra propiedad sigue fallando (se comprobó con
`color`).

(f) **Corregido en D115 (a).** **El panel con tres chicas** (el máximo que deja el esquema) ya no las pone en una fila de tres iguales, que roza las tres tarjetas
iguales de la regla anti-IA (sección 4): arriba va la fila de una chica (la grande con su proporción y la primera chica llenando su alto,
como con una sola) y debajo las otras dos a media página cada una, en 16:10. Corrige D104 en lo que decía de tres.

(g) **Con cinco pasos o más**, el título y la descripción de cada fila entran juntos, en una sola entrada (`Reveal` con una subgrilla);
antes la descripción quedaba afuera y no se movía.

(h) **El `sizes` de los ejemplos de un rubro** sigue a la cantidad (`tamanoDeCadaEjemplo`): uno pide la columna ancha entera (56vw), dos la
mitad y tres un tercio, porque la columna deja entrar hasta tres pistas de 220 px. Antes todos pedían lo de uno solo (D95 b).

(i) **La descripción para buscadores de la plantilla** decía «Armá tu sitio en minutos», la frase del competidor que la sección 5 del diseño
pide no usar. Ahora: «Elegís el rubro, mirás tu sitio antes de pagar y lo cambiás vos desde el panel. Pagás por mes, sin permanencia.». Un
test de la plantilla busca «en minutos» en todos sus textos. Cambia solo lo de partida: un sitio ya cargado sigue con el texto viejo hasta
que Axs lo cambie desde el panel.

(j) **Lo revisado que no cambia:**
- **La tarjeta de Acosta** a 1440 en Día, que en la tarea 8 parecía corrida unos 4 px: medida en el navegador, el marco va de x 626 a 1384,
  exactamente las columnas 6 a 12 de la grilla (la de Rocío, de 56 a 814, las 1 a 7). Lo arregló la grilla de D102.
- **Las paletas:** `axsDia` y `axsNoche` sin cambios. El botón lleno y su foco contra el fondo y la superficie en las dos (3:1, D38) ya los
  fija `tests/cabeceraYPie.test.tsx`; en las capturas de Noche no apareció ningún texto ni control que no se lea.
- **La prueba de la IA y la frase del competidor:** la página la llevan las capturas de los sitios de muestra en sus paletas (el abanico, el
  muestrario), no un dibujo ni un bloque de color; sin degradés, brillos ni tarjetas flotantes. La frase del competidor solo estaba en la
  descripción para buscadores (i).
- **Eyebrows:** uno solo en el inicio, el copete de los pasos, sin mayúsculas espaciadas (D103). **Raya:** ninguna en lo dibujado.
- **Largos de línea** (anti-IA, sección 2: de 65 a 75 caracteres): medidos en el navegador, contando los renglones reales de cada párrafo
  en todas las páginas, a 1440 y 390. Pasaban tres, y se cambiaron: los textos de los documentos legales (la privacidad y el documento del
  arrepentimiento) daban 83 a 87 por renglón a 1440, con `max-w-[68ch]`, y pasan a `max-w-[60ch]` (el test de los legales fija el valor
  nuevo); la respuesta de una pregunta frecuente daba 76 y pasa de 64ch a 60ch (con 62ch seguía en 76); el texto debajo del título de una sección
  (`INTRO_DE_SECCION`) daba 77 en el lujo y pasa de 56ch a 54ch, el mismo en todas. Con eso ninguno pasa de 75 (el mayor, 72, en la privacidad). `ch` es el ancho del
  cero: con Bricolage entran unos 1,2 caracteres por `ch`. A 390 ninguno pasa de 47.
- **A 390, la captura del celular de la portada** se lee: la tira de Rocío ocupa casi toda la columna (D102) y su título, su texto y su
  rótulo se leen en la captura a tamaño real.
- **La regla `sin-animacion`** de `vidriera.css` es la tercera copia (decants, Sabrina y la vidriera; Minor de la tarea 7): queda como
  está, candidata para el paquete en un cambio aparte.

(k) **Lo que sigue distinto de la maqueta, cada cosa con su decisión:** el propósito con la primera oración destacada y el ícono chico
(D96, D103); los pasos con su copete y su número chico, en columnas parejas y sin la captura del paso del medio (D96, D103, D104); el panel
sin el corrimiento de 72 px (D97, D104); los dos planes en la misma caja (D99), con el botón secundario del a medida en lugar del enlace
«Cómo es el a medida» (D99) y el mismo título en el inicio y en `/planes`, porque `axsPlanes` tiene uno solo; los ejemplos del a medida a la
misma altura, Sabrina recortada desde arriba (D98); el lujo con la grabación y la captura a la misma altura debajo del texto (D107 d); el
cierre de `/planes` («Miralo antes de pagar.», D92 g) y el del a medida (D87 a) sin campo; «una sola vez» debajo de cada extra (sin campo,
D92); el botón lleno con `--acento-texto` (D63); la línea «Tenés 10 días desde tu primer pago para arrepentirte, sin explicar nada.
Cómo arrepentirte» debajo de los planes del inicio, que pide un campo en `axsPlanes.textos` con la marca `{plazo}` (y su migración), a
decidir por Fabricio (D115 b). En el celular el marco del muestrario (390/740, D102) corta el catálogo de Acosta por la
segunda fila de productos: cualquier corte de una grilla de productos corta algo, y es el que no parte el título de Rocío.

(l) **Las capturas para Fabricio** (paso 3): cada página (el inicio, `/planes`, los dos rubros, `/a-medida` con el lujo a la vista,
`/contacto`, la privacidad y el arrepentimiento) a 1440 y 390, en `axsDia` y `axsNoche`, con `suave` y `sin-animacion`, más una página
`index.html` que pone cada captura al lado de la de la maqueta. Están fuera del repositorio, en la carpeta de trabajo de la tarea 14
(`t14/capturas/`), y no en `sites/axs/pruebas/capturas/salida/`, que es para la corrida con las fotos reales. Se sacaron con un CMS de mentira
que sirve el contenido de partida con las imágenes de la propia maqueta aprobada (las mismas capturas de Rocío, Acosta, decants, Sabrina y
el panel que Fabricio aprobó, ninguna con los degradés de prueba), como en las tareas 8 a 13: las fotos reales de los sitios de muestra
todavía no existen, y Fabricio dijo que no frenan y se suman al final. Por eso el paso 3 queda abierto a medias en `tareas.md` hasta sacar
las capturas con las fotos reales (D59 a). La respuesta de Fabricio, cuando las mire, se anota acá.

**Por qué:** es la pasada del paso 2 de la tarea 14: la maqueta aprobada fija la dirección (D58) y lo que todavía difería sin una decisión
se arregla o se dice. **Si está mal:** (a) sacar el lema o la nota es no pasarle la propiedad al pie; (b) volver al botón solo es borrar
la frase; (c) sacar el aviso es una línea de `AxsPlanesResumen`; (d) la flecha delante es cambiar el ícono y su lugar; (e) volver a solo
la opacidad es borrar las líneas de `visibility` y su lugar en el detector; (f) la fila de tres es la rama de antes en `AxsPanel`.
[Propuesta, a confirmar por Fabricio]

## D115: La ronda 1 de la revisión de la tarea 14: el panel con tres chicas, el aviso del inicio, el llamado del a medida, las capturas y el alto de los botones (2026-12-30)

**Qué:**

(a) **Reemplazado por D116.** **El panel con tres chicas** (Important 1): la disposición de D114 (f) ponía las dos de abajo a media página, casi del doble de la de
arriba, con el corte en la columna 7 abajo y en la 9 arriba. Ahora son dos filas de `1fr` sobre la grilla de 12 columnas, que sin un alto
fijo miden lo mismo (el de la grande con su proporción): arriba la grande de la 1 a la 8 y la primera chica de la 9 a la 12; abajo las otras
dos, de la 1 a la 4 y de la 5 a la 8, y la 9 a la 12 de abajo queda de aire. Las tres chicas tienen el mismo marco (4 columnas por el alto
de la fila, recortadas desde arriba a la izquierda) y el corte de la columna 9 es el mismo en las dos filas. Hasta 1080 px, una debajo de
la otra en 16:10. Corrige D114 (f). El recorte de las chicas es más alto que ancho, así que de una captura apaisada se ve la mitad
izquierda.

(b) **Sin el aviso del arrepentimiento en el inicio** (Important 2, decisión del controlador): D114 (c) escribía en el código una frase dentro
de una sección del CMS, que Axs no podía cambiar ni sacar desde el panel (CLAUDE.md: el contenido visible llega del CMS). Se saca; un test
fija que el resumen de los planes no la dice. Queda en D114 (k) como un campo pendiente de `axsPlanes.textos`, con su migración, para que
lo decida Fabricio.

(c) **El llamado del final de `/a-medida` sin repetir el plazo** (Important 3): D114 (b) usaba `axsAMedida.plazo`, que ya está en negrita en
el bloque del precio. Ahora el llamado es el botón solo, al pie del lujo, como su continuación: sobre el mismo fondo alterno, en la columna
del texto y la captura del lujo (de la 6 a la 12), debajo del enlace a la demo, y `vidriera.css` le saca al lujo su aire de abajo cuando lo
sigue el llamado (`[data-fondo="alterno"]:has(+ [data-llamado-del-encargo])`), así no queda una franja vacía. El llamado declara
`data-fondo="alterno"` (antes `base`). Sigue siendo lo último que se puede tocar en la página (D108). Corrige D114 (b).

(d) **Las capturas** (Important 4): en el CMS de mentira la imagen principal de `/a-medida` es la portada de Sabrina a 1440, la de la carga
de partida (D108 c, `assets/sabrina-1440.jpg` de la maqueta), y no la de decants. El script de capturas pide ya todas las imágenes diferidas
y espera a que cada una tenga su archivo (`complete` y `naturalWidth > 0`) antes de sacar la captura, y anota las que no llegan (antes, el
ejemplo de Acosta de `rubro-perfumerias-axsDia-suave-1440.png` salió sin imagen). Se sacaron otra vez las 64 y la página de comparación
las muestra.

(e) **El lleno y el secundario miden lo mismo, 48 px como en la maqueta** (Important 5): el secundario del paquete suma un borde de 1 px y el
lleno no, así que en una misma fila el secundario medía 2 px más. `estiloDelBotonDelSitio` le pone al lleno un borde transparente de 1 px,
a los dos el mismo relleno vertical (12 px) y un alto mínimo de 48 px; el relleno de los costados sigue siendo el de cada variante. Los
estilos de `BotonDeAccion` en el paquete no cambian (un test fija su relleno, su píldora, su sombra y el lleno sin borde), así que los otros
sitios siguen igual.

**Por qué:** los cinco Important de la revisión de la tarea 14; (b), decisión del controlador. **Si está mal:** (a) volver a media página
es la rama de D114 (f); (b) el aviso vuelve con un campo de `axsPlanes.textos`; (c) el llamado con texto pide un campo de cierre (D87 a);
(e) quitar el borde y el alto mínimo es una línea de `EnlaceComoBoton.tsx`. [Propuesta, a confirmar por Fabricio]

## D116: El panel lleva hasta tres capturas, una grande y dos chicas (2026-12-30)

**Qué:** `MAXIMO_DE_CAPTURAS_DEL_PANEL` baja de 4 a 3 (`packages/cms-client/src/catalogo/axs/esquemas.ts`), la constante única que manda
en el esquema del contrato y en el bloque de Payload (`maxRows` y su ayuda en el panel, que ahora dice «De 2 a 3»). El contrato rechaza una
cuarta con «El panel lleva hasta 3 capturas: una grande y dos chicas.» y Payload no publica una cuarta, con su mensaje en castellano.
`AxsPanel` pierde la rama de tres chicas y se queda con las de ninguna, una y dos, sin cambios (su HTML con 1, 2 y 3 capturas es idéntico
al de antes, comparado en el worktree). No hace falta migración: `maxRows` no es una restricción de la base; se comprobó corriendo las
migraciones en una base descartable `axs_verif_t14_panel` y después `payload migrate:create --skip-empty`, que no generó ningún archivo, y
la base se borró. `payload-types.ts` cambia solo en el comentario de la ayuda, regenerado. Reemplaza D115 (a) y D114 (f), y corrige D104
en lo que decía de tres chicas. La sección 8.3 del diseño dice «de 2 a 3».

**Por qué:** es la única combinación del panel que no cerraba simétrica. Con tres chicas se probaron tres disposiciones y ninguna sirvió:
una fila de tres iguales (las tres tarjetas iguales de la regla anti-IA, D104), dos a media página debajo de una a un tercio (del doble
de tamaño, D114 f) y dos filas del mismo alto (marcos que difieren unos 24 px por el largo de su leyenda, recortes verticales que cortan
las capturas apaisadas a mitad de palabra y cuatro columnas vacías, D115 a). CLAUDE.md pide que toda combinación que el panel permita se
vea bien: se saca la combinación. Decisión del controlador, con la revisión de la ronda 1. **Si está mal:** volver a cuatro es cambiar la
constante y diseñar la fila de tres chicas; si algún sitio ya guardó cuatro capturas, no se va a poder publicar hasta sacar una desde el
panel (la carga de partida trae tres). **A confirmar por Fabricio.**

## D117: Lo que midió y corrigió la tarea 15: la base del JavaScript, el catálogo fuera del registro y el foco del video (2026-12-30)

**Qué:**

(a) **La base del presupuesto de JavaScript es 220,8 KB comprimidos** (708,1 KB sin comprimir, 11 archivos), medida con
`sites/axs/pruebas/pesoDeLaPagina.mjs` en `/base-de-medicion`: una página de la vidriera sin secciones (un `Reveal` del paquete con un
`h1` adentro) dentro del layout de la vidriera, armada solo en una copia de prueba (un `git worktree` descartable en una carpeta de
`mktemp -d`, construido con `next build` contra el CMS de mentira de abajo), nunca en el repositorio. Su lista de archivos trae Framer
Motion (un archivo de 38,4 KB comprimidos con las cadenas `framerAppearId` de `motion-dom`), como pide D56 (punto 8). **El presupuesto del
inicio es 235,8 KB comprimidos, sin Zod** (D41, D49).

(b) **El inicio pasaba el presupuesto por 17,1 KB** (252,9 KB comprimidos): cada página de la vidriera llevaba al navegador los
componentes de cliente del catálogo (la vitrina, las tiras, el acordeón, el formulario de contacto, entre otros), porque
`crearRegistroDeLaVidriera` combinaba una copia de `REGISTRO_DE_CATALOGO` y Next sigue todo componente de cliente que importa el árbol
del servidor, se dibuje o no. Ninguna variante del molde `axs` es del catálogo desde D96 y D106, así que el registro de la vidriera ya
no lo combina: el inicio baja a **230,8 KB comprimidos** (5 KB debajo del presupuesto), igual que `/planes`, los rubros, `/a-medida`, el
contacto y la privacidad, que comparten los mismos 11 archivos. Un test fija que el registro dibuja solo variantes del molde `axs` y
que la página completa (y la vista previa) las dibuja todas. Los otros sitios no cambian: `REGISTRO_DE_CATALOGO` es el mismo.

(c) **Se midió contra un CMS de mentira, no contra el CMS real con la carga inicial.** La carga deja el sitio de Axs en borrador y las
reglas de publicación no lo dejan publicar (los documentos legales y el WhatsApp son textos de ejemplo, sección 15): publicarlo pedía
reescribir esos textos, que ya no es la carga inicial. El CMS de mentira (el de las tareas 11 y 14) sirve el contenido de partida
armado con `contenidoDeLaVidriera()` y `conFotos()` de `tests/soporte/vidriera.ts` (la plantilla, las secciones visibles y los nombres de
`CAPTURAS_DEL_SITIO_DE_AXS`), las fotos de la maqueta aprobada (los mismos archivos que la carga subiría de una carpeta de capturas),
la lista de precios de partida y las opciones del alta. Sesgo: responde sin demora ni base de datos, y eso pesa solo al construir y en
el primer pedido de cada foto al optimizador de Next, que después la guarda; las mediciones se hicieron después de una carga de
calentamiento, como en producción con el optimizador ya caliente. Las fotos pesan lo mismo que las de la carga.

(d) **Cómo se midió:** el servidor de producción (`output: "standalone"`, D109) en `node .next/standalone/sites/axs/server.js`, con
`.next/static` copiado al lado como hace el `Dockerfile`, con `OPTIMIZAR_FOTOS_DEL_CMS_LOCAL=1` (D89) al construir y al servir, en una
copia de trabajo fuera del repositorio (el CMS de mentira en el puerto 3151, el sitio en el 3156). `medirLcp.mjs` con `playwright-core`
1.59.1 de la caché de npx, a 390 px, cinco cargas por ruta.

(e) **El foco del video del lujo se ve con el anillo de la paleta.** Al tocar «Ver la grabación» el foco pasa al video (D107 f), que
mostraba el anillo del navegador (azul, de 1 px), no el de la paleta (sección 18). Un anillo en el video quedaba cortado por el
`overflow-hidden` del marco redondeado, así que lo dibuja el marco (`has-[video:focus-visible]`, 2 px de `--acento-texto` a 3 px, el
mismo de los enlaces y los botones) y el video apaga el suyo. `--acento-texto` sobre `--fondo-alterno`, el fondo del lujo, da 3:1 o
más en las dos paletas (lo fija `tests/cabeceraYPie.test.tsx`).

(f) **Lo que se anotó y no se tocó:**
- **`/legales/arrepentimiento` trae Zod** (28 apariciones, un archivo de 34 KB comprimidos): es la validación del formulario con
  `PedidoDeArrepentimientoSchema` (D111 e). La página pesa 224,3 KB comprimidos, menos que el inicio, y no tiene presupuesto propio; el
  «sin Zod» de la sección 17 es del inicio. No carga Framer Motion (es del grupo del marco).
- **Lo del marco del 6** (la cabecera y la hoja global, que comparte `/alta`): la marca de la cabecera mide 42 por 32 px y el salto al
  contenido 165 por 40, menos que los 44 px de la sección 18 (pasan el mínimo de 24 px de WCAG 2.2 AA); a 390 px el menú baja a un
  segundo renglón y el botón de arrepentimiento queda en el primero, así que el tabulador va de la marca al menú (abajo) y vuelve arriba
  al botón (el orden del documento es el lógico; lo que cambia es lo que se ve). Son de la revisión final del 6, como el 404 (D56,
  punto 11).
- **Las fotos van en WebP, no en AVIF:** `next.config.ts` no pide `images.formats` y Next sirve solo WebP. La imagen de la portada a
  390 px pesa 31,8 KB (el ancho de 640), muy debajo de los 150 KB de la sección 17, que nombra los dos formatos; sumar AVIF es una
  línea de `next.config.ts` y un primer pedido más lento de cada foto. No hace falta para el presupuesto.

**Por qué:** es la tarea 15 (sección 17 y 18 del diseño): la base se anota (D41, D49, D56) y lo que es de la vidriera se corrige hasta que
pase. **Si está mal:** (b) volver a combinar el catálogo es una línea de `lib/registro.ts`, y el inicio vuelve a pasarse; (c) medir
contra el CMS real pide publicar el sitio de Axs con los textos legales revisados (sección 15) y correr `medirLcp.mjs` otra vez; (e)
volver al anillo del navegador es quitar dos clases. [Propuesta]

## D118: Con `force-dynamic`, el mapa del sitio conserva el `revalidate: 60` de `obtenerSitio` (2026-12-30)

**Qué:** corrige D110 (b), que decía que con `force-dynamic` Next no guarda los `fetch` de la ruta y que el `revalidate: 60` de
`obtenerSitio` «no vale ahí», y deja en pie lo que decía D109 (f): el contenido del mapa del sitio sale de la caché de 60 segundos de
`obtenerSitio`, igual que las opciones del alta salen de la suya. **Comprobado en el código de Next 16.4.6**
(`node_modules/next/dist/server/lib/patch-fetch.js`, líneas 411 a 422): `force-dynamic` pone el `revalidate` del `fetch` en 0 solo cuando el
`fetch` no trae ninguna configuración propia (`noFetchConfigAndForceDynamic` exige `!currentFetchRevalidate`); uno con `next: { revalidate:
60 }`, como el de `packages/cms-client/src/cliente.ts:46-50`, no es una exclusión de la caché (`hasExplicitFetchCacheOptOut` mira solo
`no-cache`, `no-store` y los modos `force-no-store` y `only-no-store` de la ruta) y conserva sus 60 segundos. La revisión de la tarea 12 lo
había visto al leer la ronda 1. Se corrige también el comentario de `sites/axs/app/sitemap.ts` (antes decía lo de D110 b). Lo que sigue en
pie de D110: (a) el formulario de contacto con `method="post"`, y que el mapa se arma en cada pedido (D109 f) porque la señal y la dirección
son las del servidor que corre. Con esto, una caché propia del mapa (`unstable_cache`) sigue sin hacer falta.

**Por qué:** `decisiones.md` es append-only: la entrada vieja no se reescribe, se corrige con una nueva (D61). Sin esta, el comentario del
código y D110 afirmaban algo que el código de Next desmiente, y quien afinara el mapa buscaría una caché que ya está. **Si está mal:** si el
mapa tuviera que leer siempre el CMS, el `fetch` del contenido pediría `cache: "no-store"` solo para esa ruta (un parámetro más de
`obtenerSitio`). [Propuesta]

## D119: Lo que cerró la tarea 16: reglas rotas a propósito, correcciones de los documentos y casillas (2026-12-30)

**Qué:**

(a) **Reglas rotas a propósito sobre una copia** (CLAUDE.md, «Tests»): en un `git worktree` descartable en una carpeta de trabajo fuera del
repositorio, con las dependencias de `pnpm install --frozen-lockfile --offline`, se rompió a mano cada regla que ve el público y se corrió el
test que la nombra. Las veintiuna roturas fallaron en al menos un test (la tabla, con el nombre de cada test que falló, está en el
`README.md`, sección «Cierre»). Se borró la copia al terminar; ninguna rotura tocó el árbol de trabajo ni una base que no fuera de los tests.

(b) **Un hallazgo de esas pruebas: dos de las ramas del arrepentimiento con el CMS caído las cubre el `catch`.** Mientras el `try` de
`documentoDelArrepentimiento` atrape todo, hacer que lance el caso «el sitio está `noDisponible`» o «`axsLegales` no trae el documento»
dentro del `try` no cambia nada de lo que ve la persona (el `catch` devuelve `null` igual): no son roturas que un test pueda notar. Lo que
sí se rompe, y los tests notan, es que la página **exija** el documento fuera del `try` (falló en los tres casos: CMS caído, `noDisponible` y
sin el documento), que el `catch` deje de atrapar, que los metadatos le pidan algo al CMS y que el formulario se mande por GET. No hace
falta test nuevo.

(c) **Correcciones del cierre de la tarea 15** (de su revisión): Lighthouse corrió con el preajuste de escritorio de 1350 px de ancho, no de
1440; el JavaScript del inicio bajó 22,1 KB (de 252,9 a 230,8 KB), no 28; a 1440 el recorrido con el teclado tiene una inversión en `/`:
«Armá el tuyo» se enfoca antes que el punto del muestrario que está unos 26 px más arriba, en el mismo renglón. Las tres quedan en el
`## Cierre` del `README.md`.

(d) **La fila de AVIF de la sección 17 del diseño** decía que las dos fuentes de la imagen de la portada salen en AVIF y WebP. Lo
construido sirve solo WebP: `next.config.ts` no pide `images.formats` y Next 16 ofrece solo WebP sin eso (D117 f). Se corrige el diseño
(las secciones 14 y 17) en lugar de sumar AVIF: la imagen de la portada a 390 px pesa 31,8 KB, muy debajo de los 150 KB, y AVIF suma un primer
pedido más lento de cada foto. Sumarlo es `images.formats: ["image/avif", "image/webp"]` en `next.config.ts` y volver a medir.

(e) **La sección 8.3 del diseño** ya no dice «con tres chicas, la grande arriba y ellas debajo»: D116 bajó el máximo a tres capturas en total
(una grande y dos chicas) y esa combinación no existe.

(f) **Corregido en D125 (a).** **Casillas de `tareas.md`:** se tachan las de las tareas 2 a 15 que se observaron (cada una tiene su commit y su informe en la carpeta de
trabajo de la rama). Quedan **sin tachar**, con su nota en el lugar, las que dependen de algo que no hubo: el paso 2 de la tarea 5 y el 3 de la
tarea 6 (el rojo no se vio antes del código; se compensó rompiendo reglas a mano), el paso 4 de la tarea 8 (las fotos reales), la mirada de
Fabricio a D96 a D106 (tarea 10), el paso 1 de la 11 (el material del lujo), el paso 4 de la 12b y su pendiente (el CMS, el correo y el
WhatsApp reales), el paso 4 de la 13 (el panel real) y el paso 3 de la 14 (las fotos reales). Todas aparecen en el `## Cierre`, en
«Diferido».

**Por qué:** es la tarea 16 del plan; el `## Cierre` lista todo lo que sigue abierto para que nadie lo dé por hecho. **Si está mal:** las
casillas se destachan una por una; las correcciones del diseño son texto. [Propuesta]

## D120: Ninguna fila deja una columna vacía entre dos cosas, y una prueba en el navegador lo mide (2026-12-30)

**Qué:** (a) **La ancha va de la 1 a la 8 y su espejo de la 5 a la 12** (`COLUMNA_ANCHA` y `COLUMNA_ANCHA_A_LA_DERECHA`, `clases.ts`): la
angosta sigue de la 9 a la 12 (o de la 1 a la 4) y entre las dos queda solo el hueco de la grilla. Corrige D102 a, que dejaba la 8 (o la
5) de aire: a 1600 px eran 154 px vacíos entre dos cosas de la misma fila, cuando el hueco del resto es de 40. Cambia con la constante cada
fila que la usa (los rubros del inicio y la página de cada rubro, el a medida del inicio, el cierre, los testimonios, el contacto, los
documentos legales y el arrepentimiento), y a mano las que la escribían: los pasos con 5 o más (ahora con las constantes), los ejemplos de
`/a-medida` (el grande de la 1 a la 8), el enlace a la demo del lujo y el pie (la marca de la 1 a la 8; sin el hueco de la vidriera, en el
marco del alta, los legales arrancan en la 9 y no en la 11). El panel y el propósito ya iban de a 8 y 4.

(b) **`/a-medida`, fila por fila.** Los dos ejemplos, de la 1 a la 8 y de la 9 a la 12, a la misma altura (D98 sigue: `subgrid`, Sabrina
recortada desde arriba). El precio en la ancha y el botón contra el borde derecho de la página, como en la maqueta (`justify-self: end` de
`.encargo-precio .botones`); hasta 1080 px, debajo y a la izquierda. El lujo con su captura: arriba, el título sobre la grabación (de la 1
a la 4) y el texto con el precio sobre la captura (de la 5 a la 12), alineados por la primera línea; los filetes del precio llegan al borde
de su columna y el texto conserva su largo de 56ch. Debajo, la grabación y la captura en esas mismas columnas, a la misma altura. El
llamado del final (D115) arranca en la columna 1, la línea del título y la grabación: en la columna de la captura quedaba corrido a mitad
de la página con la izquierda vacía. **Reemplazado por D121 (a):** el llamado va en el mismo lugar que el botón del precio.

(c) **`sites/axs/pruebas/simetriaDeLasFilas.mjs`** mide cada página de la vidriera en el navegador (1440, 1600 y 390 px; `playwright-core`
fuera del proyecto, como `medirLcp.mjs`): en cada grilla de 12 columnas (o subgrilla), ningún hueco entre dos vecinos de la misma fila más
ancho que `--hueco`; y en toda grilla, las fotos y las cajas de la misma fila con los mismos bordes de arriba y de abajo (un texto al costado
de una foto no se compara). Las grillas chicas de adentro (el nombre de un extra y su precio a la derecha, un ícono y su texto) no se miden
por el hueco: no son filas de la página. Sale con 1 si alguna fila falla. Lo de adentro que decide (las filas, los huecos, las fallas) tiene
tests unitarios (`tests/simetriaDeLasFilas.test.ts`); `tests/grillaYRitmo.test.tsx` fija que la ancha y la angosta se toquen y que ningún
componente escriba a mano la fila vieja de 7 y 4.

**Por qué:** Fabricio, sobre `/a-medida` (2026-12-30): «Aqui en a medidas pasa algo similar a lo reportado antes, se ve asimetrico». La
página se hizo después del pase de diseño (D96 a D106) con la fila de 7 y 4 de D102, y la misma columna de aire estaba en todas las páginas:
medidas con la prueba antes del cambio, 58 filas fallaban a 1440 y 1600 (ninguna a 390), todas por la columna vacía; después, ninguna, con el
contenido de partida, con el lujo sin captura y con 5 pasos. Medidas fila por fila en
`.superpowers/sdd/tareas-2027-01-feat-sitio-de-axs/simetria-report.md` (carpeta local que git ignora, D125 b). **Si está mal:** volver a la columna de aire es devolver las dos
constantes a 7 y a la 6, y la prueba la marca. **A confirmar por Fabricio.**

## D121: Lo que la simetría de D120 no medía: los botones que se repiten, los filetes fuera de la grilla y dos fotos a 20 px (2026-12-30)

**Qué:** (a) **Los dos «Pedí tu sitio a medida» de `/a-medida`, en el mismo lugar** (`LUGAR_DEL_BOTON`, `AxsAMedidaCompleta.tsx`): el del
precio y el del llamado del final (con el lujo a la vista) van en la angosta (de la 9 a la 12) y contra el borde derecho; hasta 1080 px, a la
izquierda. Antes, el del precio cerraba su fila a la derecha (x 1255 a 1464 a 1600 px) y el del llamado arrancaba en la columna 1 (x 136 a
345): el mismo botón en lados opuestos. La maqueta pone el del precio con `justify-self: end` y los botones del cierre en su columna de la
derecha; se eligió el borde derecho para los dos. Reemplaza lo que D120 (b) decía del llamado.

(b) **Los extras y las preguntas de `/planes`, sobre la grilla de 12:** de la columna 1 a la 8 (`COLUMNA_ANCHA`, 872 px a 1440 y 1600),
en lugar de los 980 y 860 px de la maqueta, que terminaban en x 1116 y 996 (a 1600), entre dos columnas. La de 8 es la línea donde termina
todo lo ancho de la página; la de 9 (986 px) quedaba más cerca de los 980 de los extras, pero en una línea que nada más usa. Las preguntas
cambian en toda página que las dibuje (`AxsPreguntas`, las dos variantes).

(c) **Los dos ejemplos del a medida del inicio, sobre las columnas de la grilla** (`subgrid`): el grande en 6 y el chico en 2 de las 8 de la
derecha (9 y 3 hasta 1080 px), separados por el hueco del sitio (40 px) y no por uno propio de 20; uno solo ocupa las 8. La proporción de
6 a 2 (3,4) es casi la de las capturas (3,5), así el chico recorta poco.

(d) **`pruebas/simetriaDeLasFilas.mjs` mide tres cosas más**, cada una con sus tests unitarios: dos fotos lado a lado en una grilla de
adentro se separan por `--hueco` (las que se pisan no cuentan); todo lo de `main` con un filete arriba y sin bordes a los costados (fuera de
una caja con fondo y esquinas redondeadas, como la de un plan) empieza y termina sobre líneas de la grilla de 12; y los pares de `ALINEADOS`
(hoy, los dos botones al alta de `/a-medida`) empiezan y terminan en la misma x. Contra el build de la base (b061ca4) fallaron 8 medidas, las
tres de arriba a 1440 y 1600; con el cambio, ninguna en las ocho páginas a 1440, 1600 y 390.

**Por qué:** la queja de Fabricio sobre `/a-medida` («se ve asimetrico») tenía tres casos que la prueba de D120 no veía, anotados en su
informe. **Si está mal:** cada uno es una clase (`LUGAR_DEL_BOTON`, `COLUMNA_ANCHA` en las dos listas, las columnas de los ejemplos), y la
prueba marca la vuelta atrás. **A confirmar por Fabricio** (el lado de los botones y el ancho de las dos listas).

## D122: El lujo no se publica sin la página que lo dibuja, ni con el enlace a la demo de ejemplo (2026-12-30)

**Qué:** dos reglas de publicación nuevas en `reglasDeAxsAlPublicar` (`apps/cms/src/secciones/reglas/axs.ts`), en `REGLAS_DE_PUBLICACION`
y en el paso «Secciones» de «Primeros pasos» (`PASO_DE_LA_REGLA`); la vista al costado las avisa, como a todas las de publicación:

(a) **`lujoSinAMedida`:** con `axsLujo` visible y `axsAMedida` oculta o ausente, «El lujo se muestra en la página del a medida: mostrá
también «A medida» u ocultá el lujo.», en la sección del lujo. `/a-medida` da 404 sin «A medida» y el inicio no dibuja el lujo: se
publicaba y no lo veía nadie, mientras la vista previa lo mostraba (I1 de la revisión final).

(b) **`demoDeEjemplo`:** con `axsLujo` visible y su `enlaceALaDemo.url` en un dominio reservado para ejemplos (`example` o uno que termina
en `.example`, RFC 2606), «El enlace a la demo todavía es el de ejemplo (<dominio>): poné la dirección real de la sección o ocultá el
lujo.», en el campo de la dirección. La plantilla lo trae con `https://decants.example` (D63) y el lujo nace oculto; sin la regla, mostrarlo
publicaba un enlace a un dominio que no existe (minor 6b del ledger). Un lujo sin enlace pasa. Se mira el dominio y no la dirección exacta
de la plantilla, así una copia con otro camino tampoco pasa.

Las dos solo miran secciones visibles y no importan nada de `publicacion.ts` ni de `cadaGuardado.ts` (el ciclo de D80). El lujo de los
tests (`tests/soporte/seccionesDeAxs.ts`) pasa a una dirección que no es de ejemplo, y el test de B5 del lujo sin material lo publica con
«A medida», así lo único que falta es el material.

**Por qué:** CLAUDE.md pide que toda combinación que el panel permita se vea bien; un lujo que se publica sin verse, o con un enlace que
no lleva a ningún lado, no cumple. **Si está mal:** sacar las dos funciones de `reglasDeAxsAlPublicar` y sus claves de las dos listas.

## D123: Los tests que miran el build fallan con `EXIGIR_BUILD_DE_AXS=1`, y uno cuida el peso del inicio (2026-12-30)

**Qué:** (a) **`tests/soporte/build.ts`:** `estadoDelBuild` dice si hay un build en `sites/axs/.next` y si es posterior a todo el código que
entra en él (`app`, `components`, `lib`, `next.config.ts`, `proxy.ts`, `postcss.config.mjs`, `package.json` y el `src` de `@axs/secciones` y
`@axs/cms-client`), comparando la fecha de `.next/BUILD_ID` con la del archivo más nuevo. Sin build o con uno viejo, `sinTerceros` y el peso
del inicio se saltan con un aviso «NO SE MIRÓ» en la salida y un test saltado que lo nombra; con `EXIGIR_BUILD_DE_AXS=1`, un test que
falla con el motivo (qué archivo es más nuevo que el build). Antes, un build viejo hacía pasar `sinTerceros` contra un HTML que ya no
existía, y sin build pasaba en verde un test sin afirmaciones.

(b) **`tests/pesoDelInicio.test.ts`:** el JavaScript del inicio, 235,8 KB comprimidos como máximo y sin Zod (D117 a), medido con
`medirLaRuta` de `pruebas/pesoDeLaPagina.mjs`, la misma función del script (que ahora la exporta y sigue andando igual por la línea de
comandos). La medición tiene sus tests sobre un build de mentira, que corren siempre.

(c) **Cómo se corre:** `sites/axs/README.md`, «Lo que mira el build». El CI no construye el sitio (D8): correrlos en cada publicación queda
para el proyecto 8 («Diferido»).

**Por qué:** I2 de la revisión final y el Important 1 y el Minor 2 de la tarea 15. **Si está mal:** la fecha de un archivo cambia también
con un `git checkout`; un build hecho antes de cambiar de rama se ve viejo aunque el código sea el mismo, y hay que construir otra vez.

## D124: La guarda del contacto de ejemplo mira también el número que se lee (2026-12-30)

**Qué:** `comprobarElContactoDeAxs` (`sites/axs/lib/arrepentimiento.ts`) recibe también el texto del WhatsApp y, con la señal de indexar,
lanza si sus cifras no son las del número del enlace, nombrando `whatsappDeAxs.texto`. Un test fija que las cifras del texto de hoy son las
de `CONTACTO_DE_EJEMPLO.whatsapp`.

**Por qué:** `whatsappDeAxs.texto` («WhatsApp: +54 9 370 400-0000») se escribe a mano: al poner el número real, el enlace iba al real y la
persona leía el de ejemplo, y la guarda (D112) no lo notaba. Se eligió mirar el texto en lugar de armarlo desde el número porque el
formato de un número argentino depende del largo de su código de área. **Si está mal:** sacar la tercera condición de la guarda.

## D125: Los documentos del cierre, puestos al día con la revisión final (2026-12-30)

**Qué:** (a) **Las casillas de `tareas.md` (corrige D119 f):** las de las tareas 2 a 15 se tacharon en la 16 a partir del informe y la
revisión de cada tarea (cada una con su commit y una revisión limpia), no re-observadas en la 16; lo que la 16 observó de nuevo es la suite
entera en verde sobre la rama. El encabezado de `tareas.md` lo dice.

(b) **Los informes y las revisiones de cada tarea** (`task-N-report.md`, `task-N-review.md`, `review-final.md`, `simetria-report.md`) están en
`.superpowers/sdd/tareas-2027-01-feat-sitio-de-axs/`, una carpeta local que git ignora: el `README.md` y D119 y D120 los nombran, pero no
viajan con la rama.

(c) **El PR #11 (`feat/rediseno-de-sitios`) queda reemplazado por esta cadena:** el rediseño está juntado acá (D62) con sus cinco
migraciones re-fechadas (D60 a D62); el #11 las trae con los nombres viejos, y fusionar los dos dejaría las mismas columnas dos veces.
Cerrarlo es decisión de Fabricio, antes de abrir el #14. Una base con los nombres viejos necesita el `UPDATE payload_migrations` de D30 (f)
del rediseño, como `axs_verif_vista_decants`. Lo dice «Riesgos» del `README.md`, que también decía que el rediseño y la maqueta estaban
sin juntar y sin aprobar.

(d) **Lo demás de la revisión de la tarea 16:** el `## Cierre` dice que siguen abiertas todas las marcas «a confirmar» de este archivo,
también las de D1 a D53; el punto 9 de «A confirmar» suma que decants aparece tres veces seguidas en `/a-medida` con la carga de partida; la
frase de los tests de la tarea 16 dice «sobre el árbol que cierra la rama»; y `docs/arquitectura/overview.md` suma una coma y las paletas
`axsDia` y `axsNoche`. La sección 8.3 del diseño ya no hablaba de «tres chicas» (D119 e).

**Por qué:** la revisión final (I3 y el triage del ledger) y los 6 Minor de la revisión de la tarea 16. **Si está mal:** es texto.

