# Diseño: alta con vista previa

**Estado:** diseño y plan escritos el 2026-12-20, sin implementar.
**Proyecto:** 6 del orden de `docs/modelo-de-negocio.md` (sección 9): "Formulario, sitio generado, pago, accesos por correo,
primeros pasos, alta hecha por Axs."
**Parte de:** los moldes de los proyectos 4 y 4b (`2027-01-feat-molde-marca-personal/` y `2027-01-feat-molde-perfumerias/`: la
plantilla, `llenarConLaPlantilla`, las siluetas, las reglas de publicación, la aplicación genérica y su vista previa), el panel por
espacios (`2026-12-feat-panel-espacios/`: la contraseña provisoria, `exigirVista`, el menú) y el proyecto 5
(`2027-01-feat-suscripciones-y-cobros/`, sección 19 de su diseño: `cotizar`, `iniciarSuscripcion`, `alSuceder`,
`servicioDisponible`). Este documento no los repite: los nombra.
**Lo comparte con:** el proyecto 7 (sitio de Axs), que se diseña en paralelo. La frontera está en la sección 14.

Marcas: **[Decidido]** lo decidió Fabricio (casi siempre en el modelo de negocio). **[Decidido por Axs el 2026-12-20, a confirmar
por Fabricio]** decisión de producto delegada ese día; la razón y lo que cuesta si está mal están en `decisiones.md`.
**[Propuesta]** decisión técnica de este diseño.

"Cliente" es quien contrata el sitio, como dicen los textos del panel; en el código el campo sigue siendo `clienta`. La persona
dueña del espacio del cliente tiene el perfil «Titular».

---

## 1. Qué se construye y por qué

El modelo pide dos caminos para el plan genérico y los dos existen [Decidido, sección 6.2]: la persona sola (formulario mínimo,
sitio generado con siluetas, paga ahí mismo, recibe los accesos y el manual por correo, termina con "primeros pasos") y con Axs
(Axs la da de alta y le manda un link de pago, que es "la misma pantalla de vista previa con el botón de pagar"). El plan a medida
tiene un formulario breve, sin vista previa ni pago (sección 6.3).

**Qué significa "logrado":**

- Una persona entra a `/alta?plan=generico&rubro=perfumes`, contesta cuatro preguntas y en menos de un minuto ve su sitio con
  su nombre, su marca, una paleta cercana a los colores que eligió y siluetas en lugar de fotos.
- Paga desde la misma pantalla (débito automático o transferencia, con cupón) y, cuando el pago entra, le llega un correo con su
  usuario, una contraseña provisoria y el enlace al panel.
- Entra al panel y «Primeros pasos» le dice qué le falta para publicar (textos de ejemplo, fotos, productos de ejemplo, lugares),
  con un enlace a cada parte del editor.
- Axs da de alta a un cliente desde su panel con el mismo mecanismo, carga fotos y logo, y le manda el enlace.
- Un bot que llena el formulario no deja ningún sitio en la base; las vistas previas que nadie paga desaparecen solas.

**Qué sería un fracaso aunque funcione:** que alguien vea la vista previa de otro; que un pago no termine en accesos; que se cree
dos veces la cuenta o el débito de la misma persona; que la limpieza borre un sitio pagado; que un bot llene el servidor de
sitios; que un sitio salga al público con contenido de ejemplo (lo impiden las reglas del proyecto 4 y `servicioDisponible` del
5); que el formulario pida tanto que nadie llegue a la vista previa.

## 2. Piezas y dónde vive cada una

| Pieza | Qué es | Dónde vive |
|---|---|---|
| Contrato del alta | claves, colores, esquemas de cada respuesta, funciones puras compartidas | `packages/cms-client/src/alta.ts` (y `@axs/cms-client/claves` para lo que no lleva Zod) |
| Dominio del alta | paleta más cercana, dirección del sitio, generación por molde, desafío, token de la vista | `apps/cms/src/altas/dominio/` (funciones puras) |
| Servicios | crear, pagar, entregar accesos, vencer, acciones del panel | `apps/cms/src/altas/servicios/` |
| Colección | `altas` | `apps/cms/src/collections/Altas.ts` |
| Permisos | `altas.ver`, `altas.administrar` | `apps/cms/src/permisos/modulos/altas.ts` |
| Parámetros | grupo `altas` del global `parametros` | `apps/cms/src/globals/Parametros.ts` |
| Rutas | lo público del alta y las acciones del panel | `apps/cms/src/app/api/altas/` |
| Comando | `altas:avanzar` (vencer, reintentar accesos, olvidar consultas) | `apps/cms/src/scripts/altas/` |
| Panel | «Altas» en el espacio Axs; «Primeros pasos» en el del cliente | `apps/cms/src/panel/vistas/` |
| Vista previa del alta | la ruta que dibuja el borrador dentro del marco | `sites/genericos/app/(vista-previa)/s/[slug]/vista-previa/alta/` |
| Sitio de Axs | la aplicación, su marco común y el recorrido `/alta/**` | `sites/axs/` (paquete `@axs/sitio-axs`) |

## 3. Los tres caminos

```
Sola, genérico     /alta ─► preguntas ─► POST /api/altas ─► /alta/abrir/<clave> ─► /alta/<clave> (vista + pago)
                                                                                        │
                                                   Mercado Pago o transferencia ◄───────┘
                                                                │
                          suscripcionActivada (proyecto 5) ─► entregarAccesos ─► correo ─► panel ─► Primeros pasos
                                                                │
                                                      /alta/listo/<referencia> espera y lo dice

Con Axs, genérico  panel «Altas» ─► «Nueva alta» ─► mismo crearAlta (origen axs) ─► Axs carga fotos ─► enlace /alta/abrir/<clave>
                                                                                   ─► (igual que arriba desde la vista + pago)

A medida           /alta?plan=aMedida ─► formulario breve ─► POST /api/altas/consultas ─► correo a Axs ─► se conversa
```

Los dos caminos del genérico usan la misma función (`crearAlta`), la misma pantalla de vista previa y pago, el mismo cobro del
proyecto 5 y la misma entrega de accesos; los cupones funcionan igual. [Decidido el mecanismo común, modelo 6.2; Propuesta la
forma]

## 4. El contrato de `/alta` (frontera con el proyecto 7)

### La ruta

`GET /alta` del sitio de Axs. Acepta cuatro parámetros de consulta; todo otro nombre se ignora. Los valores son las claves del
código, con mayúsculas y minúsculas exactas:

