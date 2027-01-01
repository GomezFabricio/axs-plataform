# Cierre del sitio de Axs

**Tipo:** fix · **Estado:** en ejecución · **Rama:** `feat/cierre-sitio-de-axs`, sobre `feat/molde-comercios` (PR #15)

**Áreas afectadas:** `sites/axs`, `apps/cms` (bloques de la vidriera, semilla y una migración), `packages/cms-client`,
`packages/secciones`, `sites/genericos` (una foto de la muestra de comercios y las fotos de las muestras de Rocío y Acosta).

## Qué

Cierra lo que el expediente `2027-01-feat-sitio-de-axs` dejó diferido y que no depende de nadie de afuera:

- los Minor de la revisión final de la rama (M1, M2, M4, M6; M3 como comprobación a mano; M5 con su decisión);
- los textos de la maqueta aprobada que no tenían campo en el CMS (D87 a, D92 g, D114 k, D115 b);
- el `Dockerfile` del sitio sin copiar un archivo de la semilla para que compile;
- las capturas de los sitios de muestra que muestra la vidriera, sacadas de nuevo con las fotos actuales (la portada nueva de Tienda
  Costanera, D27 del molde de comercios) y la foto real de «Vení a probártelo»;
- las fotos reales de licencia libre de Rocío Villalba y Perfumería Acosta en lugar de los degradés de prueba (D7).

## Por qué

Fabricio, el 2027-01-01: «Si, subilo Y continua hasta terminar el sitio de axs».

## Fuera de alcance

Lo que depende de otros sigue en el `## Cierre` del expediente del sitio de Axs: los textos legales revisados por un abogado, los permisos
de Sabrina y de los dueños de decants, las fotos propias de cada clienta, el correo y el WhatsApp reales de Axs, el material del lujo subido
desde el panel real y todo lo del proyecto 8 (dominio, despliegue, mediciones contra el sitio publicado).

## Cierre

- **Capturas de las muestras:** `.superpowers/sdd/capturas/cierre/muestras/` (fuera de git). Es la carpeta que toma la carga de la semilla
  con `CARPETA_DE_CAPTURAS_DE_AXS`. Salieron iguales a las anteriores, porque no muestran la portada ni el local de Costanera (D6).
- **Fotos de Rocío y Acosta (D7):** commit `0ade40c`. 33 fotos de Unsplash en `sites/genericos/public/muestrario/` con su `FUENTES.md`. Las capturas
  de marca personal y perfumes de esa carpeta se sacaron de nuevo con ellas y ninguna muestra un degradé. Diferido: las tres fotos de «estilo
  de vida» de Rocío no tienen sección en el molde.
