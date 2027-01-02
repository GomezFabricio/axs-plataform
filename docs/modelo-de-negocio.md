# Modelo de negocio de la Plataforma Axs

**Estado:** aprobado por Fabricio (2026-11-25)
**Reemplaza:** la parte de negocio de `docs/PRD-DEFINITIVO-sabrina.md` (secciones 0, 1 y 3 en lo
que hace a quién edita qué, mantenimientos y pagos). El PRD sigue valiendo para el diseño del
sitio de Sabrina, el stack y las convenciones.

Este documento define **qué se vende, a quién, cómo se cobra y en qué orden se construye**. No
define cómo se programa: cada proyecto de la sección 9 tiene después su propio expediente en
`docs/auditoria/cambios/`.

Cada punto indica su origen:

- **[Decidido]**: lo decidió Fabricio en la conversación de diseño.
- **[Propuesta]**: lo propuso el asistente y Fabricio no lo objetó. Revisar al leer.
- **[Abierto]**: falta decidir; se resuelve en el proyecto que se indica.

---

## 1. Qué es y por qué cambia

Axs vende sitios web por suscripción a personas y negocios chicos. Hasta ahora el modelo era:
sitio a medida hecho por Axs, la clienta solo edita textos y fotos, y paga un mantenimiento
mensual que incluye un cambio estructural.

El modelo nuevo le da a la clienta más poder sobre su sitio. La idea salió de mirar el panel de
GenericShop (relevamiento del 2026-11-23): que la persona pueda hacer cosas sola es un valor
agregado para ella y le ahorra tiempo a Axs. [Decidido]

**Principio nuevo:** la clienta **elige entre opciones ya diseñadas**; nunca diseña desde cero.
Toda combinación que el panel permita tiene que verse bien. [Decidido]

**Segundo principio:** todo lo que se pueda parametrizar se parametriza, para que Fabricio no
tenga que tocar el código. [Decidido]. El criterio de qué se puede: [Propuesta, aceptada]

- **Se parametriza** lo que es una decisión de negocio que cambia sin que cambie el producto:
  precios, planes, extras, cupones, descuento anual, días de gracia, vencimiento de la vista
  previa, lugares por rubro, textos de los correos, rubros y módulos activos, paletas.
- **No se parametriza** el diseño de las secciones, las reglas de seguridad ni lo que igual
  necesita código. Cada parámetro es una pantalla, una validación y una combinación más que
  tiene que seguir funcionando.
- Los parámetros no son un proyecto aparte: cada proyecto declara los suyos y los deja
  editables desde el panel de Axs.
- Casi todo lo marcado [Abierto] en este documento es un parámetro, así que no frena la
  construcción: se construye con un valor de ejemplo y se ajusta desde el panel.

No hay clientas que paguen todavía. El sitio de Sabrina no es una venta: es el caso de muestra
del plan a medida y el campo de pruebas del sistema. [Decidido]

## 2. Los dos planes

No hay niveles (básico, pro). Son dos planes más extras que se pagan aparte. [Decidido]

### 2.1 Plan genérico

- El sitio se arma a partir del **molde de su rubro** (sección 4). [Decidido]
- Incluye una cantidad limitada de secciones, entre 4 y 6. [Decidido]
- El límite se cuenta en **lugares en la página**, no en tipos de sección: la clienta llena sus
  lugares con las secciones que quiera del catálogo de su rubro y las puede cambiar cuando
  quiera. [Propuesta]
- La cabecera y el pie no ocupan lugar; todo lo demás sí, incluida la portada. [Propuesta]
- La cantidad exacta de lugares de cada rubro se define al armar su molde. [Abierto, proyecto 4]
- Tiene todas las herramientas de edición de la sección 3. [Decidido]

### 2.2 Plan a medida

- Axs diseña el sitio para esa clienta, con secciones y detalles propios. [Decidido]
- Puede tener muchas más secciones que el genérico. [Decidido]
- La cantidad de secciones se acuerda al contratar. Sumar más después se paga con los mismos
  extras que en el genérico. [Propuesta]
- Tiene **las mismas herramientas de edición que el genérico**. Si el plan caro tuviera menos
  poder que el barato, nadie lo elegiría: lo que suma es el diseño a medida, no la edición.
  [Decidido]
- "Las mismas herramientas" significa el mismo poder, con **opciones diseñadas para ese sitio**,
  no paridad total con el catálogo genérico. [Decidido]
  - La clienta puede reordenar, mostrar y ocultar secciones, elegir destacados, poner
    promociones y bandera, y elegir el estilo de animación, igual que en el genérico.
  - Las paletas son dos o tres pensadas para su diseño, no las del genérico.
  - Cada sección exclusiva tiene las variantes que Axs le haya diseñado, que puede ser una sola.
  - Además puede sumar secciones del catálogo de su rubro, que ya vienen con sus variantes y se
    adaptan a las paletas de su sitio.
  - Se descartó la paridad total (cada sección exclusiva con varias variantes y compatible con
    todas las paletas genéricas): multiplica el trabajo de diseño por cada sección a medida y
    una paleta genérica puede arruinar un diseño hecho a medida.