| Parámetro | Valores | Para qué |
|---|---|---|
| `plan` | `generico`, `aMedida` (`CLAVES_DE_PLAN` del proyecto 5) | qué formulario se muestra |
| `rubro` | una clave de `CLAVES_DE_MOLDE_GENERICO` (`marcaPersonal`, `perfumes`) que además esté en el parámetro `altas.rubrosAbiertos` | salta la pregunta del rubro; solo con el plan genérico |
| `periodicidad` | `mensual`, `anual` (`PERIODICIDADES` del 5) | la deja elegida en la pantalla de pago |
| `cupon` | de 4 a 20 letras o números | lo deja escrito en la pantalla de pago, donde se valida con `cotizar` |

**Validación** (`leerParametrosDelAlta(consulta, rubrosAbiertos)`, pura, en `cms-client`):

- Un valor que no es una de las claves, un parámetro repetido (`rubro=a&rubro=b`), un `rubro` que existe pero no está abierto,
  un `rubro` con `plan=aMedida` y un `cupon` con otra forma son **inválidos**.
- Sin `plan` y con un `rubro` válido, el plan es `generico`.
- **Si hay algún valor inválido**, la página responde con una redirección 307 a la misma ruta con solo los parámetros válidos, en
  el orden `plan`, `rubro`, `periodicidad`, `cupon` (`direccionDelAlta`). Nunca 404 ni 500: un enlace roto de una publicidad no
  pierde a la persona, que sigue con la pregunta que falte. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D2)
- Sin `plan` ni `rubro`, la primera pregunta es el plan (nombres, descripciones y precios de `obtenerPrecios` del 5).
- Con el alta sola cerrada (`altas.altaSolaAbierta` apagado) o al tope de vistas previas (sección 7), `plan=generico` muestra el
  formulario de consulta (el mismo del a medida, con el plan anotado). [Decidido por Axs el 2026-12-20, a confirmar por Fabricio]
  (D27)
- La respuesta es 200 con el formulario; si el CMS no responde, 503 con un texto de la aplicación y «Probar de nuevo».

**Para armar los enlaces** el proyecto 7 usa `direccionDelAlta({ plan?, rubro?, periodicidad?, cupon? }): string` de
`sites/axs/lib/alta/direccion.ts`, tipada con las mismas claves: un enlace a un rubro que no existe no compila. Para saber qué
rubros mostrar, `obtenerOpcionesDelAlta()` (sección 15) dice cuáles están abiertos. Un test fija que `leerParametrosDelAlta` de
`direccionDelAlta(x)` devuelve `x`.

### Las subrutas

Todas son del proyecto 6; el 7 no suma páginas bajo `/alta`.

| Ruta | Qué es |
|---|---|
| `/alta` | las preguntas (genérico) o el formulario breve (a medida o consulta) |
| `/alta/abrir/<clave>` | manejador de ruta: guarda la clave en la cookie `axs_alta` y redirige con 303 a `/alta/<clave>`, conservando `periodicidad` y `cupon`. Es el enlace que manda Axs |
| `/alta/<clave>` | la vista previa con el pago al costado (sección 9) |
| `/alta/listo/<referencia>` | la vuelta del pago: espera y dice qué pasó (sección 9) |
| `/alta/condiciones` | el texto de las condiciones, del parámetro `altas.condiciones` |

Una `clave` tiene 43 caracteres de base64url y una `referencia` 24 de base 32 en minúsculas: otra forma da la página «Este enlace
venció o no existe.» con 404 sin preguntarle al CMS. Una clave que el CMS no reconoce, vencida o de un alta pagada hace lo mismo
(el mismo texto, sin decir cuál). Todo `/alta/**` salvo `/alta` lleva `noindex` y `Referrer-Policy: no-referrer`, y el servidor no
escribe esas direcciones en su registro (como `/vista-previa` en la aplicación genérica). [Propuesta] (D9)

Con la cookie `axs_alta` viva, `/alta` muestra arriba «Tenés una vista previa sin terminar.» con el enlace para seguir.

## 5. Las preguntas y el sitio generado

### Lo que se pregunta

Lo mínimo del modelo: "cómo se llama, cómo se llama la marca, a qué se dedica, qué colores le gustan" [Decidido]. Cuatro pasos,
uno por pantalla, con una barra de avance y el nombre del paso (sin numeritos grandes):

1. **¿A qué te dedicás?** Los rubros abiertos, con su etiqueta del molde y una línea de ayuda. Se salta con `rubro`.
2. **¿Cómo te llamás?** De 2 a 30 caracteres.
3. **¿Cómo se llama tu marca?** De 2 a 30 caracteres; en marca personal, «Uso mi nombre» la deja igual al nombre.
4. **¿Qué colores te gustan?** Hasta tres de nueve muestras (`OPCIONES_DE_COLOR`: rosa, rojo, naranja, amarillo, verde, celeste,
   azul, violeta y gris) y «Me gusta con fondo oscuro». Se puede no elegir ninguno.

El correo no se pide acá: se pide en la pantalla de pago, después de ver el sitio. Ni logo ni fotos: se explica que se cargan
desde el panel. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D3)

### Generar

"Generar es tomar el molde de su rubro, con textos de ejemplo ya escritos, y ponerle su nombre, su marca y la paleta más cercana
a los colores que eligió. No se redactan textos con IA." [Decidido, modelo 6.2, sobre la Propuesta]. Se hace con lo que dejó el
proyecto 4, sin cambiarlo:

- **Nombre y marca por molde.** Las plantillas usan `{nombre}` (el nombre del sitio, hasta 30) y `{marca}`. En marca personal
  `{nombre}` es la persona ("Hola, soy {nombre}."); en perfumes es el negocio ("{nombre} vende perfumes"). `generacionPara:
  Record<ClaveMoldeGenerico, (r: { nombre; marca }) => { nombreDelSitio; generacion: GeneracionDelSitio }>` lo decide por molde:
  marca personal da `nombreDelSitio = nombre`, perfumes da `nombreDelSitio = marca`. Es un `Record`: un molde genérico nuevo no
  compila sin su entrada. El nombre de la persona se guarda en el alta para el correo y la cuenta. [Propuesta] (D4)
- **La paleta más cercana** (`paletaMasCercana(molde, colores, prefiereOscuro)`, pura, en `cms-client`): con «fondo oscuro», se
  elige entre las paletas oscuras del molde (cada molde tiene al menos una, decisión de Fabricio del 2026-12-20); si no, entre las
  claras. De ellas, la de menor distancia en OKLab entre su `acento` y el color elegido más cercano. Sin colores, la primera del
  grupo. Empate, la que va primero en el molde. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D5)
- **La dirección del sitio** (`direccionDesdeMarca(marca, tomada)`): la marca sin tildes, en minúsculas, con guiones en lugar de
  lo que no es letra o número, de hasta 40 caracteres; si es un slug reservado (`esSlugReservado`) se le suma `-sitio`; si ya
  existe, `-2`, `-3`, hasta `-50`, y después cuatro caracteres al azar. Cumple la regla de etiqueta DNS del proyecto 4. La persona
  la ve en la vista previa y no la elige. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D7)
