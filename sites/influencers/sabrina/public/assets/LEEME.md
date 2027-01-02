# Imágenes del sitio de Sabrina

Los archivos `hero-1.svg`, `hero-2.svg`, `hero-3.svg`, `event-1.svg` y `event-2.svg` son
**placeholders on-brand** ("FOTO DE MUESTRA"), no las fotos finales.

## Por qué hay placeholders

Las imágenes reales viven en el proyecto de Claude Design ("Sabrina Portfolio"). No se
pudieron descargar por código: la herramienta de lectura del conector de diseño corta los
archivos en 256 KiB, y cada foto supera ese tamaño, así que llegaban truncadas (se veía solo
la franja superior de la imagen). No es un problema del diseño ni del sitio: es el límite de
descarga del tool.

## Cómo cargar las reales (cualquiera de estas opciones)

1. Bajar las 5 imágenes desde claude.ai/design (proyecto "Sabrina Portfolio", carpeta
   `assets/`) y dejarlas acá con el mismo nombre base pero extensión real (`.png`/`.webp`).
   Después actualizar las URLs en `packages/cms-client/src/fixtures/contenidoDeSabrina.ts`
   (`/assets/hero-1.svg` -> `/assets/hero-1.png`, etc.).

2. La vía definitiva según el PRD: el contenido (incluidas las fotos) llega desde el CMS
   (colección `medios`). Cuando Payload esté arriba, `obtenerSitio()` traerá las URLs
   reales y estos placeholders dejan de usarse.

Las fotos de hero conviene que sean recortes (PNG con transparencia) para el efecto de figura
sobre el fondo aireado; las de eventos son fotos completas.

# Reels de relleno

`reel-1.mp4` a `reel-5.mp4` y sus portadas `reel-1.jpg` a `reel-5.jpg` son **clips de relleno**,
no reels de Sabrina: un degradé de dos colores del sitio que gira despacio. Sirven para
desarrollar la sección de reels y para la carga inicial del CMS. Los reels reales se preparan
(MP4 de 10 a 15 segundos, menos de 10 MB) y se cargan desde el panel.

Cada clip: 720x1280, 6 segundos, 24 cuadros por segundo, H.264 `yuv420p`, una pista de audio
en silencio (AAC) y el índice al principio (`+faststart`). La portada es el primer cuadro.

Se generaron con ffmpeg 9 y bash, desde esta carpeta. Con la misma versión de ffmpeg salen
idénticos byte a byte:

```sh
i=1
for par in f3d9dd/d98ba0 fcf9f8/a8466a d98ba0/6e4b3a f3d9dd/8c6a55 a08573/f3d9dd; do
  c0=${par%/*}; c1=${par#*/}
  ffmpeg -hide_banner -loglevel error -y \
    -f lavfi -i "gradients=s=720x1280:r=24:d=6:c0=0x$c0:c1=0x$c1:speed=0.005:seed=$i" \
    -f lavfi -i "anullsrc=r=44100:cl=stereo" -t 6 \
    -c:v libx264 -pix_fmt yuv420p -c:a aac -b:a 32k -movflags +faststart \
    -map_metadata -1 -fflags +bitexact reel-$i.mp4
  ffmpeg -hide_banner -loglevel error -y -i reel-$i.mp4 -frames:v 1 -q:v 3 \
    -map_metadata -1 -fflags +bitexact reel-$i.jpg
  i=$((i+1))
done
```