- Para lograrlo, los sitios a medida se construyen sobre la misma biblioteca de secciones que
  los genéricos, sumando secciones exclusivas y diseño propio. [Propuesta]
- El sitio de Sabrina se rehace sobre la biblioteca **manteniendo su diseño actual**. Es el
  ejemplo del plan a medida. [Decidido]
- Solo en este plan se pueden sumar **secciones de lujo**, con animación de producto
  (sección 2.4). [Decidido]

### 2.3 Extras (se pagan aparte)

| Extra | Qué es | Se paga | Monto | Origen |
|---|---|---|---|---|
| Sección adicional | Un lugar más en la página, para una sección que ya existe en el catálogo. Habilitarlo no requiere trabajo de diseño. | Una vez | $25.000 | [Decidido] (la idea), [Propuesta] (que sea un lugar y pago único, y el monto) |
| Sección nueva a medida | Una sección que no existe en el catálogo. Es trabajo de diseño y se cobra distinto. | Una vez | Desde $80.000 | [Propuesta] |
| Carga del contenido | Axs carga textos, fotos y logo por la clienta. | Una vez | $40.000 | [Propuesta] |
| Configuración del dominio | Axs conecta el dominio propio de la clienta. | Una vez | $15.000 | [Propuesta] |
| Módulos | Ver sección 8. No se construyen por ahora. | Por mes | Sin definir | [Propuesta] |
| Producto nuevo en una sección de lujo | Producir el clip o la secuencia de un producto más (sección 2.4). Solo plan a medida. | Una vez | Desde $40.000 | [Decidido] (que exista), [Propuesta] (el monto) |

Los montos son los de diciembre de 2026 y cada uno es un parámetro editable desde el panel de
Axs, no un valor escrito en el código. Los de los extras son una propuesta que Fabricio todavía
puede ajustar. [Propuesta, 2026-12-15] Los precios de los planes están en la sección 5.

Los módulos no tienen monto porque no se construyen por ahora. [Abierto, se define si se
construyen]

Si un precio cambia, las clientas que ya están suscriptas pasan al precio nuevo desde su próximo
período (la anual, en su renovación), con 30 días de aviso por correo. [Decidido por Axs el
2026-12-20, a confirmar por Fabricio: D2 de `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/decisiones.md`]

### 2.4 Secciones de lujo (solo en el plan a medida)

Son secciones con animación de producto que diseña y arma Axs. Es lo "de lujo" del plan a
medida: **la clienta no las edita, las hace solo Axs**. [Decidido, 2026-12-12]

Hay dos, y las dos se tienen que poder hacer y ofrecer: [Decidido]

- **Pasarela de productos** (video por tramos). Ocupa toda la pantalla. Al tocar "siguiente", el
  producto gira, hace su animación y le da paso al siguiente. Pensada para un grupo chico, por
  ejemplo los cinco más vendidos.
- **Producto estrella** (secuencia de imágenes). El producto avanza cuadro a cuadro mientras se
  hace scroll, como en los sitios de Apple. Para páginas que venden un solo producto o que
  quieren destacar uno.

Sirven para cualquier rubro que venda productos: perfumes, suplementos deportivos. [Decidido]

Aparte de estas dos, la animación por scroll común (mover, escalar, aparecer) ya está disponible
en todos los sitios, con lo que el proyecto ya usa. [Decidido]

Se descartó el video atado al scroll: se traba, salvo que el video se prepare de una forma que
lo vuelve demasiado pesado. [Propuesta, aceptada]

Cómo se arman, para que se puedan mantener: [Decidido, 2026-12-12]

- **La animación la toca solo Axs; el contenido no.** El nombre, el precio, la descripción y el
  botón de cada producto llegan del CMS y los edita la clienta, como todo el contenido. Si el
  precio estuviera dentro del video, cada cambio de precio sería un pedido a Axs.
- **Un clip por producto** (entrada, giro y salida), no un video continuo. Así se puede cambiar
  un producto o el orden sin rehacer los demás.
- **Cambiar o sumar un producto es un extra**, que se paga por producto, porque hay que producir
  su clip.
- **Siempre con una versión estática**, para celulares lentos y para quien pide menos
  movimiento.
- **No entran en el precio de referencia del diseño.** Se cotizan aparte.
- **Para ofrecerlas hay que mostrarlas.** El sitio de Sabrina no tiene productos, así que hace
  falta un sitio de demostración de una tienda.

**El material se genera con IA** a partir de fotos del producto, como primera opción.
[Decidido, 2026-12-12]. La herramienta candidata es Higgsfield, que se puede manejar desde el
asistente con su conector oficial y se paga por uso.

Antes de prometerlo a una clienta se hace una prueba con un producto real. Tiene que mostrar
tres cosas: [Propuesta]

