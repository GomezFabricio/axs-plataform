# Biblioteca de secciones

**Tipo:** feat
**Estado:** diseño escrito (2026-12-13); plan escrito y puesto al día el 2026-12-17 (27 tareas,
sin empezar)
**Nivel de ceremonia:** Completo
**Estructural:** true (cambia el modelo de contenido del CMS, el contrato de la API y la forma
de armar los sitios)
**Rama:** `feat/biblioteca-de-secciones`, desde la punta de `feat/panel-espacios` (`4fc7b4e`), que
ya trae perfiles y permisos y la parte 1 del panel. Será el PR 7 de una cadena (los PR 1 a 6 están
abiertos, con el CI en verde) y se abre contra `feat/panel-espacios`.
**Áreas afectadas:** `packages/secciones/` (nuevo), `packages/cms-client/`,
`apps/cms/src/collections/`, `apps/cms/src/globals/`, `apps/cms/src/secciones/` (nuevo),
`apps/cms/src/app/api/sitios/`, `apps/cms/src/permisos/`, `apps/cms/src/panel/`,
`apps/cms/src/claves/`, `apps/cms/src/seed/`,
`apps/cms/src/migrations/`, `apps/cms/tests/`, `sites/influencers/sabrina/`,
`docs/arquitectura/`, `docs/anti-ia-principios.md`

---

## Qué

Convertir el contenido del sitio en una lista ordenada de secciones con variantes, más los
ajustes del sitio (paleta, estilo de animación, bandera de descuento, SEO). Sumar borrador,
vista previa, publicación y vuelta a una versión anterior. Rehacer el sitio de Sabrina encima,
sin que el público note la diferencia. Es el proyecto 3 del orden de
`docs/modelo-de-negocio.md`.

## Por qué

- El modelo de negocio le da a la clienta el poder de elegir variante, orden, paleta y estilo de
  animación entre opciones ya diseñadas. Hoy el orden y la presencia de cada sección son código.
- Hoy el contenido vive en un global único, `sitio-sabrina`: una clienta nueva pide código y una
  migración. El alta sola (proyecto 6) necesita que un sitio sea un dato.
- Los moldes por rubro (proyecto 4, y después perfumerías) se arman con las secciones de esta
  biblioteca. Si las secciones no se comparten como código, cada molde las rehace.
- De paso se cierran combinaciones que el panel ya permite y que hoy se ven rotas: un segundo
  testimonio destacado desaparece de la página, un ícono mal escrito no se ve, un enlace de redes
  no se valida.

## Alcance

**Entra:** el paquete compartido de secciones con su renderizador, las paletas y los estilos de
animación; la colección `sitios` con sus secciones en bloques; los moldes declarados en código;
el molde propio de Sabrina; una segunda variante de preguntas frecuentes; una paleta alternativa
para Sabrina; la bandera de descuento; el SEO editable; la acción de una sección; borrador,
vista previa, publicación y versiones; el permiso `sitio.publicar`; la mudanza del contenido de
Sabrina en cuatro pasos; los tests del paquete y del sitio; el ADR que reemplaza al ADR-002; la
separación de las reglas anti-IA generales y las propias de Sabrina. Y la parte 2 del panel por
espacios, con los pedidos de Fabricio del 15 y del 17 de diciembre: el editor del sitio en
pestañas con el sitio al costado que cambia mientras se escribe, paletas e íconos que se eligen
viéndolos, enlaces libres en el pie, miniaturas de los videos, el mínimo de 10 caracteres de la
contraseña por todos los caminos, y el menú, el resumen y la biblioteca del panel leyendo el sitio
de la colección.

**No entra:** la aplicación de sitios genéricos, los moldes de otros rubros, la cantidad de
lugares por molde, los precios promocionales, las secciones de lujo, el estilo `expresiva`, los
permisos por sección, el envío real del formulario de contacto y los módulos de tienda y turnos.

## Documentos

- `diseño.md`: el diseño (la sección 22 suma lo que entró el 2026-12-17).
- `decisiones.md`: quién decidió qué y por qué.
- `tareas.md`: el plan, en dos fases; la fase 1 (tareas 0 a 12) se puede fusionar sola.
- Fuera de git: el preflight del plan, con las preguntas para Fabricio, en
  `.superpowers/sdd/tareas-2026-12-feat-biblioteca-de-secciones/preflight.md`.

## Parámetros

Este cambio no suma parámetros editables. El tope de reels (8) sigue siendo una constante a la
espera del panel de parámetros, como dejó la pasarela de reels. Ver `diseño.md`, sección 16,
sobre las paletas.

## Riesgos

- **Aislamiento:** una colección nueva con versiones abre caminos de lectura que hoy no existen.
  Payload deja leer las versiones a cualquiera con sesión si no se le pone una regla.
- **Datos:** el contenido real de Sabrina se muda de modelo. Se hace en cuatro pasos y se prueba
  primero sobre una base con contenido cargado.
- **Lo que ve el público:** el sitio se rehace por dentro y tiene que verse igual. Se compara con
  capturas antes y después.
- **La vista al costado:** arma contenido con datos que manda el navegador. Nunca usa un archivo de
  otro cliente, saca el cliente y el molde de lo guardado y pide el mismo token que la vista previa.
- **El ingreso:** el mínimo de la contraseña toca crear, editar y restablecer personas.
