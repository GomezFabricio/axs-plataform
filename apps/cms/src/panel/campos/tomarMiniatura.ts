import { esMiniaturaValida, medidaDeLaMiniatura } from "../miniaturas";

/** El instante del video del que se toma el cuadro: el primero ya con imagen (el 0 suele ser negro). */
const INSTANTE_DEL_CUADRO = 0.1;

/** Cuánto se espera al navegador antes de rendirse: un video que no decodifica a veces no avisa con ningún error. */
const ESPERA_MAXIMA_EN_MS = 10000;

/** Las calidades que se prueban, de mejor a peor: un cuadro que no entra en el largo máximo se vuelve a codificar más liviano. */
const CALIDADES = [0.7, 0.5];

/**
 * Un cuadro del video como `data:image/jpeg;base64,...`, o null si el navegador no pudo (no decodifica el formato, el
 * cuadro no entra en el largo máximo, tardó demasiado). Nunca lanza: sin miniatura el video se guarda igual.
 *
 * Carga el video en un `<video muted playsInline>` sin insertarlo en la página, va al instante del cuadro, lo dibuja en
 * un `canvas` de `medidaDeLaMiniatura` y lo codifica en JPEG. `origen` es una dirección del mismo origen o una
 * `blob:` del archivo elegido: con otro origen el lienzo quedaría contaminado y el navegador se negaría a codificarlo.
 */
export function tomarMiniatura(origen: string): Promise<string | null> {
  return new Promise((resolver) => {
    const video = document.createElement("video");
    let terminado = false;

    const terminar = (resultado: string | null): void => {
      if (terminado) return;
      terminado = true;
      clearTimeout(plazo);
      video.removeAttribute("src");
      video.load();
      resolver(resultado);
    };
    const plazo = setTimeout(() => terminar(null), ESPERA_MAXIMA_EN_MS);

    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.addEventListener("error", () => terminar(null), { once: true });
    video.addEventListener(
      "loadedmetadata",
      () => {
        // Un video más corto que el instante del cuadro: la mitad. Sin duración conocida, el comienzo.
        const duracion = Number.isFinite(video.duration) ? video.duration : 0;
        video.currentTime = Math.min(INSTANTE_DEL_CUADRO, duracion / 2);
      },
      { once: true },
    );
    video.addEventListener("seeked", () => terminar(dibujarCuadro(video)), { once: true });
    video.src = origen;
  });
}

/** El cuadro actual del video como JPEG válido (`esMiniaturaValida`), o null. */
function dibujarCuadro(video: HTMLVideoElement): string | null {
  const { ancho, alto } = medidaDeLaMiniatura(video.videoWidth, video.videoHeight);
  if (ancho === 0) return null;
  try {
    const lienzo = document.createElement("canvas");
    lienzo.width = ancho;
    lienzo.height = alto;
    const contexto = lienzo.getContext("2d");
    if (contexto === null) return null;
    contexto.drawImage(video, 0, 0, ancho, alto);
    for (const calidad of CALIDADES) {
      const cuadro = lienzo.toDataURL("image/jpeg", calidad);
      if (cuadro !== "" && esMiniaturaValida(cuadro)) return cuadro;
    }
  } catch {
    // Un lienzo contaminado o sin memoria: sin cuadro.
  }
  return null;
}
