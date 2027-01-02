# Panel por espacios

**Tipo:** feat
**Estado:** parte 1 cerrada (2026-12-15). Sin subir: la rama sale de `feat/perfiles-y-permisos`, que tampoco está subida.
**Nivel de ceremonia:** Completo
**Estructural:** true (navegación propia del panel, filtro por espacio y un campo nuevo en `usuarios`)
**Rama:** `feat/panel-espacios`, desde la punta de `feat/perfiles-y-permisos` (`81b070d`), por D6.
**Áreas afectadas:** `apps/cms/payload.config.ts`, `apps/cms/src/app/(payload)/`, `apps/cms/src/collections/`,
`apps/cms/src/panel/` (nueva), `apps/cms/src/claves/` (nueva), `apps/cms/src/globals/`,
`apps/cms/src/permisos/modulos/`, `apps/cms/src/scripts/`, `apps/cms/src/migrations/`, `apps/cms/tests/`,
`docs/arquitectura/`

---

## Qué

El panel deja de mostrar las cosas por tipo de dato ("Collections", "Medios", "Videos") y pasa a
organizarse por **espacios**:

- **Espacio Axs**, solo para la gente de Axs: Inicio, Clientas y, bajo "Accesos", Personas,
  Perfiles y Registro de cambios.
- **Espacio de cada clienta**: Resumen, Sitio, Fotos y videos, Equipo y "Ver el sitio". Es lo
  que ve la clienta. La gente de Axs entra eligiendo la clienta y ve un aviso de en qué espacio
  está.

Además: menú lateral nuevo (selector de espacio, buscador con ⌘K, se achica a íconos, cuenta
abajo), panel en español con la marca de Axs, fotos y videos en una sola biblioteca con filtro,
perfiles como tabla de casillas, y contraseña provisoria con cambio obligatorio al ingresar.

La maqueta aprobada está en `.superpowers/sdd/maqueta-panel/index.html` (fuera de git).

## Por qué

- El panel de Payload se ve técnico y está en inglés. Lo usan clientas que no son técnicas.
- La lista de medios junta los de todas las clientas. Con tres o cuatro clientas es ilegible
  (Fabricio, 2026-12-14).
- Hoy no hay forma de que alguien que olvidó su contraseña vuelva a entrar sin que otra persona
  le elija una y se la diga, y nada obliga a cambiarla después.

## Alcance

**Entra (parte 1, después del proyecto 2):**

- Espacios, menú lateral, buscador, inicio de Axs y resumen de la clienta.
- Biblioteca única de fotos y videos por espacio.
- Equipo de la clienta y Personas de Axs, con la ficha de la persona.
- Editor de perfiles como tabla de casillas, con los reservados marcados.
- Contraseña provisoria y cambio obligatorio.
- Español y marca de Axs en todo el panel, incluido el ingreso.

**Entra (parte 2, junto con el proyecto 3):** el editor del sitio en pestañas, con vista del
sitio al costado, paletas para elegir e íconos que se eligen viéndolos. Va con el proyecto 3
porque ese proyecto rehace el contenido del sitio sobre la biblioteca de secciones: hacerlo
antes sería hacerlo dos veces.

**No entra:** recuperar la contraseña por correo (necesita el envío de correos, que llega con el
alta), modo oscuro, y la marca definitiva de Axs (el verde y la tipografía de la maqueta son
provisorios).

## Riesgos

- **Seguridad:** la contraseña provisoria y el cambio obligatorio tocan el ingreso. Van con
  tests primero y revisión independiente.
- **Aislamiento:** el filtro por espacio es solo de presentación. Si alguien lo saltea, las
  reglas de acceso del proyecto 2 siguen decidiendo qué ve. Hay que testear que así sea.
- **Payload por dentro:** reemplazar la navegación y las pantallas de inicio usa componentes
  propios de Payload que pueden cambiar entre versiones.

## Cierre

Cerrada la parte 1 el 2026-12-15. La rama `feat/panel-espacios` (de `81b070d` a `a53b9bd` más este cierre)
**no está subida**, y depende de `feat/perfiles-y-permisos`, que tampoco: subirlas, abrir los PR y fusionarlos
necesitan el visto bueno de Fabricio. Los informes de cada tarea están en `.superpowers/sdd/tareas/` (fuera de
git); lo que sigue los resume.

### Qué quedó

- **Espacios.** El espacio Axs y uno por clienta. El elegido es una preferencia de Payload (`espacio`) que el
  servidor valida en cada pedido contra el alcance y las clientas que existen (`espacioDeLaPeticion`); una
  preferencia que apunta afuera se ignora y vale el primer espacio. Alimenta tres cosas de presentación: el
  `admin.baseFilter` de `medios`, `videos` y `usuarios` (`filtroDelEspacio`, `whereDelEspacio`), la clienta por
  defecto de un archivo nuevo y el menú. El acceso lo siguen decidiendo las reglas del proyecto 2.