- Que la etiqueta y el frasco no se deformen. Tiene que ser el producto real.
- Qué pasa con el reverso. Con una sola foto de frente, la IA inventa la parte de atrás; hay que
  ver si alcanza con darle fotos de varios ángulos o si conviene un giro parcial.
- Que los clips de varios productos queden parejos entre sí (misma luz, mismo fondo, mismo
  movimiento), porque en la pasarela van uno detrás del otro.

Sin decidir: [Abierto]

- Si entran en el lanzamiento o vienen después.
- El costo por producto. Depende de cuántos intentos haga falta para lograr un clip bueno.

## 3. Qué puede hacer la clienta en su panel

[Decidido], salvo donde se indica:

- Editar textos, títulos y fotos.
- Agregar y quitar servicios, fotos y otros elementos de las listas.
- Editar sus **redes sociales** y datos de contacto (enlaces, WhatsApp, ubicación). Hoy el
  panel de Sabrina ya lo permite.
- Elegir **destacados**.
- Poner **promociones** y una **bandera de descuento**. [Propuesta] sobre qué son:
  - bandera de descuento: una franja de anuncio arriba del sitio, con un texto corto y fecha de
    vencimiento opcional. Disponible en todos los rubros.
  - promociones: un precio promocional en los elementos que tienen precio (servicios, productos)
    y una sección de promociones en los rubros que la tengan en su catálogo.
  - Ninguna de las dos va como etiqueta encima de las fotos: lo prohíben las reglas de
    `docs/anti-ia-principios.md`.
- Cambiar la **variante** de una sección entre las disponibles (por ejemplo, la portada como
  slides, banner o cuadrícula).
- Cambiar el **orden** de las secciones.
- Elegir una **paleta** entre las predefinidas.
- Elegir **animaciones**. [Propuesta]: se elige un estilo general para todo el sitio entre dos o
  tres ("sin animación", "suave", "expresiva"), no una animación por sección, para que toda
  combinación se vea bien y se respeten las reglas de motion de `docs/anti-ia-principios.md`.
- Ver una **vista previa** antes de publicar. [Decidido]
- Trabajar en **borrador**, **publicar** cuando quiera y **volver a la versión anterior**.
  [Propuesta]

**Sobre los colores:** la regla del proyecto es un solo acento de color para toda la página
(`docs/anti-ia-principios.md`). Por eso cada paleta define un acento y sus neutros, y se aplica
al sitio entero. Las secciones pueden alternar fondos dentro de la paleta, pero no tienen color
libre por sección. [Propuesta]

**Paleta oscura en todos los sitios:** cada molde genérico y cada sitio a medida ofrecen al menos una
paleta oscura entre las suyas. Un test lo hace cumplir. [Decidido por Fabricio el 2026-12-20]

Lo que la clienta no puede hacer: colores o tipografías libres, mover elementos dentro de una
sección, ni crear secciones que no estén en su catálogo.

### 3.1 Perfiles y permisos

Reemplaza los dos roles fijos de hoy (`super_admin` y `tenant_editor`).

- Cada acción y cada vista del panel es un **permiso**. Un **perfil** agrupa varios permisos. Un
  usuario puede tener **más de un perfil**. [Decidido]
- Vale para el panel de Axs, para que Fabricio controle con detalle qué hace cada persona de su
  equipo. [Decidido]
- Vale también para las clientas: en los módulos (tienda, turnos, eventos) pueden **delegar
  trabajo** en otras personas con un sistema similar. [Decidido]
- Es **un solo motor** para el panel de Axs y para los módulos, no uno por módulo. Cada módulo
  declara sus permisos. Ejemplo: en eventos, la persona de la puerta solo valida entradas y no
  ve ventas ni datos. [Propuesta, aceptada]

Reglas del motor: [Propuesta, aceptada]

- **Los permisos se suman.** No hay permisos de "negar": con varios perfiles por usuario harían
  imposible saber qué puede hacer alguien.
- **El aislamiento entre clientas va aparte y por encima.** El permiso dice qué se puede hacer;
  la clienta asignada dice sobre qué datos. Ningún perfil lo saltea.
- **Permisos normales y reservados.** [Decidido, 2026-12-13] Reemplaza a "nadie otorga un
  permiso que no tiene", que obligaba a quien gestiona perfiles a tener todos los permisos. Un
  permiso normal lo pone en un perfil, y asigna ese perfil, cualquiera que pueda gestionar
  perfiles, aunque no lo tenga. Un permiso reservado lo reparte solo el dueño: el de Axs, todos;
  la dueña de una clienta, los de su clienta y solo a su gente (lectura delegada, a revisar por
  Fabricio). Nadie se cambia sus propios perfiles ni edita un perfil que él mismo tiene, y
  nadie da acceso a clientas fuera de las
  suyas. Reservados al arrancar: crear, editar y borrar perfiles, asignar perfiles a personas y
  borrar una clienta; lo de plata entra como reservado con el proyecto de cobros.