- **En una transacción, como actor de sistema** (`crearAlta`): crea el cliente (`nombre` = marca, `slug`, `estaActiva: true`), el
  sitio en borrador (`draft: true`, `molde`, `clienta`, el nombre del sitio, `paleta`, `generacion`; el hook
  `llenarConLaPlantilla` lo llena y, en perfumes, crea los productos de ejemplo) y la fila de `altas`. Si algo falla, no queda
  nada. Con la plantilla, el sitio no se puede publicar mientras tenga ejemplo (proyecto 4), y sin suscripción no sale al público
  aunque se publique (D33 del 5).

### En la vista previa se puede cambiar la paleta

Las paletas del molde aparecen como muestras al costado de la vista; tocar una cambia la `paleta` del borrador (`POST
/api/altas/<clave>/paleta`, solo claves del molde) y recarga la vista. Nada más se edita antes de pagar: textos, secciones y fotos
se cambian desde el panel. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D6)

## 6. La colección `altas`

Una fila por alta o consulta. No va en `clientas`: una consulta no tiene cliente, y lo que se guarda del formulario (correo,
huella de la dirección) se borra cuando vence sin tocar al cliente. [Propuesta] (D8)

| Campo | Qué |
|---|---|
| `referencia` | 24 caracteres al azar en base 32, único (`nuevaReferencia` del 5): el identificador público, el de `/alta/listo/` |
| `huellaDeLaClave` | HMAC-SHA256 de la clave con una clave derivada del secreto (etiqueta `alta-clave`), única; la clave no se guarda |
| `huellaDelDesafio` | SHA-256 del desafío que se usó, única: un desafío vale una vez (sección 7) |
| `origen` | `sola` o `axs` |
| `plan` | `generico` o `aMedida` |
| `estado` | `vistaPrevia`, `pagando`, `pagada`, `vencida`, `descartada` (genérico); `consulta`, `contactada`, `descartada` (consultas) |
| `rubro` | clave del molde (genérico) |
| `rubroLibre` | texto de hasta 60 (consultas) |
| `nombre`, `marca`, `colores`, `prefiereOscuro` | lo que contestó |
| `correo`, `whatsapp`, `mensaje` | el correo, en minúsculas; el WhatsApp y el mensaje (hasta 1000), solo en consultas y en el alta de Axs |
| `clienta`, `sitio`, `suscripcion` | relaciones (nulas en una consulta) |
| `venceEl` | hasta cuándo vale la vista previa; nula en las de Axs |
| `condiciones` | grupo: `aceptadasEn`, `version` |
| `accesos` | grupo: `envio` (`pendiente`, `enviado`, `fallido`, `correoEnUso`), `entregadosEn`, `persona`, `intentos` |
| `huellaDeLaDireccion` | HMAC de la dirección IP (etiqueta `alta-direccion`), para el límite diario; se borra al vencer |
| `creadaPor` | la persona de Axs, en el origen `axs` |
| `historial` | lista de solo agregar: `{ en, de, a, porque, quien }` |

- La leen solo las personas con `altas.ver`, que es de plataforma: ningún cliente la ve, tampoco la suya (lo que necesita lo ve en
  su panel). Nadie la escribe por REST: solo los servicios, como sistema, y las acciones del panel, que pasan por ellos y dejan su
  entrada en el historial. Nadie la borra salvo `altas:avanzar` (consultas viejas). `lockDocuments: false`, `disableBulkEdit`,
  `disableBulkDelete`, y su clasificación en `reglas-de-aislamiento.test.ts` como colección de plataforma. [Propuesta]
- Las transiciones válidas viven en `TRANSICIONES_DEL_ALTA` (dominio puro); un servicio que pide otra lanza.

## 7. Contra los bots y el abuso

El modelo pide que "el formulario tiene un control anti-bots, para que nadie llene el servidor de sitios" [Propuesta del modelo]
y este pedido, que sea sin rastreadores de terceros. Ningún CAPTCHA externo ni dependencia nueva: cinco barreras propias, todas
en el servidor. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio: sin terceros; Propuesta: el mecanismo] (D11, D12)

1. **Prueba de trabajo.** `GET /api/altas/desafio` da un desafío firmado (`base64url({ sal, emitido })` y su HMAC con la etiqueta
   `alta-desafio`) y la dificultad (16 bits). El navegador busca, en un Web Worker y mientras la persona contesta, un número tal
   que `SHA-256(desafio + ":" + numero)` empiece con 16 bits en cero (unas 65.000 cuentas con Web Crypto: un segundo en una
   computadora, unos pocos en un celular viejo). Si la persona termina antes, el botón dice «Un momento…» hasta que esté.
2. **Tiempo.** El desafío vale entre 3 segundos y 2 horas después de emitido. Una persona no contesta cuatro preguntas en menos.
3. **Un solo uso.** La huella del desafío se guarda en el alta con índice único: reusar una solución da el rechazo.
4. **Trampa.** Un campo `sitioWeb` oculto a la vista y a los lectores de pantalla (`aria-hidden`, fuera del orden del teclado);
   con algo escrito, rechazo.
5. **Límites.** Por dirección: 5 pedidos por minuto (`consultarRateLimit` con tope, del 5) y `altas.altasPorDireccionPorDia`
   (5) altas en 24 horas, contadas por la huella. En total: `altas.vistasPreviasAbiertasMaximas` (300) vistas previas sin pagar
   vivas; al llegar, el formulario pasa a consulta y Axs recibe un correo una vez por día.

Cualquier rechazo de 1 a 4 responde 400 con el mismo mensaje, `No pudimos crear tu vista previa. Probá de nuevo en un rato.`, y no
escribe nada; el límite responde 429 con `Retry-After`. Las constantes de la prueba de trabajo (dificultad, ventana) son seguridad
y viven en el código; los topes son negocio y son parámetros. El alta hecha por Axs no pasa por estas barreras: la pide una
persona con sesión y permiso.

Las consultas (a medida o con el alta cerrada) tienen las mismas barreras 1 a 4, 3 por minuto y
`altas.consultasPorDireccionPorDia` (5).

## 8. La vista previa del alta

La vista la dibuja **la aplicación genérica**, la misma que va a servir el sitio, dentro de un marco (`iframe`) en la página del
alta. Así se ve con la tipografía, la paleta, la cabecera y el pie del molde sin duplicar nada en el sitio de Axs. [Propuesta] (D14)