- **Menú propio** en lugar del `Nav` de Payload: selector de espacio, buscador con ⌘K o Ctrl+K, ítems según los
  permisos, aviso del espacio de una clienta, cuenta, achicado a íconos; en el celular, barra arriba e ítems abajo.
- **Vistas propias**, cada una con su permiso (`exigirVista`): inicio de Axs, resumen de la clienta, Clientas y
  Personas (solo en el espacio Axs), Equipo, Fotos y videos (una sola biblioteca, dice dónde se usa cada archivo),
  la contraseña nueva, sin acceso y el olvido de la contraseña. Perfiles y Registro de cambios siguen con las listas
  de Payload, en español; los permisos de un perfil se editan como tabla de casillas.
- **Ficha de la persona** con el bloque «Acceso» (Cambiar o Restablecer) y, desde este cierre, sin «Sin título -
  ID: n» para quien no puede leer alguno de sus perfiles o clientas (D15).
- **Contraseña provisoria con cambio obligatorio:** `POST /api/usuarios/:id/clave-provisoria`,
  `POST /api/usuarios/clave-nueva`, la marca que cierra el servidor (D8 a D12) y el comando
  `permisos:clave-provisoria -- --correo <correo>` para el dueño (D13).
- **El global `parametros`** con `horasDeClaveProvisoria` (24, entre 1 y 168) y dos permisos nuevos de nivel
  plataforma, `parametros.ver` y `parametros.editar`: el catálogo pasa de 24 a 26 claves (D7).
- **Sin edición ni borrado en lote** en `medios`, `videos` y `usuarios`, también en el servidor (D14).
- **Español y marca de Axs** en todo el panel, incluido el ingreso (verde y Onest provisorios).
- **Dos migraciones:** `20261215_023734_panel_personas` (`nombre` y los tres campos de la provisoria en
  `usuarios`, y la acción `claveProvisoria` del registro) y `20261215_025047_parametros` (el global y las dos
  claves del tipo enumerado de los permisos). Las dos con su `down()`.

### Qué se verificó

- **Tests:** 1419 en 67 archivos, contra Postgres real, sin «Errors» ni «Unhandled» en la salida. Al empezar la parte 1 eran 746 en 27.
- **Typecheck, lint, build del CMS y `pnpm audit`:** sin errores. El build de producción del CMS termina bien y `pnpm audit` informa solo los tres avisos moderados ya declarados en `ignoreGhsas`.
- **Revisión de cada tarea** (las diecinueve primeras, con rondas de arreglo y re-revisiones acotadas donde hizo falta).
- **Rotura de reglas a propósito** (CLAUDE.md: el cambio toca permisos), sobre una copia de trabajo fuera del
  repo, una regla por vez, con la suite completa en cada vuelta y la copia restaurada y comparada contra el
  commit después de cada una. 61 reglas, cada una con la suite completa: 60 hicieron fallar al menos un test. Las tres que al principio no fallaron eran: el formato del id de restablecer (`"5.0"` restablecía a la persona 5), `accesoAlPanel` sin sesión (Payload nunca la llama sin persona) y la fila que falta en `clave-nueva` (inalcanzable). Las dos primeras tienen ahora su test, visto fallar con la regla rota (D15); ninguna escondía un error del código. La lista suma a la del plan `exigirVista`, el «no encontrada» de Personas y Clientas fuera del espacio Axs, `puedeRestablecer`, `whereDelEspacio`, las seis opciones del lote, `soltarLaProvisoriaAlCambiarLaClave`, `provisoriaVencida`, la guardia de importaciones del cliente y los permisos propios de las acciones del buscador.