- **Existe un perfil "dueño"** que no se puede editar ni dejar sin usuarios, para que nadie se
  quede afuera de su propio panel. Lo hay en Axs y en cada clienta.
- **La lista de permisos vive en el código**: cada permiso es una comprobación programada, así
  que no se crean permisos nuevos desde el panel. Los perfiles y a quién se asignan sí se
  manejan desde el panel.
- Al principio las clientas asignan **perfiles ya armados por Axs** (por ejemplo "Editora",
  "Caja", "Puerta"). Crear perfiles propios queda para después.

Sin decidir: si las personas que suma una clienta están incluidas en el plan o son un extra, y
cuántas. [Abierto, es un parámetro]

## 4. Rubros y moldes

- Cada rubro tiene su propio molde, con secciones pensadas para ese rubro. [Decidido]
- Se arranca con pocos rubros y se van sumando: **marca personal** (influencers, creadoras de
  contenido) y **perfumes**; quizás **restaurantes** y **barberías**. [Decidido; perfumes pasó
  al arranque el 2026-12-13]
- Los moldes comparten un núcleo (sobre mí o nosotros, galería, testimonios, preguntas
  frecuentes, contacto, redes) y cada rubro suma las suyas. [Propuesta]. Ejemplos:
  - marca personal: propuestas o packs, marcas con las que trabajó;
  - restaurante: carta, horarios, reservas;
  - barbería: servicios con precio, turnos;
  - perfumes: catálogo, destacados, promociones.
- Entran en el lanzamiento **marca personal** y **perfumes**. [Decidido, 2026-12-13]
- Restaurantes y barberías se deciden al terminar el primer molde. [Abierto]
- Se suma el rubro **comercios**, para cualquier comercio que vende productos u ofrece servicios
  con precio (ropa, calzado, accesorios, barbería, regalería). Perfumerías queda como está, con su
  molde, y en el sitio de Axs se presenta como un caso de comercios, no como un rubro aparte.
  [Decidido, 2026-12-31]
  - El molde de comercios es una vidriera: catálogo con opciones y precio, y la compra se cierra
    por WhatsApp, como en perfumerías. El carrito llega con el módulo de tienda (sección 8).
    [Decidido, 2026-12-31]

### La acción de una sección

Los rubros que venden (perfumes, ropa) tienen que poder integrarse a futuro con una tienda
virtual; la tienda no se construye ahora, pero la abstracción tiene que existir. [Decidido]

Lo mismo vale para turnos y reservas. Se usa una sola abstracción: una sección muestra algo y
tiene una **acción**. Hoy la acción abre WhatsApp o un enlace externo. Más adelante puede abrir
un módulo propio (tienda, turnos) sin rehacer la sección. [Propuesta]

## 5. Cobro

- **Suscripción para todas las clientas.** [Decidido]
- La suscripción incluye el mantenimiento: que el sitio funcione, atender vulnerabilidades y
  reportes automáticos. [Decidido]
- Pago mensual, con opción anual con 20% de descuento. [Decidido, 2026-12-15]
- **Cupones de descuento.** [Decidido]
- Medios de pago: tarjeta, transferencia y otros. [Decidido]
  - El cobro automático mensual solo es posible con tarjeta o cuenta de Mercado Pago. Con
    transferencia, cada pago se confirma a mano. [Propuesta, a confirmar con la documentación de
    Mercado Pago en el proyecto 5]

**Precios** (diciembre de 2026). Fabricio decidió mantener los precios actuales. [Decidido,
2026-12-15]

| Plan | Pago inicial | Suscripción mensual | Suscripción anual (20% de descuento) |
|---|---|---|---|
| Genérico | Ninguno | $29.900 por mes | $287.040 por año |
| A medida | $300.000 por el diseño | $49.900 por mes | $479.040 por año |

- El anual es el mensual por 12 con 20% de descuento: $29.900 x 12 x 0,8 = $287.040 y
  $49.900 x 12 x 0,8 = $479.040. [Decidido, 2026-12-15]
- En el plan a medida, el diseño se paga una vez y la suscripción se suma aparte. El anual
  descuenta solo la suscripción, no el diseño. [Propuesta]
- Todos los montos son parámetros editables desde el panel de Axs, incluido el porcentaje de
  descuento anual. Los extras están en la sección 2.3. [Decidido]
- Qué incluye el diseño de $300.000 (cantidad de secciones exclusivas y de rondas de cambios):
  [Abierto, es un parámetro]
- Los precios se reajustan cada trimestre. [Decidido, 2026-12-17]. Sin índice automático: Axs
  carga a mano la lista del trimestre siguiente, con el IPC del INDEC como referencia, y cada
  clienta recibe el aviso por correo 30 días antes de que el precio nuevo rija (parámetro
  `diasDeAvisoDeAumento`). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio: D3 y D2 de
  `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/decisiones.md`]
- Si un precio cambia, las clientas ya suscriptas pasan al nuevo desde su próximo período, no
  conservan el que pagaban. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio: D2 de
  `docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/decisiones.md`]

**Cuándo se cobra:**