- **Un token propio.** El de la vista previa del panel lleva una persona y se decide con sus permisos; la persona del alta todavía
  no existe. `firmarTokenDelAlta({ alta, sitio }, secreto, ahora)` firma `{ alta, sitio, vence }` con la etiqueta
  `alta-vista-previa`, por 30 minutos, con la misma forma que `secciones/vistaPrevia/token.ts`. Un token de la vista previa del
  panel no vale como del alta ni al revés (las etiquetas son distintas); un test lo fija.
- **La dirección** la arma el CMS en el resumen del alta: `<base de la vista previa de los genéricos>/vista-previa/alta?token=...`,
  con la misma variable `URL_BASE_DE_VISTA_PREVIA_GENERICOS` y su `{slug}` (proyecto 4, sección 11).
- **En la aplicación genérica**, `/vista-previa/alta` (reescrita a `/s/<slug>/vista-previa/alta` por el proxy, en el grupo de la
  vista previa, que no le pide nada al CMS en su layout) pide `GET /api/altas/vista-previa?slug=<slug del host>` con el token en la
  cabecera `X-Token-Del-Alta`, y dibuja el borrador con el `Renderizador`, sin cookie ni modo borrador. `Cache-Control: no-store`,
  `noindex`, `Referrer-Policy: no-referrer`. Solo la puede enmarcar el sitio de Axs: `frame-ancestors` con
  `URL_DEL_SITIO_DE_AXS`, puesto por el proxy como el de la vista al costado. Un token que no vale da la página de
  `/vista-previa/no-disponible` que ya existe.
- **En el CMS**, la ruta comprueba el token, que el alta esté en `vistaPrevia` o `pagando` y vigente, que el sitio sea el del
  alta y que el cliente tenga el `slug` del host; si no, 404 con un cuerpo fijo. Arma el contenido con la misma función que la
  vista previa del panel (`armarVistaPrevia` de `leerBorrador.ts`, que se exporta por una función nueva,
  `leerVistaPreviaDelAlta(payload, sitioId, ahora)`), como sistema y con `avisos` vacío: a la persona no se le muestra "falta la
  foto"; la pantalla de pago le explica que las fotos van después.
- **Los enlaces de la vista no salen de la página.** El botón de WhatsApp de ejemplo lleva a un número que no existe y un enlace
  externo dentro del marco no carga. Un componente de la ruta, `SinSalir`, cancela el clic de todo enlace que no sea un ancla de la
  misma página. No cambia ninguna sección de la biblioteca. [Propuesta] (D15)

## 9. El pago

### La pantalla `/alta/<clave>`

En la computadora, la vista ocupa la mayor parte y el pago va al costado, fijo; en el celular, la vista ocupa la pantalla y abajo
queda una franja con el precio y «Pagar», que abre el pago encima. Lo que tiene el pago:

- La dirección del sitio y una línea: «Las fotos y el logo los cargás después, desde tu panel.»
- Las paletas del molde (sección 5).
- **Periodicidad:** mensual o anual, con los montos de `obtenerPrecios` (el anual dice cuánto ahorra).
- **Cupón:** un campo que llama a `cotizar` del 5 al salir del campo; muestra el total del primer período y el de los siguientes, o
  el mensaje de un cupón que no vale.
- **Medio:** «Tarjeta o Mercado Pago» (débito automático) y, si hay `datosDeTransferencia`, «Transferencia».
- **Correo:** «Te mandamos los accesos acá». En el alta de Axs viene escrito y se puede cambiar.
- **Condiciones:** «Leí y acepto las condiciones» con el enlace a `/alta/condiciones`. Sin aceptarlas no se paga.
- El monto que se ve sale siempre de `cotizar`; el que se cobra, de `iniciarSuscripcion`. El navegador nunca manda un monto.

### `POST /api/altas/<clave>/pagar`

Cuerpo `{ periodicidad, medio, codigoDeCupon?, correo, aceptaLasCondiciones: true, versionDeLasCondiciones }`, con Zod:

1. El alta en `vistaPrevia` o `pagando` y vigente; si no, 404 con el cuerpo de siempre. Una ya pagada responde `Esta vista previa
   ya está pagada. Te mandamos los accesos por correo.`
2. La versión de las condiciones es la de hoy (`version` = los primeros 12 caracteres hexadecimales del SHA-256 del texto); si no,
   `Las condiciones cambiaron. Leelas de nuevo antes de pagar.`
3. Guarda el correo y las condiciones, y llama, como actor de sistema, `iniciarSuscripcion(req, { clientaId, plan: "generico",
   periodicidad, medio, codigoDeCupon, correoDelPagador: correo, urlDeRetorno: "<URL_DEL_SITIO_DE_AXS>/alta/listo/<referencia>" })`.
   Es idempotente (proyecto 5, sección 8.1): pedirlo dos veces devuelve el mismo link.
4. Pasa el alta a `pagando`, guarda la `suscripcion` y extiende `venceEl` hasta al menos `horasDeUnLinkDePago` (parámetro del 5)
   desde ahora, así la vista previa no vence antes que su link. [Propuesta] (D37)
5. Devuelve `{ medio: "automatico", urlDePago }` (la pantalla lleva a Mercado Pago) o `{ medio: "transferencia",
   datosDeTransferencia, monto, venceEl }` (la pantalla los muestra con «Ya transferí»).

### Transferencia

Los datos de Axs, el monto y hasta cuándo; «Ya transferí» abre un campo de hasta 300 caracteres («desde qué banco y a qué hora») y
manda `POST /api/altas/<clave>/transferencia`, que llama `informarTransferencia` del 5 como sistema (brecha B1, sección 19). Una
sola vez por cobro: después la pantalla dice «Ya nos avisaste. Axs la confirma en el día hábil y te llegan los accesos por
correo.» Los accesos llegan cuando Axs confirma, no cuando la persona informa: "solo una persona de Axs mueve dinero" (5, 8.3).
[Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D19)

### La vuelta: `/alta/listo/<referencia>`

Mercado Pago vuelve acá. La página pregunta `GET /api/altas/estado/<referencia>` cada 3 segundos durante dos minutos y después
cada 15, y nunca da por pagado lo que dice la dirección de vuelta (como el 5, sección 11). Respuesta, sin otro dato:

`{ estado: "esperandoPago" | "esperandoTransferencia" | "rechazado" | "pagado" | "accesosEnviados" | "vencido", correoOculto:
string | null }`

`pagado` sale de `servicioDisponible` del 5; `accesosEnviados`, de `accesos.envio`. `correoOculto` es la primera letra, asteriscos
y el dominio (`a***@gmail.com`), para que la persona vea a dónde van los accesos sin que la referencia revele el correo. Con
`rechazado`, la página ofrece volver a la vista previa con la clave que guardó la cookie.

## 10. Los accesos por correo

