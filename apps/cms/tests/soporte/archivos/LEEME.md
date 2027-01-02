# Archivos de muestra de los tests

Dos clips de un segundo, 64x114, sin audio, de un solo color. Los lee `videoDePrueba` en
`../fabricas.ts`; los tamaños grandes se arman en memoria a partir de `clip.mp4`, así que acá
no hace falta guardar ningún archivo pesado.

- `clip.mp4`: H.264, `yuv420p`, con el índice al principio (`+faststart`). Es el único formato
  que acepta la biblioteca de videos.
- `clip.mov`: el mismo clip en contenedor QuickTime (MOV), como los que graba un iPhone. La
  biblioteca de videos lo rechaza.

Se generaron con ffmpeg 9, desde esta carpeta:

```sh
ffmpeg -hide_banner -loglevel error -y -f lavfi -i color=c=0xc8785a:s=64x114:r=24:d=1 -an -c:v libx264 -pix_fmt yuv420p -movflags +faststart -map_metadata -1 -fflags +bitexact clip.mp4
ffmpeg -hide_banner -loglevel error -y -f lavfi -i color=c=0xc8785a:s=64x114:r=24:d=1 -an -c:v libx264 -pix_fmt yuv420p -map_metadata -1 -fflags +bitexact -f mov clip.mov
```