- Genérico: no tiene pago inicial. Al contratar, después de ver la vista previa, paga completo
  el primer período (el mes o el año). El período corre desde el pago, no desde que publica.
  [Propuesta]
- A medida: un pago por el diseño de $300.000 (valor de noviembre de 2026), que se
  puede pagar en hasta 3 cuotas. [Decidido, 2026-11-25; el monto y la cantidad de cuotas son
  parámetros]. La suscripción empieza cuando el sitio se publica. [Propuesta]
  - Se descartó cobrar $700.000 a $900.000, que es lo que cobran las agencias: es una web con
    algunas funcionalidades y el ingreso del negocio es la suscripción, no el diseño.
  - **Plazo de entrega: 15 días como máximo.** [Decidido, 2026-11-25; es un parámetro]. El plazo
    corre desde que la clienta entrega su material (textos, fotos, logo). [Propuesta]
  - **Sin permanencia mínima.** No hay forma práctica de exigirla, y la secuencia de impago ya
    cubre a Axs: si no paga, el sitio se pausa y después se da de baja. Por eso el pago del
    diseño tiene que cubrir por sí solo el trabajo de hacerlo. [Propuesta, 2026-11-25]
  - **Las cuotas son las de la tarjeta de crédito.** La clienta paga en cuotas con su tarjeta a
    través de Mercado Pago; Axs cobra el total y la deuda queda entre ella y su tarjeta. Las
    cuotas no atrasan la entrega ni le dejan riesgo de cobro a Axs. [Decidido por Fabricio,
    2026-11-25]
    - **Son cuotas con interés, a cargo de la clienta.** El interés lo agrega su banco o
      tarjeta; Axs no ofrece cuotas sin interés ni absorbe el costo de financiación. [Decidido
      por Fabricio, 2026-11-25]
    - El precio que se publica es el de contado. El total con interés lo muestra el checkout
      antes de que confirme el pago. [Propuesta]
    - Mercado Pago ofrece cuotas en su checkout para Argentina. Falta confirmar en el proyecto 5
      cuántas cuotas se pueden ofrecer. [Abierto]
    - Sin tarjeta de crédito (transferencia, débito): mitad al arrancar y mitad antes de
      publicar. Axs no lleva cuotas propias, así no hay que construir ni perseguir un plan de
      pagos. [Decidido, 2026-11-25]

**Si deja de pagar o se da de baja:** [Decidido]. Los días son ejemplos. [Abierto]

1. Falla el cobro: aviso por correo y días de gracia (por ejemplo 7) con el sitio funcionando.
2. Pasa la gracia: el sitio se pausa. Los visitantes ven una página neutra de "sitio no
   disponible"; la clienta sigue entrando al panel para pagar.
3. Sigue sin pagar: el contenido se guarda un tiempo (por ejemplo 60 días) y después se borra,
   con aviso previo.
4. Baja voluntaria: igual que el punto 3, y además puede descargar sus textos y fotos.

**Reportes automáticos:** un correo mensual a cada clienta con el estado de su suscripción, el
próximo cobro y qué se actualizó (publicaciones y productos), y un resumen semanal a Axs. No
llevan visitas ni disponibilidad: hoy no se miden, y las suma el proyecto 8 al mismo correo.
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio: D16 de
`docs/auditoria/cambios/2027-01-feat-suscripciones-y-cobros/decisiones.md`]

**Facturación y obligaciones legales:** [Propuesta, a confirmar con un contador antes de
publicar]

- Al lanzar, las facturas se emiten a mano, fuera del sistema. Automatizarlas queda para después.
- La contratación online de una suscripción tiene obligaciones hacia el consumidor (poder darse
  de baja online y arrepentirse de la compra dentro de un plazo). El alta y el panel las tienen
  que contemplar: se relevan en el proyecto 5.

## 6. Cómo llega una clienta

### 6.1 El sitio de Axs

Axs tiene su propio sitio, que presenta los servicios, muestra los planes con sus precios, usa
técnicas de marketing (embudo) y permite contratar ahí mismo. [Decidido]

Se construye con la misma biblioteca de secciones: es vidriera y prueba del sistema. [Propuesta]

### 6.2 Alta del plan genérico

Hay dos caminos y los dos existen. [Decidido]

**La clienta sola:**

1. Completa un formulario de varios pasos que pide **lo mínimo**: cómo se llama, cómo se llama
   la marca, a qué se dedica, qué colores le gustan. No pide logo ni fotos (es fricción); se le
   explica que los carga después. [Decidido]
2. Se le genera el sitio y lo ve en una vista previa, con **siluetas** en lugar de fotos y logo.
   [Decidido]
   - "Generar" es tomar el molde de su rubro, con textos de ejemplo ya escritos, y ponerle su
     nombre, su marca y la paleta más cercana a los colores que eligió. No se redactan textos
     con IA en el lanzamiento. [Propuesta]