Lo escucha el alta: `alSuceder` del 5 con `suscripcionActivada` y `primeraVez: true`. El oyente busca el alta de esa
suscripción; sin alta (un cliente que Axs dio de alta de otra forma), no hace nada.

`entregarAccesos(req, altaId, deps)`, idempotente, con el candado del 5 sobre la referencia del alta (`conCandado`):

1. Con `accesos.entregadosEn` escrito, no hace nada.
2. Pasa el alta a `pagada`.
3. Busca una persona con ese correo. **Si existe**, no la toca: `accesos.envio = correoEnUso` y Axs lo resuelve a mano desde
   «Altas» (sumarla al cliente o cambiar el correo y reenviar). Darle a una cuenta que ya existe el acceso a un cliente nuevo por
   un formulario público es una puerta que no se abre sola. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D21)
4. Si no, crea la persona como sistema: el correo, el nombre del alta, `tipo: clienta`, el cliente y el perfil Titular, con una
   contraseña al azar que nadie ve. Le pone una provisoria con `aplicarClaveProvisoria` (panel por espacios), que suma un
   argumento opcional de horas para usar `altas.horasDeLaClaveDeLosAccesos` (72) en lugar de `horasDeClaveProvisoria` (24): un
   correo se lee más tarde que una provisoria dictada por teléfono. Guarda `persona`, `entregadosEn` y `envio: pendiente`. Confirma.
5. Fuera de la transacción, manda el correo `accesos` (parámetro) por el puerto `Correo` del 5: el panel, el usuario, la
   provisoria, hasta cuándo vale y el enlace a «Primeros pasos». `envio` pasa a `enviado` o `fallido`. La provisoria no se guarda
   en ningún lado.
6. Manda a `correoDeAvisosDeAxs` (parámetro del 5) el correo `altaPagada`.

La persona entra, el panel le pide su contraseña nueva (el mecanismo de siempre) y su inicio le muestra «Primeros pasos». Si la
provisoria venció, «¿Olvidaste tu contraseña?» o Axs con «Reenviar accesos», que genera otra (la anterior deja de valer) y la
manda. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D20)

**Nada se pierde:** si el oyente falla (queda en el log, regla del 5), `altas:avanzar` reintenta cada alta `pagada` sin
`entregadosEn`, y el panel de Axs la muestra con «Reenviar accesos». [Propuesta] (D22)

## 11. Primeros pasos

El manual del modelo ("recibe por correo los accesos y el manual") es la pantalla **«Primeros pasos»** del panel
(`/admin/primeros-pasos`, espacio del cliente, con `sitio.editar`): una lista de lo que falta, cada paso con una explicación corta y
el enlace a la parte del editor que lo resuelve. No hay un PDF aparte que se desactualice. [Decidido por Axs el 2026-12-20, a
confirmar por Fabricio] (D23)

`pasosDelSitio(incumplimientos, sitio, molde) → Paso[]`, pura, agrupa lo que ya calculan las reglas de publicación del proyecto 4
(con el contexto que arma el CMS para la vista previa):

| Paso | Hecho cuando | Abre |
|---|---|---|
| Cambiá los textos de ejemplo | ningún texto de ejemplo en las secciones visibles | la pestaña «Secciones» |
| Revisá tus datos de contacto y buscadores | ningún texto de ejemplo en los ajustes | la parte del editor que nombra el aviso |
| Subí tus fotos | ninguna foto faltante | «Secciones» |
| Cambiá los productos de ejemplo (perfumes) | ningún producto de ejemplo activo | «Productos» |
| Elegí qué secciones se ven | no se pasa de sus lugares | «Secciones» |
| Subí tu logo (opcional) | `cabecera.logo` cargado | la cabecera |
| Publicá tu sitio | publicado al menos una vez | el botón de publicar |

- Cada paso dice cuántas cosas le faltan («Quedan 4 textos de ejemplo») y la primera de ellas.
- El inicio del espacio del cliente muestra una tarjeta «Primeros pasos» con el avance hasta la primera publicación.
- Las secciones con ejemplo no se ocultan solas: se marcan para revisar. Ocultarlas cambiaría el diseño que la persona vio y
  pagó. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D24) (el modelo dice "se ocultan o se le marcan")

## 12. El alta hecha por Axs y el panel «Altas»

"La persona contacta directo, Axs la da de alta con sus datos, fotos y logo, y le envía un link de pago." [Decidido]

- **«Nueva alta»** (`/admin/altas/nueva`, con `altas.administrar`): rubro, nombre, marca, colores, correo y WhatsApp (los dos
  opcionales). Llama `crearAlta(req, datos, { origen: "axs" })`: el mismo cliente, el mismo sitio, la misma plantilla, sin las
  barreras de la sección 7 y sin vencimiento. La pantalla muestra el enlace `/alta/abrir/<clave>` una sola vez («Copiá el enlace
  ahora: no se vuelve a mostrar.»), con «Mandarlo por correo» (correo `enlaceDeAlta`) si hay correo.
- Después Axs edita el sitio en el panel de siempre (fotos, logo, textos), como cualquier cliente. La vista previa del enlace
  muestra lo que Axs cargó.
- **«Altas»** (`/admin/altas`, con `altas.ver`): tres pestañas. «Vistas previas» (sin pagar, con vencimiento y origen), «Pagadas»
  (las de 30 días; arriba, las que tienen los accesos en `fallido` o `correoEnUso`) y «Consultas». Arriba, cuántas vistas previas
  se crearon, cuántas se pagaron y cuántas vencieron en los últimos 30 días: el embudo se mide en la base, sin rastreadores.
  [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D32)
- **La ficha** (`/admin/altas/<id>`): los datos, el historial, los enlaces al cliente, al sitio y a la suscripción, y las acciones
  (con `altas.administrar`, cada una un endpoint con Zod que pasa por un servicio): «Enlace nuevo» (otra clave; la anterior deja de
  valer), «Extender» (`diasDeLaVistaPrevia` más), «Descartar» (como al vencer, sección 13), «Cambiar el correo», «Reenviar
  accesos», «Mandar el enlace por correo», y en una consulta «Marcar como contactada» o «Descartar».
- **El a medida** no tiene alta en este proyecto: la consulta llega a «Consultas» y por correo, Axs conversa, y después crea el
  cliente y el cobro del diseño como dice el 5 (sección 8.2). [Decidido, modelo 6.3]

## 13. Vencer y limpiar

"Vistas previas sin pagar: vencen a los pocos días" [Propuesta del modelo]. `altas.diasDeLaVistaPrevia` (7). Al vencer, el
sistema las borra solo: no hubo pago y es lo que impide que el servidor se llene. Las de Axs no vencen solas (tienen trabajo de
Axs adentro); Axs las descarta a mano. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D13)

