# Molde de comercios

**Tipo:** feat
**Estado:** diseño aprobado por Fabricio (2026-12-31, D11); plan escrito, esperando su aprobación
**Nivel de ceremonia:** Completo
**Estructural:** true (suma un molde genérico y un rubro, con su migración de valores; el producto
deja de exigir datos de perfume en los sitios de comercios)
**Rama:** `feat/molde-comercios`, desde `feat/sitio-de-axs` (`6a85092`, PR #14), porque toca los rubros
del sitio de Axs.
**Áreas afectadas:** `packages/cms-client/src/catalogo/` (clave, molde, plantilla y productos de
ejemplo `comercios`; el sitio de Axs), `packages/cms-client/src/alta/`, `packages/secciones/src/catalogo/`
(la marca y los textos del producto), `apps/cms/src/collections/` (`Productos`, `Altas`, `Sitios`),
`apps/cms/src/globals/Parametros.ts`, `apps/cms/src/secciones/`, `apps/cms/src/altas/`,
`apps/cms/src/panel/`, `apps/cms/src/seed/`, `apps/cms/src/migrations/`, `sites/genericos/`,
`sites/axs/`, `docs/arquitectura/overview.md`

**Autoridad:** Fabricio, el 2026-12-30 y el 2026-12-31 (ver `decisiones.md`, D1 a D3). Las decisiones de
producto que tomó el diseño llevan la marca `[a confirmar por Fabricio]`.

---

## Qué

Un tercer rubro del plan genérico, **comercios**, para cualquier comercio que vende productos u
ofrece servicios con precio: ropa, calzado, accesorios, barbería, regalería. Trae su molde, su
plantilla con productos de ejemplo, su lugar en el alta y su página en el sitio de Axs.

## Por qué

Fabricio, el 2026-12-30: perfumerías es demasiado nicho para ser uno de los dos rubros que muestra
el sitio de Axs. Cambiarle solo el nombre no alcanza: el producto está armado para perfumes (casa,
notas, familia olfativa, fotos del decant). Comercios es la vidriera de cualquier negocio y la base
sobre la que se monta el módulo de tienda (proyectos 10 a 13 de `docs/modelo-de-negocio.md`).

## Alcance

Entra: la clave y el molde `comercios`; el producto de un sitio de comercios sin datos de perfume y
con la marca opcional; la plantilla y sus productos de ejemplo; el alta; los sitios genéricos; el
sitio de Axs con comercios como rubro y perfumerías como un caso de comercios; la migración.

No entra: carrito, pago, stock, variantes, códigos de descuento y turnos (proyectos 10 a 13);
secciones nuevas; paletas nuevas; secciones de lujo. Perfumerías no cambia.

Diseño: `diseño.md`. Decisiones: `decisiones.md`.