| Regla rota | Dónde | Test que la notó (el primero) | Tests que fallaron |
|---|---|---|---|
| resolverPersona da persona aunque tenga la marca | `permisos/persona.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir con la marca, no lista fotos» | 11 |
| la marca cuenta también con NULL (no solo === true) | `permisos/persona.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir la marca guardada como NULL no cuenta como puesta» | 1 |
| protegerCamposDeClave deja pasar los campos de la provisoria | `claves/reglasDeClaves.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir nadie que no sea el sistema cambia la marca, el ve...» | 2 |
| protegerCamposDeClave no exime al actor de sistema | `claves/reglasDeClaves.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria elegir la nueva baja la marca, deja entrar con la nueva y no con...» | 36 |
| soloElegirLaClaveNueva deja renovar la sesión con la marca | `claves/reglasDeClaves.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir con la marca, no renueva la sesión» | 1 |
| accesoAlPanel deja entrar con la marca | `claves/reglasDeClaves.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir con la marca, no entra al panel» | 1 |
| accesoAlPanel deja entrar sin sesión | `claves/reglasDeClaves.ts` | `integracion/clave-obligatoria.test.ts` «con la marca puesta, el servidor solo deja elegir la nueva o salir la regla del panel, llamada sin sesión, dice que no» | 1 |
| soltarLaProvisoriaAlCambiarLaClave no saca la provisoria (D12) | `claves/reglasDeClaves.ts` | `integracion/clave-provisoria.test.ts` «cambiar directamente la contraseña de una persona con provisoria quien puede administrarla le cambia la contraseña, e...» | 2 |
| soltarLaProvisoriaAlCambiarLaClave tampoco exime al sistema | `claves/reglasDeClaves.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria elegir la nueva baja la marca, deja entrar con la nueva y no con...» | 18 |
| rechazarProvisoriaVencida deja entrar con la provisoria vencida | `claves/reglasDeClaves.ts` | `integracion/clave-nueva.test.ts` «ingresar con la provisoria con la provisoria vencida no se entra y no queda ninguna sesión» | 1 |
| provisoriaVencida cuenta un vencimiento viejo sin la marca | `claves/reglasDeClaves.ts` | `integracion/adoptar-permisos.test.ts` «adoptarPermisos le da el perfil dueño de Axs con alcance todas a la persona del correo» | 380 |
| provisoriaVencida da por vigente una marca sin vencimiento legible | `claves/reglasDeClaves.ts` | `unitarios/claves/provisoriaVencida.test.ts` «provisoriaVencida con la marca y sin un vencimiento que se pueda leer, venció» | 1 |
| provisoriaVencida sigue valiendo en el instante del vencimiento | `claves/reglasDeClaves.ts` | `unitarios/claves/provisoriaVencida.test.ts` «provisoriaVencida en el instante del vencimiento ya venció» | 1 |
| restablecerClave no exige personas.editar con exigir (queda solo puedeRestablecer) | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «quién no restablece sin personas.editar no se restablece» | 2 |
| restablecerClave no acota el id al integer de Postgres | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «quién no restablece un id más grande que el de cualquier persona responde lo mismo» | 1 |
| restablecerClave acepta un id que no es un entero | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «quién no restablece un id que no se escribe como entero responde lo mismo, aunque su número sea el de una persona que...» | 1 |
| restablecerClave no rechaza un id sin persona | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «quién no restablece un id que no existe responde lo mismo» | 2 |
| restablecerClave responde sin Cache-Control: no-store | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «restablecer la contraseña con una provisoria una Dueña restablece a una Editora de su clienta» | 1 |
| puedeRestablecer no pide personas.editar | `claves/endpoints.ts` | `integracion/acceso-de-la-persona.test.ts` «AccesoDeLaPersona sin `personas.editar` no ve «Restablecer» ni siquiera en la ficha de quien no puede más que ella» | 1 |
| puedeRestablecer deja restablecer la propia | `claves/endpoints.ts` | `integracion/clave-provisoria.test.ts` «quién no restablece nadie restablece su propia contraseña por esta vía» | 1 |
| puedeRestablecer no pide poder administrar a la persona (regla 7) | `claves/endpoints.ts` | `integracion/acceso-de-la-persona.test.ts` «AccesoDeLaPersona la Dueña no ve «Restablecer» en la ficha de quien puede más que ella» | 6 |
| puedeRestablecerA (la ficha) no consulta puedeRestablecer | `claves/endpoints.ts` | `integracion/acceso-de-la-persona.test.ts` «AccesoDeLaPersona quien solo tiene `personas.ver` no ve «Restablecer» ni nada de la contraseña de otra persona» | 4 |
| elegirClaveNueva no pide sesión | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria sin sesión se rechaza» | 2 |
| elegirClaveNueva no pide la marca | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria sin la marca se rechaza» | 2 |
| elegirClaveNueva no rechaza sin fila | `claves/endpoints.ts` | **ninguno**: inalcanzable. La marca se lee de esa misma fila, así que sin fila ya rechazó el paso anterior («No hay una contraseña provisoria que cambiar.») | 0 |
| elegirClaveNueva acepta con la provisoria vencida | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria vencida se rechaza y la marca sigue» | 2 |
| elegirClaveNueva no valida el cuerpo | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria sin cuerpo o con otra forma se rechaza» | 1 |
| elegirClaveNueva acepta menos de 10 caracteres | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria con menos de 10 caracteres se rechaza y no cambia nada» | 2 |
| elegirClaveNueva cuenta unidades de texto y no caracteres | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria con menos de 10 caracteres se rechaza y no cambia nada» | 1 |
| elegirClaveNueva acepta la misma provisoria | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria igual a la provisoria se rechaza» | 1 |
| elegirClaveNueva no borra la marca, el vencimiento ni la huella | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria elegir la nueva baja la marca, deja entrar con la nueva y no con...» | 2 |
| elegirClaveNueva escribe con la petición de la persona y no como sistema | `claves/endpoints.ts` | `integracion/clave-nueva.test.ts` «elegir la contraseña nueva después de una provisoria elegir la nueva baja la marca, deja entrar con la nueva y no con...» | 5 |
| elegirEspacio acepta cualquier preferencia sin validarla | `panel/eleccionDelEspacio.ts` | `integracion/espacios.test.ts` «espacioDeLaPeticion una clienta borrada después de elegirla deja el primer espacio, sin error» | 10 |
| espaciosPosibles da espacios a una persona inactiva | `panel/eleccionDelEspacio.ts` | `integracion/menu-del-panel.test.ts` «sin persona una persona inactiva (sin perfiles): solo Inicio, y su cuenta para poder salir» | 2 |
| espaciosPosibles da el espacio Axs a una persona de clienta | `panel/eleccionDelEspacio.ts` | `integracion/biblioteca.test.ts` «archivosDelEspacio lista las fotos y los videos de la clienta del espacio, más nuevos primero, cada uno con dónde est...» | 30 |
| espaciosPosibles conserva una clienta asignada que ya no existe | `panel/eleccionDelEspacio.ts` | `unitarios/panel/espacio.test.ts` «elegirEspacio una persona de clienta solo está en clientas que existen» | 1 |
| leerEspacio acepta una clienta que no es un entero positivo | `panel/eleccionDelEspacio.ts` | `unitarios/panel/espacio.test.ts` «leerEspacio da null para una clienta con el id como texto» | 5 |
| filtroDelEspacio no filtra (baseFilter null) | `panel/filtroDelEspacio.ts` | `integracion/filtro-del-espacio.test.ts` «el filtro de las listas del panel en el espacio de una clienta, el filtro de medios deja solo sus fotos» | 4 |
| whereDelEspacio no filtra | `panel/filtroDelEspacio.ts` | `integracion/biblioteca.test.ts` «archivosDelEspacio lista las fotos y los videos de la clienta del espacio, más nuevos primero, cada uno con dónde est...» | 13 |
| whereDelEspacio usa siempre el campo clienta | `panel/filtroDelEspacio.ts` | `integracion/equipo-y-clientas.test.ts` «personasDelEspacio el Equipo de una clienta lista a sus personas y no a las de otra ni a las de Axs» | 8 |
| clientaDelEspacio no da la clienta del espacio (DP15) | `panel/filtroDelEspacio.ts` | `integracion/archivos-por-clienta.test.ts` «archivos por clienta medios quien trabaja para dos clientas y sube una foto sin decir de cuál es lo deja en la de su ...» | 18 |
| exigirVista deja pasar sin sesión | `panel/vistas/exigirVista.ts` | `integracion/inicio.test.ts` «Inicio no sirve sin sesión» | 2 |
| exigirVista deja pasar con la marca | `panel/vistas/exigirVista.ts` | `unitarios/panel/exigir-vista.test.ts` «exigirVista con la marca de la contraseña provisoria manda a elegir la nueva, aunque tenga el permiso» | 2 |
| exigirVista deja pasar sin persona (inactiva) | `panel/vistas/exigirVista.ts` | `unitarios/panel/exigir-vista.test.ts` «exigirVista sin persona (inactiva o sin perfiles) da no encontrada» | 1 |
| exigirVista no mira el permiso | `panel/vistas/exigirVista.ts` | `integracion/equipo-y-clientas.test.ts` «las vistas de equipo, personas y clientas cada pantalla pide su propio permiso: Personas, personas.ver; Clientas, cli...» | 3 |
| Personas responde fuera del espacio Axs (M5) | `panel/vistas/Personas.tsx` | `integracion/equipo-y-clientas.test.ts` «las vistas de equipo, personas y clientas una Dueña recibe «no encontrada» en Personas y en Clientas, aunque tenga pe...» | 2 |
| Clientas responde fuera del espacio Axs (M5) | `panel/vistas/Clientas.tsx` | `integracion/equipo-y-clientas.test.ts` «las vistas de equipo, personas y clientas una Dueña recibe «no encontrada» en Personas y en Clientas, aunque tenga pe...» | 2 |
| Medios vuelve a permitir la edición en lote | `collections/Medios.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote medios no se edita en lote por la API, ni con acceso a todas las clientas» | 2 |
| Medios vuelve a permitir el borrado en lote | `collections/Medios.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote medios no se borra en lote por la API, ni con acceso a todas las clientas» | 2 |
| Videos vuelve a permitir la edición en lote | `collections/Videos.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote videos no se edita en lote por la API, ni con acceso a todas las clientas» | 2 |
| Videos vuelve a permitir el borrado en lote | `collections/Videos.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote videos no se borra en lote por la API, ni con acceso a todas las clientas» | 2 |
| Usuarios vuelve a permitir la edición en lote | `collections/Usuarios.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote usuarios no se edita en lote por la API, ni con acceso a todas las clientas» | 2 |
| Usuarios vuelve a permitir el borrado en lote | `collections/Usuarios.ts` | `integracion/filtro-del-espacio.test.ts` «las acciones en lote usuarios no se borra en lote por la API, ni con acceso a todas las clientas» | 2 |
| un componente de cliente importa permisos/persona.ts | `panel/componentes/MenuCliente.tsx` | `unitarios/panel/importaciones-del-cliente.test.ts` «los componentes de cliente del panel componentes/MenuCliente.tsx no llega a payload, persona.ts ni actorDeSistema.ts» | 1 |
| un componente de cliente importa payload | `panel/componentes/MenuCliente.tsx` | `unitarios/panel/importaciones-del-cliente.test.ts` «los componentes de cliente del panel componentes/MenuCliente.tsx no llega a payload, persona.ts ni actorDeSistema.ts» | 1 |
| un componente de cliente llega a payload por un módulo de servidor | `panel/vistas/FilaDeClienta.tsx` | `unitarios/panel/importaciones-del-cliente.test.ts` «los componentes de cliente del panel vistas/FilaDeClienta.tsx no llega a payload, persona.ts ni actorDeSistema.ts» | 1 |
| el buscador ofrece subir sin fotos.subir ni videos.subir | `panel/buscador.ts` | `integracion/menu-del-panel.test.ts` «el menú de una persona de la clienta quien ve fotos pero no puede subirlas no tiene «Subir fotos o videos»» | 3 |
| el buscador ofrece restablecer sin personas.editar | `panel/buscador.ts` | `unitarios/panel/buscador.test.ts` «accionesDelBuscador restablecer contraseñas se habilita con personas.editar, no con personas.ver» | 2 |
| comandosDelBuscador no mira la acción de subir | `panel/buscador.ts` | `integracion/menu-del-panel.test.ts` «el menú de una persona de la clienta quien ve fotos pero no puede subirlas no tiene «Subir fotos o videos»» | 2 |
| comandosDelBuscador no mira la acción de restablecer | `panel/buscador.ts` | `unitarios/panel/buscador.test.ts` «comandosDelBuscador sin permiso de editar personas no ofrece «Restablecer una contraseña», aunque vea el equipo» | 1 |
| datosDelMenu pasa todas las acciones sin mirar los permisos | `panel/datos/menu.ts` | `integracion/menu-del-panel.test.ts` «el menú de una persona de la clienta quien ve fotos pero no puede subirlas no tiene «Subir fotos o videos»» | 1 |