`pnpm --filter @axs/cms altas:avanzar` (`payload run`, con un candado de Postgres de toda la corrida, como los comandos del 5; lo
programa el proyecto 8 cada hora):

1. **Vencidas.** Cada alta `sola` en `vistaPrevia` o `pagando` con `venceEl` pasado, dentro de `conCandado` sobre su referencia y
   leída de nuevo:
   - Si su suscripción está activa o en gracia, tiene un cobro aprobado o una transferencia informada, no se toca (y si estaba
     activa sin accesos, se entregan): un pago que entró mientras tanto gana siempre.
   - Si no tiene suscripción: borra el sitio (con sus versiones), los productos, los archivos y el cliente.
   - Si tiene una suscripción pendiente: la descarta con el servicio del 5 (brecha B3), borra el sitio, los productos y los
     archivos, y deja el cliente sin datos (`nombre` «Vista previa vencida», `slug` `vencida-<referencia>`, `estaActiva: false`):
     la suscripción del 5 no se borra nunca y necesita su cliente. La dirección queda libre. [Propuesta] (D38)
   - El alta pasa a `vencida` y se le borran `nombre`, `marca`, `correo`, `colores` y `huellaDeLaDireccion`; quedan el rubro, el
     origen y las fechas, que cuenta el embudo.
2. **Accesos pendientes.** Cada alta `pagada` sin `entregadosEn`, o con `envio: pendiente` de hace más de 10 minutos (una corrida
   que murió), vuelve a `entregarAccesos`.
3. **Consultas viejas.** Las de más de `altas.diasDeConservacionDeConsultas` (180) días se borran.
4. **Resumen** en la salida: cuántas vencieron, cuántas se saltearon y por qué, cuántos accesos se reintentaron. Sin datos de
   nadie.

## 14. El sitio de Axs: lo que deja este proyecto y lo que hace el 7

**El 6 crea `sites/axs/`** (paquete `@axs/sitio-axs`, puerto de desarrollo 3106) con la misma base que la aplicación genérica:
Next 16.4.6 App Router, TypeScript estricto, Tailwind 4.3.5, Framer Motion 12.40.0 y Lenis 1.3.23, las versiones que ya están en
el lockfile, así que no suma ninguna dependencia nueva. [Propuesta] (D39)

**El marco común, que el 7 llena:**

- `app/layout.tsx`: el layout raíz, con `lang="es-AR"`, la tipografía y las variables de la paleta.
- **Tipografía:** **Bricolage Grotesque** en varios pesos para títulos y texto (una sola familia, permitida por las reglas
  anti-IA), con `next/font/google`, como `--fuente-titulos` y `--fuente-texto`. No es ninguna de las prohibidas y no se parece a
  la de ningún molde. [Decidido por Axs el 2026-12-20, a confirmar por Fabricio] (D30)
- **Paleta:** `PALETA_DE_AXS` en `lib/paleta.ts`, escrita con `armarPaletaDelCatalogo` del proyecto 4 (los tokens del catálogo),
  así el 7 puede usar secciones de la biblioteca ("se construye con la misma biblioteca de secciones", modelo 6.1). Valores de
  partida: fondo `#F4F5F7`, superficie `#FFFFFF`, texto `#151A22`, acento `#2346B8` (azul cobalto sobre gris frío, lejos del
  crema con bronce). Pasa el test AA de los moldes genéricos. La tarea de diseño los ajusta con capturas. (D30)
- `components/CabeceraDeAxs.tsx` (la marca, con un hueco `children` para la navegación del 7) y `components/PieDeAxs.tsx` (con un
  hueco para los enlaces del 7 y, desde el 6, el de `/alta/condiciones`). Mínimas: sin navegación propia. [Propuesta] (D31)
- `app/not-found.tsx` con una frase.
- `lib/textos.ts`: todo texto de la aplicación, con el test de que ningún `.tsx` escribe texto (el mismo de la aplicación
  genérica). Los textos del recorrido del alta son del código; los de los correos y las condiciones, parámetros. [Decidido por Axs
  el 2026-12-20, a confirmar por Fabricio] (D29)
- `lib/cms.ts`: las opciones de `cms-client` (dirección del CMS en el servidor y en el navegador).
- `next.config.ts`: `transpilePackages`, `Referrer-Policy` en `/alta/**`, `frame-src` para el dominio de los sitios y el registro
  que no escribe `/alta/`.

**Lo que el 7 recibe:** el marco de arriba, `direccionDelAlta()` y `obtenerOpcionesDelAlta()`, y la regla de que `/alta/**` es del
6. **Lo que hace el 7:** toda otra página (inicio, planes, rubros, ejemplos, preguntas), la navegación de la cabecera, los enlaces
del pie, `robots.txt`, `sitemap.xml` y su Dockerfile si lo pone antes que el 8 (D40).

## 15. Rutas y contrato

Todas en `apps/cms/src/app/api/altas/` (rutas de Next, como las del 5). Las públicas responden sin detalle de errores internos, con
`Cache-Control: no-store` salvo `opciones`, y nunca miran la sesión de Payload aunque llegue una cookie (D16).

| Ruta | Quién | Límite | Qué |
|---|---|---|---|
| `GET opciones` | público | 60/min | `{ altaSolaAbierta, rubros: [{ clave, etiqueta }] (solo abiertos), colores: [{ clave, etiqueta, muestra }], transferenciaDisponible, condiciones: { version } }`, `max-age=60` |
| `GET desafio` | público | 20/min | `{ desafio, dificultad }` |
| `POST /api/altas` | público | 5/min y diario | crea un alta sola: `{ clave, referencia }` |
| `POST consultas` | público | 3/min y diario | guarda una consulta y avisa a Axs: `{ ok: true }` |
| `GET [clave]` | quien tiene la clave | 30/min por clave | el resumen de la sección 9 |
| `POST [clave]/paleta` | quien tiene la clave | 10/min por clave | cambia la paleta del borrador |
| `POST [clave]/pagar` | quien tiene la clave | 10/min por clave | inicia la suscripción |
| `POST [clave]/transferencia` | quien tiene la clave | una por cobro | informa la transferencia |
| `GET vista-previa` | la aplicación genérica, con el token | 120/min por alta | el contenido del borrador |
| `GET estado/[referencia]` | público | 60/min | el estado de la sección 9 |
| `POST panel` y `panel/[id]/...` | `altas.administrar` | | las acciones de la sección 12 |

