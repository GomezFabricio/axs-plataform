# @axs/secciones

El catálogo compartido de secciones, el renderizador, las paletas (como variables CSS) y los componentes básicos
(`Icono`, `Reveal`). Lo usan todos los sitios; un sitio a medida le suma sus exclusivas con `combinarRegistros`.
El paquete no importa CSS (`"sideEffects": false`) ni escribe un color, un texto visible ni una fuente: todo eso
lo pone el sitio. Los tests lo hacen cumplir.

## Qué tiene que poner un sitio que use el paquete

1. **Las fuentes.** Dos variables CSS en `<html>`: `--fuente-titulos` y `--fuente-texto`. Con `next/font` es el
   `variable` de cada fuente. Si falta una, el navegador hereda la del documento (no se rompe, se ve distinto).
2. **Los radios.** `--radio-sm`, `--radio-lg` y `--radio-pill` en `:root`. Si falta alguno, la sección usa el
   respaldo de hoy (`RESPALDO_DE_LOS_RADIOS`: 12px, 20px y 999px), nunca esquinas cuadradas. Un sitio con otro
   carácter los define distinto.
3. **La paleta.** `variablesDePaleta(paleta)` en el `style` de `<html>` (`@axs/secciones/paletas`).
4. **Los íconos.** `Icono` solo escribe las clases `ph-<peso> ph-<nombre>`: el sitio instala `@phosphor-icons/web`
   (no `@phosphor-icons/react`) y carga la hoja de cada peso que use: `@phosphor-icons/web/light`, `/regular` y
   `/fill` (`Icono` acepta los tres).
5. **React 19.** La regla de mobile de «Sobre mí» va en un `<style href precedence>`, que React 19 sube al `<head>`
   una sola vez.
6. **El margen de los saltos.** Cada sección tiene `id` (su ancla). Si el sitio tiene una cabecera fija, el salto
   la tapa a menos que el sitio ponga, por ejemplo, `:where(section[id]) { scroll-margin-top: 5.5rem; }`.
7. **`transpilePackages`** con `@axs/secciones` y `@axs/cms-client` (se distribuyen como TypeScript).

`TOKENS_QUE_PONE_EL_SITIO` lista las variables de los puntos 1 y 2. El test `tokensDelSitio.test.ts` exige que
todo `var(--x)` de las secciones sea de la paleta o esté en esa lista; cada sitio comprueba que define las suyas
(el de Sabrina: `tests/tokensDelPaquete.test.ts`).

## Qué ruta importar

- `@axs/secciones/acciones` y `@axs/secciones/basicos`: las rutas **livianas**, para componentes `"use client"`
  (enlaces, formulario, `hayArchivo`; `Icono` y `Reveal`). No arrastran Zod ni el renderizador.
- `@axs/secciones`: la entrada completa (renderizador, registro de catálogo, paletas), solo en el servidor.
- `@axs/secciones/paletas`: las paletas, sin React.
- `@axs/secciones/guardias`: los detectores de los tests de cada sitio (texto escrito, color escrito, lo que llega
  al navegador). Un sitio nuevo escribe su `describe` con ellos y no copia ninguno.