Roturas a mano de lo que agrega este cierre, en el repo, una por vez y restauradas:

| Regla rota | Test que la notó |
|---|---|
| `RelacionLegible` deja siempre el campo de Payload | `integracion/relacion-legible.test.ts`: los tres casos con perfiles o clientas que no se pueden leer |
| `RelacionLegible` lee con `overrideAccess: true` | los mismos tres (con más acceso aparecería «Clienta B») |
| Sin `key` en `FilaDeRestablecer` | `integracion/acceso-de-la-persona.test.ts` «la fila de «Restablecer» lleva el id de la persona como clave...» |
| `elegirEspacio` ignora la preferencia | `integracion/equipo-y-clientas.test.ts` «una persona de clienta con dos clientas ve el Equipo de A y después el de B...» |
| `Clientas` responde fuera del espacio Axs | `integracion/equipo-y-clientas.test.ts` «una persona de Axs con alcance asignadas recibe «no encontrada»...» |
| `exigirVista` deja pasar con la marca | `integracion/inicio.test.ts` «a quien tiene la marca de la contraseña provisoria la manda a elegir la nueva» |
| `exigirVista` deja pasar sin persona, y `Inicio` sin espacio | `integracion/inicio.test.ts` «una persona inactiva (sin perfiles) recibe «no encontrada»» (con una sola de las dos barreras rota no falla: la de `exigirVista` la aísla `unitarios/panel/exigir-vista.test.ts`, y la otra solo se alcanza sin persona activa) |
| Tests nuevos de `textoDeLaRelacion`, `altoDeLaBarraDelMenu` y `altoDeLosDatosDelDocumento` | vistos fallar antes de escribir cada función |