**CORS:** las rutas que llama el navegador (`opciones`, `desafio`, `/api/altas`, `consultas`, `estado`, `paleta`, `pagar`,
`transferencia`) contestan `OPTIONS` y llevan `Access-Control-Allow-Origin` solo con `URL_DEL_SITIO_DE_AXS`. El navegador llama
directo al CMS, así el límite por dirección ve la dirección de la persona y no la del servidor del sitio de Axs (el problema que
la aplicación genérica ya tiene con el cupo, D45 del proyecto 4). Las que lee el servidor del sitio de Axs (`[clave]`) limitan por
clave. [Propuesta] (D16)

**En `cms-client`** (`src/alta.ts`): `OpcionesDelAltaSchema`, `PedidoDeAltaSchema`, `AltaCreadaSchema`, `PedidoDeConsultaSchema`,
`ResumenDelAltaSchema`, `PedidoDePagoSchema`, `PagoIniciadoSchema`, `EstadoDelAltaSchema`, sus tipos y las funciones
`obtenerOpcionesDelAlta`, `pedirDesafio`, `resolverDesafio` (Web Crypto, sin Zod, también en `@axs/cms-client/claves`),
`crearAlta`, `mandarConsulta`, `obtenerResumenDelAlta`, `cambiarPaletaDelAlta`, `pagarAlta`, `informarTransferenciaDelAlta`,
`consultarEstadoDelAlta`, `obtenerVistaPreviaDelAlta`. Las claves (`OPCIONES_DE_COLOR`, `ESTADOS_DEL_ALTA`) y las funciones
puras (`paletaMasCercana`, `leerParametrosDelAlta`, `direccionDelAlta`) van por `@axs/cms-client/claves`.

## 16. Permisos

Módulo `PERMISOS_ALTAS`. [Propuesta] (D28)

| Clave | Nivel | Requiere | Qué deja |
|---|---|---|---|
| `altas.ver` | plataforma | `clientas.ver` | ver «Altas», sus fichas y las consultas |
| `altas.administrar` | plataforma | `altas.ver` y `clientas.crear` | nueva alta, enlace nuevo, extender, descartar, cambiar el correo, reenviar accesos, mandar el enlace, marcar consultas |

Normales, no reservados: no mueven dinero (el cobro lo inicia la persona que paga, y lo de plata ya es reservado en el 5). El Dueño
de Axs los tiene por ser dueño. Ningún perfil cambia en la base. El aislamiento: `altas` es de plataforma y ninguna persona de
cliente la lee; las acciones sobre el cliente y el sitio pasan por el acceso de siempre.

## 17. Parámetros

Grupo `altas` del global `parametros`, con su `min`, su `max` y su mensaje en castellano antes del de Payload. Los cambios quedan en
`cambios-de-parametros` (el registro del 5 cubre todo el global).

| Campo | Inicial | Rango | Qué |
|---|---|---|---|
| `altaSolaAbierta` | sí | | apaga el alta sola sin tocar el código |
| `rubrosAbiertos` | todos los moldes genéricos | al menos uno | qué rubros acepta el alta sola |
| `diasDeLaVistaPrevia` | 7 | 1 a 30 | D13 |
| `altasPorDireccionPorDia` | 5 | 1 a 50 | D12 |
| `consultasPorDireccionPorDia` | 5 | 1 a 50 | D12 |
| `vistasPreviasAbiertasMaximas` | 300 | 10 a 5000 | D12 |
| `horasDeLaClaveDeLosAccesos` | 72 | 1 a 168 | D20 (el tope de una provisoria, D10 del panel) |
| `diasDeConservacionDeConsultas` | 180 | 30 a 730 | D26 |
| `condiciones` | un texto de partida, a revisar con un abogado | 200 a 20000 | `/alta/condiciones` y su versión |
| `correos` | un asunto (hasta 120) y un cuerpo (hasta 2000) por tipo de la sección 18 | | con marcas; una marca que no existe no se guarda |

## 18. Correos

Por el puerto `Correo` del 5 (`payload.sendEmail`; el adaptador real lo pone el proyecto 8, hasta entonces Payload los escribe en
la consola). Cada texto es un parámetro con un valor inicial escrito con las reglas del copy.

| Tipo | A quién | Marcas | Cuándo |
|---|---|---|---|
| `accesos` | la persona | `{nombre}`, `{marca}`, `{correo}`, `{clave}`, `{vence}`, `{panel}`, `{primerosPasos}`, `{sitio}` | al entregar los accesos y al reenviarlos |
| `enlaceDeAlta` | la persona | `{nombre}`, `{marca}`, `{enlace}`, `{vence}` | Axs toca «Mandar el enlace por correo» |
| `altaPagada` | `correoDeAvisosDeAxs` | `{marca}`, `{rubro}`, `{origen}`, `{ficha}`, `{aviso}` | al pagarse un alta (`{aviso}` dice si el correo ya tenía cuenta) |
| `consultaRecibida` | `correoDeAvisosDeAxs` | `{nombre}`, `{marca}`, `{rubro}`, `{correo}`, `{whatsapp}`, `{mensaje}`, `{ficha}` | al llegar una consulta |
| `topeDeVistasPrevias` | `correoDeAvisosDeAxs` | `{tope}` | una vez por día, al llegar al tope |

Antes de pagar no se le manda ningún correo a la persona del alta sola: el formulario no puede servir para mandar correos de Axs a
direcciones de otros, y la persona tiene su enlace en la cookie y en la pantalla. [Decidido por Axs el 2026-12-20, a confirmar por
Fabricio] (D10)

## 19. Lo que le falta al proyecto 5

Sus interfaces se usan como están diseñadas (sección 19 de su diseño). Tres cosas no alcanzan; se suman en la tarea 9, la más
chica de cada una (D33 a D35):

- **B1. Informar una transferencia sin sesión.** `informarTransferencia(req, cobroId, datos)` exige `cobros.pagar` del cliente,
  y antes de pagar la persona no tiene cuenta. Se suma que también la pueda llamar el actor de sistema (el alta comprobó la clave
  antes), con las mismas reglas del cobro (pendiente, una vez, hasta 300 caracteres).
- **B2. El cobro de la transferencia.** `SuscripcionIniciada` de una transferencia no dice qué cobro informar. Se suma `cobroId` a
  esa variante.
- **B3. Descartar una suscripción que nunca se pagó.** El 5 no borra suscripciones y no tiene cómo cerrar una `pendiente` cuyo
  enlace nadie usó. Se suma `descartarSuscripcionPendiente(req, suscripcionId, motivo)`: solo el actor de sistema o
  `cobros.administrar`, solo sin ningún cobro aprobado ni transferencia informada; cancela el débito pendiente en el proveedor (o
  anula el cobro pendiente), deja `bajaPedidaEn`, el motivo y su entrada en el historial, y la suscripción pasa a `dadaDeBaja`.

Y dos cosas que se usan sin cambiarlas, con su riesgo:

- **El correo del pagador.** El alta pasa a `correoDelPagador` el correo de los accesos. Si Mercado Pago exige que el débito lo
  autorice la cuenta de ese mismo correo, una persona que paga con otra cuenta no podría. Se comprueba en la prueba manual del 5
  (su tarea 23); si pasa, el pago suma un segundo campo, «Correo de tu cuenta de Mercado Pago». [Propuesta] (D36)
- **La dirección de vuelta.** El 5 acepta `urlDeRetorno` "del sitio de Axs o del panel": los dos proyectos leen la misma variable,
  `URL_DEL_SITIO_DE_AXS`. (D36)

## 20. Seguridad y privacidad

- **La clave es una capacidad:** 32 bytes de `randomBytes` en base64url, en la dirección, guardada solo como huella. Quien la
  tiene ve la vista previa y paga, nada más: no entra al panel ni ve datos de nadie. No se escribe en el registro del servidor, no
  viaja como referente (`no-referrer`) y la dirección de vuelta de Mercado Pago lleva la referencia, no la clave. Un enlace nuevo
  invalida el anterior.
- **Ninguna ruta pública acepta un monto, un cliente, un sitio ni un molde del navegador:** salen del alta guardada.
- **La vista previa del alta** solo dibuja el sitio de esa alta en el host de ese sitio, y solo dentro del sitio de Axs.
- **La cuenta nace al pagar**, no al llenar el formulario: un formulario público no crea personas. Su contraseña provisoria viaja
  por correo (no hay otro canal con la persona) y vence en 72 horas; la primera entrada obliga a elegir otra.
- **Datos personales mínimos:** nombre, marca, colores y correo. La dirección IP no se guarda, solo su huella, y se borra al
  vencer. Una vista previa vencida pierde sus datos; una consulta se borra a los 180 días. Ningún log lleva la clave, la
  provisoria, el correo ni el nombre.
- **Sin rastreadores de terceros** en el sitio de Axs: ni análisis, ni CAPTCHA, ni píxeles (D11, D32).

## 21. Tests

- **Contrato y dominio:** `leerParametrosDelAlta` con cada caso de la sección 4; ida y vuelta con `direccionDelAlta`;
  `paletaMasCercana` (rosa en marca personal da `lapacho`, oscuro da `noche`, sin colores la primera, empate); `direccionDesdeMarca`
  (tildes, ñ, reservados, tomadas, 40 caracteres); `generacionPara` en cada molde; el desafío (firma, ventana, dificultad, otra
  etiqueta); el token del alta contra el de la vista previa del panel.
- **CMS:** crear un alta deja cliente, sitio en borrador con la plantilla y alta, o nada; cada barrera de la sección 7 sin una fila
  nueva en ninguna colección; la vista previa con cada token que no vale; pagar dos veces; la transferencia una vez; el estado sin
  datos; entregar accesos dos veces y con el oyente y el comando a la vez; correo en uso; la limpieza con cada caso de la sección
  13; las acciones del panel con y sin permiso; `altas` fuera del alcance de toda persona de cliente; los parámetros con sus topes.
- **Aplicación genérica:** la ruta de la vista del alta con token de otro host, sin token y vencido; `frame-ancestors`; `SinSalir`.
- **Sitio de Axs:** el contrato de `/alta` con redirecciones; los pasos con teclado y con lector de pantalla (`fieldset`, `legend`,
  foco al cambiar de paso, errores con `aria-live`); ningún texto en los `.tsx`; contraste AA de la paleta; las páginas de enlace
  vencido y de vuelta.
- **De punta a punta** con el adaptador falso del 5: formulario, vista, pago, aviso firmado, accesos en el correo en memoria,
  entrada con la provisoria, «Primeros pasos», publicar.

## 22. Riesgos

De más a menos dañino, con lo que lo detecta.

1. **Alguien ve la vista previa de otro.** El token del alta atado a sitio y host, la clave solo como huella, el mismo 404 para
   todo. Tests de la tarea 8 y de la 15.
2. **Un pago no termina en accesos.** Oyente, comando que reintenta, «Reenviar accesos», y el estado de la vuelta que lo muestra.
   Tests de la tarea 11 y el de punta a punta.
3. **La limpieza borra algo pagado.** Candado, lectura de nuevo dentro del candado, y la regla de que un pago o una transferencia
   informada ganan. Tests de la tarea 12 con un pago que entra durante la corrida.
4. **Bots.** Las cinco barreras y el tope total; romper cada una a propósito en la tarea 20. Un atacante con muchas direcciones y
   paciencia llega al tope: el tope protege el servidor y el formulario pasa a consulta.
5. **Cuentas duplicadas o tomadas.** La cuenta nace al pagar y un correo existente no se toca.
6. **La prueba de trabajo es lenta en un celular viejo.** Corre mientras la persona contesta; si alguien espera más de 5 segundos
   después de la última pregunta, se baja la dificultad (una constante). Se mide en la tarea 14.
7. **El límite en memoria no resiste varias instancias** (la deuda del límite de siempre); el diario y el total cuentan en la base,
   así que valen igual.

## 23. Enfoques considerados

- **Vista previa en la aplicación genérica dentro de un marco** (elegido) frente a **dibujarla en el sitio de Axs** (duplicaría
  tipografías, cabecera y pie de cada molde, y se separaría de lo que después se publica) y frente a **la vista previa del panel
  con una cuenta creada al llenar el formulario** (un formulario público crearía personas y tomaría correos ajenos).
- **Prueba de trabajo propia** (elegido) frente a **un CAPTCHA de terceros** (rastrea a la persona y suma una dependencia) y frente
  a **solo límites por dirección** (un bot con muchas direcciones llena el servidor).
- **El navegador llama al CMS** (elegido) frente a **el servidor del sitio de Axs como intermediario** (todos los pedidos tendrían la
  misma dirección y haría falta un secreto compartido para pasar la de la persona).
- **Contraseña provisoria por correo** (elegido) frente a **un enlace para elegir contraseña** (el de recuperar de Payload dura lo
  mismo para todos los usos y ya hay un mecanismo de provisoria con su registro y su cambio obligado).
- **Una colección `altas`** (elegido) frente a **campos en `clientas`** (una consulta no tiene cliente y los datos del formulario
  tienen otra vida).

## 24. Fuera de alcance

Las demás páginas del sitio de Axs, su navegación y su embudo (proyecto 7); el adaptador de correo real, el DNS de los subdominios,
la programación de `altas:avanzar` y el Dockerfile del sitio de Axs (proyecto 8); el alta automática del plan a medida (se conversa,
modelo 6.3); redactar textos con IA; editar textos o secciones antes de pagar; un manual en PDF; el WhatsApp de la persona en el
alta sola; reembolsos (proyecto 5).