3. Paga ahí mismo. [Decidido]
4. Recibe por correo los accesos y el manual. [Decidido]
5. Termina de configurar su sitio con un recorrido de "primeros pasos". [Decidido]

**Con Axs:** la persona contacta directo, Axs la da de alta con sus datos, fotos y logo, y le
envía un link de pago. [Decidido]

Los dos caminos usan el mismo mecanismo: Axs completa el mismo formulario en nombre de la
clienta, y el link de pago es la misma pantalla de vista previa con el botón de pagar. Los
cupones funcionan igual en los dos. [Propuesta]

**Pagar y publicar son momentos distintos:** al pagar recibe los accesos; el sitio sale al
público cuando ella lo publica. Las secciones que sigan con contenido de ejemplo se ocultan o se
le marcan para revisar. [Propuesta]

**Vistas previas sin pagar:** vencen a los pocos días y el formulario tiene un control
anti-bots, para que nadie llene el servidor de sitios. [Propuesta]

### 6.3 Alta del plan a medida

La persona completa un formulario breve, que sirve para que Axs tenga contexto antes de
contactarla. No hay vista previa ni pago automático: se conversa, se acuerda y se cobra el
anticipo. [Decidido]

## 7. Dominio

- Todo sitio nace en un subdominio de Axs, incluido en el plan. [Propuesta, necesaria para que
  la vista previa y el alta sean inmediatas]
- El dominio propio va **siempre a nombre de la clienta**. Axs le da una guía para conectarlo;
  que lo configure Axs es un extra. [Decidido]
- Si la clienta se va, se lleva su dominio. [Decidido]

## 8. Lo que no se hace ahora

**Hoja de ruta, sin fecha:**

- **Módulos pagos:** tienda virtual (rubros que venden), turnos (barberías), gestión de
  clientes, tarifas y cobros (creadoras de contenido) y eventos (sección 8.1). Cada uno es un
  producto entero; el primero se elige según lo que pidan las clientas reales. [Propuesta]
- **El primer módulo es la tienda virtual.** [Decidido, 2026-12-31] Se activa por sitio desde el
  panel de Axs y se suma a las secciones que muestran productos por su acción (sección 4), sin
  rehacerlas. El dueño elige desde su panel:
  - cómo recibe los pedidos: por WhatsApp, con pago en el sitio, o las dos (el cliente elige al
    final);
  - si controla stock;
  - cómo entrega: retiro en el local, envío en la ciudad con costo fijo, envío a todo el país con
    costo fijo o a coordinar;
  - variantes (talle, color) cuando las necesita;
  - códigos promocionales (porcentaje, monto fijo, envío gratis) y descuentos automáticos, con
    reglas de productos, compra mínima, fechas y cantidad de usos. Una promoción cargada se ve en
    la sección de promociones y se aplica sola en el carrito.
  - Los pedidos llegan a una bandeja en el panel y con un aviso. Con venta en línea el sitio
    muestra el botón de arrepentimiento.
  - Se construye por capas, cada una usable sola (sección 9). Cuánto cobra Axs por el módulo es un
    parámetro. [Abierto, a confirmar por Fabricio]
  - Primer paso chico para creadoras: bandeja en el panel con las propuestas que llegan por el
    formulario de contacto, y página de tarifas o media kit. [Propuesta]
- **Mercado Pago de la clienta** (que sus visitantes le paguen a ella): se posterga hasta que
  exista el primer módulo que cobre. Cuando se haga, la clienta vincula su cuenta ella misma
  desde una pantalla de "Integraciones", sin que Axs vea sus credenciales. [Decidido postergar]
  - La vinculación se hace con el botón "Conectar Mercado Pago" (autorización OAuth): la
    clienta inicia sesión en Mercado Pago y autoriza a la plataforma. No genera ni pega ningún
    token y nunca comparte su contraseña. La plataforma guarda en el servidor un permiso
    limitado que ella puede revocar desde su cuenta. [Propuesta, reemplaza la idea de explicarle
    cómo generar el token y dónde cargarlo]
- **Rubros más allá de los cuatro nombrados.**
- **Niveles de plan** (básico, pro). Se agregan solo si aparece demanda concreta.

### 8.1 Módulo de eventos

Para clientas que organizan eventos: dan de alta el evento con toda su información y la gente
compra o reserva su lugar desde el sitio. [Decidido que exista como módulo a futuro]

El caso que lo origina es una feria de emprendedores: se hace en predios o locales
gastronómicos, cada emprendedor paga por su stand y lo elige por número entre los disponibles,
y el público entra gratis. El módulo tiene que cubrir también eventos con entrada paga y eventos
sin lugares numerados pero con límite de personas. [Decidido]

**Cómo se cubre "cualquier variante":** un evento tiene uno o más **tipos de lugar**, y cada tipo
se define con tres datos. Todas las variantes salen de combinarlos. [Propuesta]

| Dato | Opciones |
|---|---|
| Para quién es | Público (entradas) o expositores (stands) |
| Cómo se cuenta | Numerado (cada lugar es único y se elige), por cupo (un total, sin lugar asignado) o sin límite |
| Precio | Pago, gratis con inscripción, o gratis sin inscripción |