- **Recorrido en el navegador**, sobre un build de producción con una base `axs_verif_panel` propia (borrada al
  terminar), en 1280x800 y en 390x844 (contexto de celular), con `prefers-reduced-motion: reduce`. Capturas
  `t20-*` en `.superpowers/sdd/tareas/capturas/` (fuera de git).
  - El Dueño de Axs: inicio de Axs, Clientas, Personas («Dueño de Axs, todas las clientas», en minúscula como
    dice el código), Perfiles con la tabla de casillas, Registro de cambios, Parámetros y la ficha de una persona.
    En el espacio de Sabrina: resumen con el aviso del espacio, Fotos y videos, «Equipo de Sabrina Báez», y
    Personas responde «no encontrada».
  - La Dueña: «Inicio», «Mi sitio», «Fotos y videos», «Mi equipo» y «Ver el sitio»; su equipo; Clientas
    responde «no encontrada»; la ficha de su Editora con «Restablecer». La Editora: su resumen y su cuenta, donde
    «Qué puede hacer» dice «1 perfil que no podés ver».
  - Una persona de Axs con alcance `asignadas` (solo Sabrina): el selector ofrece solo Axs y Sabrina; Clientas y
    Personas listan solo lo de Sabrina; la ficha de la Dueña de otra clienta no se abre; una preferencia que
    apunta a otra clienta se ignora.
  - Restablecer de punta a punta: el Dueño restablece a la Editora, ve la provisoria una vez y la ficha dice hasta
    cuándo vale; la Editora entra con ella y cae en la contraseña nueva, con la marca no puede abrir otra pantalla
    ni leer `/api/medios` (403), la provisoria misma se rechaza, la nueva entra; después la provisoria vieja da 401.
  - El comando del dueño contra `axs_verif_panel`: imprime la provisoria y el vencimiento, el registro lo anota
    `porSistema`, la sesión abierta del dueño se cierra y con la provisoria cae en la contraseña nueva, que se
    completa solo con el teclado.
  - El sitio de Sabrina se sigue editando como hoy: se cambió un campo, se guardó, `/api/sitios/sabrina` lo
    devolvió, y se volvió a dejar como estaba.
  - Teclado: ⌘K abre el buscador, «restablecer» deja solo esa acción y Enter va a Personas; el selector de espacio
    se abre con Tab y Enter, Escape lo cierra y el foco vuelve al botón.
  - Celular: la barra de guardar se pega con la fila de guardar justo debajo de la barra del menú (57px) y la de
    datos corrida bajo ella, en una persona, un perfil, el sitio de Sabrina y Parámetros, con el texto normal y al
    130%; la medida se renueva al navegar sin recargar, y en la computadora no hay medida (D15).
  - Consola: solo el React #418 de hidratación y el `favicon.ico` que ya anota D13 del cambio de dependencias.

