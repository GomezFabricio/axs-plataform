/**
 * Captura de los rechazos sin manejar que deja Payload al cortar una subida por el tope de
 * tamaño. La usan los archivos de test que suben archivos de más de 10 MB (fotos y videos).
 *
 * Los dos rechazos sin manejar que deja Payload al cortar un archivo por superar el tope: el de
 * su propio control de tamaño y el de busboy al quedar el formulario a medias. Cuál de los dos
 * llega, o si llegan ambos, depende del sistema: en macOS se vio el segundo y en el Linux del CI
 * el primero.
 *
 * Vuelto a comprobar en Payload 3.93.0 sobre macOS: ya no llega ningún rechazo sin manejar (tres
 * corridas, esperando 12 segundos tras el 413). En Linux no se pudo comprobar, así que la captura
 * se mantiene hasta ver el CI; si tampoco llega ahí, se puede quitar junto con la espera.
 *
 * Cada archivo de test carga su propia copia de este módulo, así que la lista de rechazos
 * recogidos es de ese archivo.
 */
export const RECHAZOS_CONOCIDOS_DEL_TOPE = ["File size limit has been reached", "Unexpected end of form"];

/**
 * Al cortar un archivo por superar el tope, Payload responde 413 y su parser de multipart deja
 * después alguna promesa rechazada sin manejar. Es un defecto de la librería, ajeno a este CMS,
 * pero Vitest lo cuenta como error de la corrida. Mientras dura el archivo, estos listeners lo
 * recogen en `rechazosSinManejar`; `afterAll` exige que todo lo recogido sea exactamente uno de
 * los mensajes conocidos, así cualquier otro rechazo inesperado sigue fallando.
 */
export const rechazosSinManejar: string[] = [];
let escuchasOriginales: NodeJS.UnhandledRejectionListener[] = [];

export function empezarACapturarRechazosSinManejar(): void {
  escuchasOriginales = process.rawListeners("unhandledRejection") as NodeJS.UnhandledRejectionListener[];
  process.removeAllListeners("unhandledRejection");
  process.on("unhandledRejection", (motivo) => {
    rechazosSinManejar.push(motivo instanceof Error ? motivo.message : String(motivo));
  });
}

export function dejarDeCapturarRechazosSinManejar(): void {
  process.removeAllListeners("unhandledRejection");
  for (const escucha of escuchasOriginales) process.on("unhandledRejection", escucha);
}

/**
 * Da tiempo a que el parser termine de cortar la subida, que se nota porque llega su rechazo. No
 * es una pausa fija: vuelve apenas llega, y si no llega (como en macOS con Payload 3.93.0) sigue
 * hasta el tope de 1 segundo. El tope solo acota cuánto se le da a Payload antes de contar
 * documentos y archivos: la captura sigue instalada durante todo el archivo y `afterAll` la
 * revisa, así que un rechazo que llegue más tarde igual se detecta.
 */
export async function esperarCierreDelParser(rechazosPrevios: number): Promise<void> {
  const limite = Date.now() + 1_000;
  while (rechazosSinManejar.length <= rechazosPrevios && Date.now() < limite) {
    await new Promise((resolver) => setTimeout(resolver, 20));
  }
}