Ejemplos:

- Feria de emprendedores: stands numerados y pagos para expositores; público sin límite y gratis
  sin inscripción.
- Taller con 30 lugares: público por cupo, pago.
- Charla gratuita con lugar limitado: público por cupo, gratis con inscripción.
- Cena con mesas: público numerado, pago.
- Varios precios en un mismo evento (preventa, general, stand chico y stand grande): son varios
  tipos de lugar, cada uno con su precio y su cantidad.

**Reglas que valen para todas las variantes:** [Propuesta]

- **Reserva temporal.** Al elegir un lugar queda apartado unos minutos mientras la persona paga.
  Si no paga, se libera solo. Es lo que impide vender dos veces el mismo stand.
- **El lugar se confirma cuando Mercado Pago avisa que el pago entró**, no cuando la persona
  vuelve al sitio.
- **Comprobante con código QR** por correo y lista de asistentes para controlar el ingreso.
- **El dinero va directo a la cuenta de Mercado Pago de la organizadora**, vinculada como se
  indica más arriba. Es el primer módulo que necesita esa vinculación.
- **Pago por transferencia:** el lugar queda "pendiente" hasta que la organizadora lo confirma a
  mano, con un plazo.

**Propio de los stands:** [Propuesta]

- El emprendedor completa los datos de su emprendimiento (nombre, rubro, redes).
- La organizadora puede pedir **aprobar al expositor antes de que pague**, para cuidar la mezcla
  de rubros de la feria.
- La página del evento puede mostrar sola la lista de emprendimientos confirmados.
- Mapa de stands: primero una lista numerada (libre, reservado, ocupado) junto a la imagen del
  plano que sube la organizadora, porque el lugar cambia en cada evento. El mapa interactivo
  queda para después.

**Sin decidir:** [Abierto, se define al diseñar el módulo]

- Si el módulo es para cualquier rubro o nace un rubro "organizadoras de eventos" con su molde.
- Si Axs cobra el módulo solo por mes o además retiene una comisión por venta. Mercado Pago
  permite retenerla en el mismo pago; hay que confirmar que la cuenta de Axs esté habilitada.
- Política de cancelación y devolución de cada evento, y qué pasa si el evento se suspende.
  Vender entradas tiene obligaciones hacia el comprador: confirmar con un contador.
- Lista de espera, entradas con horario y validación del QR con el celular en la puerta.

**Lo que haría de esto un fracaso aunque funcione:**

- Que una clienta pueda dejar su sitio feo con las herramientas del panel.
- Que el plan a medida tenga menos poder de edición que el genérico.
- Que Axs vea o guarde en claro credenciales de pago de una clienta.
- Que un perfil o un permiso deje ver o tocar datos de otra clienta.
- Que el dominio de la marca de una clienta quede a nombre de Axs.
- Que un sitio salga al público con contenido de ejemplo a nombre de la clienta.

## 9. Proyectos y orden

**Decisión:** se construye el producto completo y se publica recién cuando esté todo. No hay
apuro por vender. [Decidido]

| # | Proyecto | Qué entrega |
|---|---|---|
| 1 | Tests del CMS | La suite que hoy falta, para poder trabajar con test primero. Es la red para cambiar el sistema de roles sin romper el aislamiento. |
| 2 | Perfiles y permisos | El motor de la sección 3.1 en lugar de los dos roles fijos, con los perfiles iniciales y su pantalla en el panel de Axs. |
| 3 | Biblioteca de secciones | Secciones con variantes, orden, paletas y estilo de animación; borrador, vista previa y publicación; el sitio de Sabrina rehecho encima con su diseño. |
| 4 | Molde de marca personal | Catálogo de secciones del rubro, siluetas, límite de lugares. |
| 4b | Molde de perfumerías | Catálogo, destacados y promociones, y el sitio de demostración que necesitan las secciones de lujo (sección 2.4). |
| 5 | Suscripciones y cobros | Planes, extras, cupones, cobro automático y por transferencia, secuencia de impago, reportes, panel de Axs. |
| 6 | Alta con vista previa | Formulario, sitio generado, pago, accesos por correo, primeros pasos, alta hecha por Axs. |
| 7 | Sitio de Axs | Vidriera con planes y embudo. |
| 8 | Publicación | Deploy de producción, subdominios por sitio, dominios propios. Continúa `2026-11-chore-deploy-docker`, que queda en pausa hasta entonces. |
| 9 | Molde de comercios | Rubro, molde, plantilla y productos de ejemplo; el producto sin datos de perfume; el alta y el sitio de Axs con comercios. |
| 10 | Tienda, capa 1 | Carrito, pedido por WhatsApp, formas de entrega y bandeja de pedidos. |
| 11 | Tienda, capa 2 | Códigos promocionales y descuentos. |
| 12 | Tienda, capa 3 | Pago en el sitio con el Mercado Pago del negocio, y arrepentimiento. |
| 13 | Tienda, capa 4 | Stock y variantes. |