### Qué no se verificó

- **El CI de GitHub:** la rama no está subida.
- **Una base de migraciones real** (staging o producción): las dos migraciones se probaron subiendo, bajando y
  volviendo a subir en bases `axs_verif_*` y en la suite, no contra un despliegue.
- **`push` sobre una copia de `axs_cms`:** no se probó en este cambio. Las dos migraciones solo suman (columnas,
  una tabla, valores de tipos enumerados), así que `push` no debería preguntar nada; el paso que sí pregunta es el
  del proyecto 2 (ver abajo).
- **Safari y un teléfono de verdad:** el recorrido fue en Chromium con un contexto de celular. La miniatura de
  video de la biblioteca en Safari quedó sin mirar (tarea 14).
- **Recuperar la contraseña por correo:** no existe todavía (no hay envío de correos). Queda abierto si, cuando
  exista, recuperar por correo debe sacar la marca (ruling de la tarea 5).
- **Un aviso que apareció algunas veces (resuelto):** en la suite completa bajo mucha carga, los tests «un borrado
  masivo no se lleva a las dos últimas dueñas de una clienta» y «una edición masiva no les quita el perfil a las dos
  últimas dueñas» (`asignaciones.test.ts`, del proyecto 2) pasaban pero dejaban un rechazo sin atender. La causa
  estaba en el test: `debeRechazar(payload.delete(...), Clase, await mensajeDeLaDuena(clienta))` arranca la operación
  antes de esperar el mensaje (una lectura a la base), y el manejador del rechazo se enganchaba recién después; si la
  operación rechazaba primero, Node lo informaba como rechazo sin atender. Ahora el mensaje se calcula en su propia
  línea antes de lanzar la operación. Se revisaron todos los tests de la rama buscando la misma forma y no hay otra.

### Decisiones del orquestador

Tomadas durante la ejecución sin preguntar, a revisar por Fabricio. Cada una con lo que cuesta si está mal.

1. La rama sale de `81b070d`, `nombre` va en las personas (DP2) y el botón «Cambiar contraseña» de Payload queda
   (DP12, D6). Si está mal: rebasar sobre `develop`, quitar un campo con una migración, o esconder el botón.
2. Se aceptaron todos los rulings del preflight tal como estaban escritos. Si alguno estaba mal, lo habría notado
   la revisión de su tarea.
3. Cuando otra persona le cambia la contraseña en forma directa a alguien con provisoria, se le sacan la marca, el
   vencimiento y la huella (D12). Si está mal, esa persona entra sin el cambio obligatorio, como pasa hoy con ese
   botón.
4. Las variables de los comandos se pasan con `env ${=E}` en zsh y el contrato pide confirmar `DATABASE_URI` antes
   de lanzar. Sin costo si está de más.
5. `permisos:clave-provisoria` usa la base del `.env` del entorno cuando no se le pasa otra, como
   `permisos:adoptar`. Si está mal, quien lo corre en su máquina obtiene una provisoria sobre su base local.
6. Una persona de clienta con varias clientas que sube un archivo sin decir de cuál lo deja en la clienta de su
   espacio, también por la API (antes: 400). Si está mal, un archivo cae en otra de sus clientas y se corrige
   desde la ficha.
7. `medios`, `videos` y `usuarios` no ofrecen edición ni borrado en lote en el panel. Si está mal, se pierden esas
   acciones en las tres listas.
8. Y además se cierran en el servidor: `PATCH` y `DELETE` con `where` responden 403 (contrato de la API). Si está
   mal, quien necesite cambiar muchos lo hace de a uno o con código de servidor.
9. El buscador ofrece «Subir fotos o videos» y «Restablecer una contraseña» solo con el permiso de esa acción. Si
   está mal, alguien que solo ve no encuentra el atajo.
