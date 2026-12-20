# Decisiones: sitio de Axs

Registro append-only. Cada entrada: fecha, qué se decidió, por qué y, en las de producto, cuánto cuesta si está mal. Las
decisiones de producto que Fabricio delegó el 2026-12-20 llevan la marca **[Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]**; las técnicas de este diseño, **[Propuesta]**. Las cinco que más conviene que mire están en el `README.md`,
sección «Para Fabricio».

Numeración: D1 a D31 son de este expediente; la tarea 1 suma desde D32 las diferencias con el 6 terminado. Las de otro se citan con su carpeta («D36 del 4b»).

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