El molde de perfumerías (4b) va después del de marca personal. [Decidido, 2026-12-13] Si
restaurantes o barberías entran en el lanzamiento, sus moldes van después del 4b.

Los proyectos 9 a 13 se suman el 2026-12-31 en ese orden y van antes de la publicación (8),
porque se publica cuando esté todo. Decants estrena cada capa de la tienda. [Decidido el orden,
2026-12-31; que vayan antes del 8, a confirmar por Fabricio]

### Enfoques considerados

**Sobre el orden:**

- *Producto completo primero* (elegido): cuando se sale a vender está todo automático. A cambio,
  pasan meses sin ingresos y el cobro automático y el alta sola se construyen sin saber todavía
  si el genérico se vende.
- *Vender a mano primero* (descartado por Fabricio): publicar antes, vender dando de alta a mano
  y cobrando por link o transferencia, y automatizar cuando haya clientas. Llega antes a la
  primera venta, pero con trabajo manual al principio. Se descartó porque no hay apuro.

**Sobre los permisos:**

- *Un solo motor, construido antes de la biblioteca* (elegido): todo lo que viene después nace
  usando permisos y no hay que rehacerlo. A cambio, se construye antes de que Axs tenga equipo
  o las clientas tengan módulos donde delegar.
- *Roles fijos ahora y permisos después* (descartado): más rápido hoy, pero obliga a reescribir
  las comprobaciones de todos los proyectos ya hechos.
- *Un sistema de permisos por módulo* (descartado): cada módulo resolvería lo mismo a su manera.

**Sobre los rubros:**

- *Un molde por rubro, con núcleo compartido* (elegido): cada sitio se ve pensado para su rubro.
- *Un solo molde para todos* (descartado): se construye una vez, pero los sitios se parecen y lo
  propio de cada rubro no entra.

**Sobre el formulario de alta:**

- *Pedir lo mínimo* (elegido): menos abandono; la vista previa usa siluetas.
- *Pedir todo* (descartado): la vista previa sale con contenido real, pero el formulario es
  largo.

## 10. Qué queda para el diseño de cada proyecto

Decisiones técnicas que este documento no toma:

- Cómo se modelan las secciones en Payload. El ADR-002 eligió un global fijo de 13 bloques y
  descartó el modelo genérico de `docs/esquema.sql` (`tipos_seccion` + `secciones`); el proyecto
  3 tiene que reemplazar esa decisión con un ADR nuevo.
- Si los sitios genéricos son una sola aplicación para todas las clientas o una por sitio, y
  cómo conviven con los sitios a medida.
- Cómo se implementan borrador, vista previa y versiones.
- Cómo se guardan y se sirven los videos y las secuencias de las secciones de lujo. Hoy el CMS
  solo acepta imágenes de hasta 10 MB, y esa lista de formatos es la única barrera contra
  archivos no válidos: ampliarla se hace con cuidado. Como esas secciones las arma Axs, el
  material lo puede subir solo Axs.
- Cómo se declara la lista de permisos en el código, cómo se comprueba en Payload (colecciones,
  campos y vistas del panel) y cómo se migran los usuarios actuales a perfiles.
- Dónde viven los parámetros y quién puede cambiarlos. Los cambios de parámetros sensibles
  (precios, plazos) tienen que quedar registrados: quién, cuándo y qué valor había.
- Cómo se cobra la suscripción con Mercado Pago y cómo se aplican los cupones.
- El modelo de datos de suscripciones, pagos y extras. Las tablas `suscripciones`,
  `mantenimientos` y `pagos` de `docs/esquema.sql` responden al modelo anterior (cuota con un
  cambio estructural incluido) y hay que revisarlas.
- Qué reglas de `docs/anti-ia-principios.md` valen para todos los sitios y cuáles son solo de
  Sabrina. Ese documento se escribió para su marca: la paleta rosa y marrón, la tipografía
  (Cormorant Garamond + Mulish) y la calibración de motion son de ella. Las reglas generales
  (un solo acento, sin etiquetas sobre fotos, motion sutil, copy) son las que este documento
  toma como límites del panel. El proyecto 3 tiene que separarlas.
- Cómo se generan los subdominios y se conectan los dominios propios. La vista previa (proyecto
  6) y la página de "sitio no disponible" (proyecto 5) necesitan distinguir un sitio de otro
  antes del proyecto 8: conviene resolver ese ruteo temprano y dejar el DNS real para el final.

**Restricciones que siguen valiendo:** el stack cerrado y las reglas anti-IA del `CLAUDE.md`, el
aislamiento entre clientas, que el contenido visible llegue siempre desde el CMS, y los
expedientes forge como forma de trabajo.

**Documentos actualizados al aprobar este (2026-11-25):** el principio rector y la lista de
documentos fuente del `CLAUDE.md`, una nota en el PRD que remite acá, y el roadmap de
`docs/arquitectura/overview.md`.