10. Las secciones de `sitio-sabrina` llevan etiquetas en español (Portada, Sobre mí). Si está mal, se cambian
    textos.
11. Sin envío de correos, los textos del olvido de la contraseña piden a quien administra el espacio que la
    restablezca. Si está mal, se cambian dos textos cuando haya correo.
12. `/admin/forgot` no muestra el formulario de correo ni el botón «Enviar» mientras no haya correo. Si está mal, se
    vuelve a mostrar.
13. «Distinta de la provisoria» es una regla fija con ícono neutro, sin tilde: el navegador no conoce la
    provisoria. Si está mal, se pierde una pista visual que de todos modos no era cierta.
14. En la pantalla «sin acceso» se sacó «Volver al inicio» (llevaba a la misma pantalla) y queda «Salir». Si está
    mal, se agrega un botón.
15. La tabla de permisos queda de solo lectura, con el motivo a la vista, cuando quien mira no es dueño y el perfil
    ya tiene reservados (el servidor rechazaría cualquier cambio). Si está mal, se habilita con una línea.
16. Las casillas reservadas siguen con `disabled` nativo y el motivo en el aviso y en el nombre accesible. Si está
    mal, quien usa lector de pantalla y solo Tab no oye el motivo en la casilla.

### Diferidos

Lo que las revisiones encontraron y no se arregló. Lo que se llevó a una tarea posterior y se resolvió allí no se
repite (está en el registro de ejecución).

**Servidor y contraseña provisoria**
- La entropía de la provisoria es de unos 30 bits; alcanza con el bloqueo de Payload (5 intentos, 10 minutos).
- Los `POST` con cookie sí se revisan por origen: Payload suma `serverURL` a su lista `csrf`
  (`payload/dist/config/sanitize.js`) y descarta la cookie si el `Origin` no está en ella. El riesgo real es el
  contrario: si `PAYLOAD_SERVER_URL` no es el origen público del panel, todo pedido con cookie del panel (guardar la
  preferencia del espacio y del menú, restablecer, `clave-nueva`) pierde la sesión. Ver los pasos de despliegue.
- Carrera entre `clave-nueva` y un restablecimiento simultáneo; impacto bajo.
- El hook de D12 escribe los tres campos vacíos aunque la persona no estuviera marcada (sin efecto).
- Ante un error, el comando del dueño muestra solo el mensaje, sin la pila.
- Validador de entero repetido entre `horasDeClaveProvisoria` y `maximoDePersonas`.

**Espacio y filtro**
- `clientasExistentes` trae todos los ids en cada pedido, también para alcance `asignadas`; el espacio se resuelve
  varias veces por pedido.
- Una lectura fallida queda en la caché del pedido como promesa rechazada (mismo patrón que `persona.ts`).
- La clienta por defecto de un archivo lee preferencia y clientas en cada alta, también del sistema y la carga
  inicial.
- Un cajón de subida del editor del sitio de la clienta A abierto desde el espacio B puede salir vacío (va con el
  editor del sitio, parte 2).
- El test de configuración del lote recorre una lista escrita a mano, no «toda colección con `baseFilter`».

**Pantallas**
- La biblioteca no pagina ni usa miniaturas (las miniaturas necesitan `imageSizes` y una migración); quitar el
  origen de las URLs supone que el mismo CMS sirve los archivos; un archivo con tipo vacío se rechaza como «solo
  fotos y videos»; soltar fuera de la zona abre el archivo en el navegador.
- El título de la pestaña de `/admin/unauthorized` es el de Payload y el de `/admin/equipo` es fijo.
- El menú desplegable no busca por letra y Espacio no activa sus enlaces; `aria-expanded` del buscador es
  constante; todos los ítems llevan `title` aunque el menú esté abierto.
- Todos los espacios de clienta dicen «Sitio a medida» (no hay campo de plan todavía).
- El catálogo de permisos viaja al navegador en `puede` (no es secreto).
- Un segundo «Copiada» no se vuelve a anunciar; el cableado de reabrir el diálogo de restablecer se prueba solo
  en el navegador.
- `FormularioClaveNueva` importa todos los textos del panel en el cliente; la redirección al ingreso se arma en dos
  lugares.
- `primeraFotoDelSitio` toma la primera clave `imagen` en un orden que Payload no garantiza.
- La lista `usuarios` de Payload (a la que se llega con `?notFound=`) pide `/api/perfiles` y recibe 403 para quien
  no tiene `perfiles.ver` (visto en el recorrido; las listas propias no lo hacen).
- `panel.css` creció mucho en un bloque; conviene separarlo. Un selector redundante (`panel.css:864`) y un
  `border-radius` de 16px suelto en lugar de un token.
- Los avisos `emailSent` y similares de Payload no se revisaron en español; dos claves fuera de orden en
  `textos.ts`.

**Tests**
- Un test de etiqueta de `nombre` no puede fallar (fijación pedida por el plan).
- El test del `down()` de `parametros` no fija que sobreviva otra clave del mismo perfil; un test de `parametros`
  depende del orden.
