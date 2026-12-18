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
3. **La paleta.** `variablesDePaleta(paleta)` en el `style` de `<html>` (`@axs/secciones/paletas`). Un sitio de un
   molde genérico toma la paleta de `PALETAS[ajustes.paleta]`: trae solo los tokens del catálogo
   (`TOKENS_DEL_CATALOGO`, los que piden las secciones de catálogo y los básicos) y sale de una base de 24 valores con
   `armarPaletaDelCatalogo`; si la clave no tiene valores, no dibuja. El sitio de Sabrina toma la suya de
   `PALETAS_DE_SABRINA`, con los 76 tokens, porque sus exclusivas pintan con el resto.
4. **Los íconos.** `Icono` solo escribe las clases `ph-<peso> ph-<nombre>`: el sitio instala `@phosphor-icons/web`
   (no `@phosphor-icons/react`) y carga la hoja de cada peso que use: `@phosphor-icons/web/light`, `/regular` y
   `/fill` (`Icono` acepta los tres).
5. **React 19.** La regla de mobile de «Sobre mí» va en un `<style href precedence>`, que React 19 sube al `<head>`
   una sola vez.
6. **El margen de los saltos y el alto de la cabecera.** Cada sección tiene `id` (su ancla). Si el sitio tiene una
   cabecera fija, el salto la tapa a menos que el sitio ponga, por ejemplo, `:where(section[id]) { scroll-margin-top:
   5.5rem; }`. Además, lo que se queda quieto al bajar (el título de las preguntas abiertas) se para a
   `--alto-de-cabecera` del borde de arriba: el sitio lo define en `:root` con lo que tapa su cabecera y su aire. Si
   falta, vale `RESPALDO_DEL_ALTO_DE_CABECERA` (7.5rem).
7. **`transpilePackages`** con `@axs/secciones` y `@axs/cms-client` (se distribuyen como TypeScript).
8. **El estilo de animación.** `ProveedorDeMovimiento` (`@axs/secciones/basicos`) envuelve la página con el estilo
   del sitio (`ajustes.estiloDeAnimacion`) y pone `data-movimiento` en un contenedor que no ocupa lugar. Las secciones
   y los componentes del sitio preguntan si algo se mueve con `useSeMueve()` y con nada más (falso con `sin-animacion`
   o si el dispositivo pide menos movimiento); un sitio con smooth scroll no lo monta si es falso. En CSS, cada regla
   bajo `@media (prefers-reduced-motion: reduce)` vale también bajo `[data-movimiento="sin-animacion"]`. Sin
   proveedor, todo se mueve (estilo `suave`). `sin-animacion` también detiene la reproducción automática de los videos
   (la pasarela de reels de Sabrina no arranca sola y cambia de reel al instante): la persona puede reproducirlos a mano.

9. **La bandera.** `Bandera` (`@axs/secciones/basicos`) dibuja la franja de `ajustes.bandera` (el CMS ya dejó afuera la
   vencida): el sitio la pone arriba de todo, en el flujo de la página, solo si viene. Si el sitio tiene una cabecera fija,
   la corre mientras la franja se ve, sin escuchar el scroll: el de Sabrina la cuelga de un contenedor `sticky` de alto
   cero que va después de la franja (`components/Header.tsx`). La franja y el `principal` de `BotonDeAccion` van sobre
   `--acento-texto` con `--texto-sobre-acento`, que pasa AA en cada paleta (un test lo mide).

`TOKENS_QUE_PONE_EL_SITIO` lista las variables de los puntos 1, 2 y 6. El test `tokensDelSitio.test.ts` exige que
todo `var(--x)` de las secciones de catálogo y los básicos sea un token del catálogo o esté en esa lista; cada sitio comprueba que define las suyas
(el de Sabrina: `tests/tokensDelPaquete.test.ts`).

## Qué ruta importar

- `@axs/secciones/acciones` y `@axs/secciones/basicos`: las rutas **livianas**, para componentes `"use client"`
  (enlaces, formulario, `hayArchivo`; `Icono`, `Reveal`, `Bandera`, `BotonDeAccion` y el movimiento: `ProveedorDeMovimiento`,
  `useSeMueve`). No arrastran Zod ni el renderizador.
- `@axs/secciones`: la entrada completa (renderizador, registro de catálogo, paletas), solo en el servidor.
- `@axs/secciones/paletas`: las paletas, sin React.
- `@axs/secciones/guardias`: los detectores de los tests de cada sitio (texto escrito, color escrito, lo que llega
  al navegador). Un sitio nuevo escribe su `describe` con ellos y no copia ninguno.
- `@axs/secciones/dispositivo`: un `matchMedia` de mentira para los tests con DOM (`happy-dom`) de un sitio: el test
  enciende y apaga el pedido de menos movimiento y avisa del cambio.
