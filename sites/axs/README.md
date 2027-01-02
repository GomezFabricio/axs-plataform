# Sitio de Axs

La aplicación Next (App Router) con la que Axs vende sus sitios: paquete `@axs/sitio-axs`, puerto de desarrollo 3106. Nació en el
proyecto 6 (alta con vista previa) con el marco común y todo lo que cuelga de `/alta`; el proyecto 7 llena el resto de la vidriera.
La especificación es la sección 14 de `docs/auditoria/cambios/2027-01-feat-alta-con-vista-previa/diseño.md`; el contexto de diseño,
`PRODUCT.md`.

## Qué es del proyecto 6 y qué del 7

| Del proyecto 6 (ya está) | Del proyecto 7 (lo llena) |
|---|---|
| `app/(marco)/layout.tsx`: `<html lang="es-AR">`, la tipografía (Bricolage Grotesque), `PALETA_DE_AXS` en `<html>`, `CabeceraDeAxs` y `PieDeAxs` | La navegación de la cabecera (el hueco `children` de `CabeceraDeAxs`) y los enlaces del pie (el hueco de `PieDeAxs`) |
| `app/global-not-found.tsx` (el 404, con `experimental.globalNotFound`) | Toda otra página: inicio, planes, rubros, ejemplos, preguntas |
| Todo lo que cuelga de `/alta`: el formulario de cuatro preguntas, la consulta del plan a medida, `/alta/<clave>` (la vista previa con el pago), `/alta/abrir/<clave>`, `/alta/listo/<referencia>` y `/alta/condiciones` | `/legales/arrepentimiento`, que usa `pedirArrepentimiento` del CMS (el enlace ya está en la cabecera y el pie del marco) |
| `lib/textos.ts` con el test que prohíbe texto escrito en un `.tsx`; `lib/cms.ts` (las direcciones del CMS); `lib/paleta.ts` y `lib/fuentes.ts` | `robots.txt`, `sitemap.xml`, sus propios layouts raíz (`(vidriera)`, `(vista-previa)`) y su Dockerfile si lo necesita antes que el proyecto 8 |
| `lib/alta/direccion.ts`: `direccionDelAlta()` para armar enlaces tipados; `lib/alta/opciones.ts`: `leerLasOpcionesDelAlta()` (con su lectura guardada 60 s) para saber qué rubros están abiertos; `obtenerOpcionesDelAlta()` es la función de `@axs/cms-client` que usa por debajo | Usar esas dos funciones y no escribir a mano las direcciones del alta |

**Nada bajo `/alta/**` es del 7.** Esas rutas llevan `frame-ancestors 'none'` (nadie las enmarca) y `X-Robots-Tag: noindex, nofollow`.

## El contrato de `/alta`

`/alta?plan=<generico|aMedida>&rubro=<marcaPersonal|perfumes>&periodicidad=<mensual|anual>&cupon=<código de 6 a 20>`, todos opcionales.
Un valor desconocido, repetido, de un rubro cerrado o incompatible con el plan se descarta con una redirección 307 a la dirección con
solo lo válido: nunca un 404 ni un 500. Sin `plan`, la página es una lista de enlaces a los dos planes.

## Variables de entorno

| Variable | Dónde | Para qué |
|---|---|---|
| `URL_DEL_CMS` y `NEXT_PUBLIC_URL_DEL_CMS` | servidor y navegador | Dirección del CMS (`lib/cms.ts`) |
| `URL_BASE_DE_VISTA_PREVIA_GENERICOS` | **servidor, obligatoria** | La dirección de los sitios (`https://{slug}.<dominio>`; en desarrollo `http://{slug}.localhost:3102`). El proxy arma de ella `frame-src https://*.<dominio>` en cada pedido a `/alta/**`. Sin ella, o con un valor que no sirva, la vista previa no se dibuja dentro del marco (`frame-src 'none'`). La misma variable arma la dirección de la vista en el CMS |

El CMS necesita del lado suyo `URL_DEL_SITIO_DE_AXS` (CORS, la vuelta del pago y los correos), que además tiene que estar en
`URLS_DE_RETORNO_PERMITIDAS` del proyecto 5 con `https://`.

## Reglas de este sitio

- Todo texto visible sale de `lib/textos.ts` o del CMS (parámetros y condiciones); ningún `.tsx` escribe texto.
- Reglas anti-IA (`docs/anti-ia-principios.md`): sin em-dash, un solo acento, motion solo en el cambio de paso (opacidad y 8 px, 180 ms,
  ease-out, apagado con `prefers-reduced-motion`), íconos de Phosphor.
- Sin rastreadores de terceros: ni análisis, ni CAPTCHA, ni píxeles, ni fuentes de otro servidor (`next/font` las sirve desde el sitio).
- `agentRules: false` en `next.config.ts`: `next dev` no escribe un `AGENTS.md` en el árbol.

## Comandos

```
pnpm --filter @axs/sitio-axs dev        # http://localhost:3106
pnpm --filter @axs/sitio-axs test
pnpm --filter @axs/sitio-axs typecheck
pnpm --filter @axs/sitio-axs lint
pnpm --filter @axs/sitio-axs build
```

### Lo que mira el build (a mano, D123)

`pnpm test` no construye el sitio. Dos tests miran el build de producción: `tests/sinTerceros.test.ts` (ninguna página pide nada a
otro origen) y `tests/pesoDelInicio.test.ts` (el JavaScript del inicio, 235,8 KB comprimidos como máximo y sin Zod, D117 a). Sin
build, o con uno más viejo que el código del sitio o de los paquetes, se saltan con un aviso que dice «NO SE MIRÓ»; un salto no es un
verde. Para correrlos de verdad, construir contra un CMS (el local o uno de mentira) y exigir el build:

```
CMS_URL=http://localhost:3101 NEXT_PUBLIC_URL_DEL_CMS=http://localhost:3101 pnpm --filter @axs/sitio-axs build
EXIGIR_BUILD_DE_AXS=1 pnpm --filter @axs/sitio-axs exec vitest run tests/sinTerceros.test.ts tests/pesoDelInicio.test.ts
```

Con `EXIGIR_BUILD_DE_AXS=1`, sin build o con uno viejo, fallan. La simetría de las filas se mide aparte, en el navegador, contra el
servidor de producción: `PLAYWRIGHT_CORE=<carpeta de playwright-core 1.59.1> node pruebas/simetriaDeLasFilas.mjs --url <dirección>`.