- El id 99999 como inexistente depende de una base fresca; la suite imprime «ERROR: falla simulada» y los 400
  nuevos salen como ERROR con pila.
- Un test promete un orden que no puede comprobar (provisoria de 12 o más); propagación innecesaria en
  `clave-provisoria.test.ts:513`; un test arma el `file` de la API local a mano.
- Sin test: el filtro `user.relationTo` de `espacio.ts`, la guarda del id indefinido de la ficha, el marcado de la
  regla fija de la contraseña nueva, y `showError ? errorMessage : null` de la tabla de permisos.
- «Nunca dibuja ninguna contraseña» promete más de lo que prueba; títulos de tests de la tabla nombran personas en
  vez de permisos; comentario mal redactado en `tabla-de-permisos.test.ts:192`.
- Casts evitables: `(clienta as number)`, `slugDelGlobal as "sitio-sabrina"` (se rompe en silencio con un segundo
  global), `req.user` en `InicioDeAxs`. Ids fijos que suponen una sola tabla de permisos por página.
  `split(".")` depende del formato `recurso.accion` (lo cubre un test).

### Parte 2

Va con el proyecto 3 (biblioteca de secciones), porque ese proyecto rehace el contenido del sitio: el editor del
sitio en pestañas con vista del sitio al costado, paletas para elegir, íconos que se eligen viéndolos, y los atajos
por sección del resumen («Cambiar la portada», «Ordenar mis reels»). Con ella se revisa el cajón de subida entre
espacios (Diferidos).

### Pedidos después del cierre

Fabricio los pidió el 2026-12-15, probando el panel. Los cinco ajustes chicos de esa prueba ya están hechos (D17).
Estos tres son de fondo y van con la parte 2 y el proyecto 3:

- **Vista previa del sitio mientras se edita.** Ver el sitio de la clienta al costado del formulario, que se
  actualice con lo que se escribe antes de guardar (parte 2: el editor del sitio en pestañas con vista al costado).
- **Bloque libre de enlaces.** Un bloque donde la clienta suma redes sociales y cualquier otro enlace, con texto
  libre, selector de ícono y el hipervínculo. Hoy `redes` es un array fijo de ícono, etiqueta y URL escritos a
  mano; el bloque libre lo reemplaza (proyecto 3, biblioteca de secciones).
- **Cómo se editan las secciones exclusivas de un sitio a medida.** Una sección que existe solo en el sitio de una
  clienta (diseño propio) necesita su esquema y su componente de edición, registrados solo para ese sitio: hay que
  decidir dónde viven y cómo los carga el panel sin mezclarlos con la biblioteca común (proyecto 3).

### Para pasar tu entorno local

Antes, si tu `axs_cms` todavía tiene el modelo anterior (la tarea 6 vio la columna `rol` el 2026-12-15), seguí los
pasos del proyecto 2 en «Para pasar tu entorno local» de `docs/auditoria/cambios/2026-12-feat-perfiles-y-permisos/README.md`.
Después:

1. Arrancar el CMS en desarrollo: `push` suma lo de este cambio (`nombre` y los tres campos de la provisoria en
   `usuarios`, la acción `claveProvisoria`, la tabla `parametros` y las dos claves nuevas del tipo de los
   permisos). Son solo agregados.
2. Nadie tiene `parametros.ver` ni `parametros.editar` salvo el Dueño de Axs (un perfil protegido tiene todo lo de
   su tipo). Si otra persona de Axs tiene que ver o editar los parámetros, sumale esas claves a su perfil desde
   Perfiles.
3. El valor de `horasDeClaveProvisoria` nace en 24.
4. Para volver al contenido de referencia del sitio: `pnpm --filter @axs/cms cms:seed` (reescribe todo el contenido
   del sitio).
5. `PAYLOAD_SERVER_URL` tiene que ser el origen del panel tal como lo abrís en el navegador (por defecto
   `http://localhost:3001`). Si abrís el panel en otro puerto, cambiala: con otro origen, los pedidos con cookie del
   panel (preferencias, restablecer, `clave-nueva`) pierden la sesión.

**Para una base que manejan las migraciones (staging o producción):** `payload migrate` con `NODE_ENV=production`
aplica las dos migraciones de este cambio, `20261215_023734_panel_personas` y `20261215_025047_parametros`, después
de las del proyecto 2. Las personas que ya existían quedan sin marca (`debe_cambiar_clave` en `false`). Igual que
arriba, solo el Dueño de Axs tiene los permisos de parámetros. En cada despliegue, `PAYLOAD_SERVER_URL` tiene que
ser el origen público del panel (por ejemplo `https://cms.ejemplo.com.ar`): Payload lo usa como origen permitido de
los pedidos con cookie, y con otro valor el panel pierde la sesión al guardar preferencias, restablecer o poner la
clave nueva. Este orden sale de las pruebas sobre bases
`axs_verif_*`; nadie lo corrió contra un despliegue real.
