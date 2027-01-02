import type { Payload } from "payload";
import { cargarContenidoDeSabrina } from "./contenidoDeSabrina";

/**
 * La carga inicial del cliente Sabrina (`cms:seed`): el cliente, sus fotos y sus videos de referencia, y su
 * sitio en la colección `sitios`, publicado con el contenido de referencia (`cargarContenidoDeSabrina`). Pasa
 * por los mismos hooks que cualquier guardado del sitio.
 *
 * Idempotente: re-correrlo no duplica clientes, archivos ni sitios. **Reinicia el contenido del sitio:** si
 * Sabrina ya tiene su sitio, lo vuelve a dejar publicado con el contenido de referencia (lo que se cambió en el
 * panel se pierde de lo publicado; las versiones anteriores quedan y se pueden restaurar). Hasta la tarea 19 la
 * carga escribía el global `sitio-sabrina` y lo copiaba, sin tocar un sitio que ya existiera.
 */
export async function seedSabrina(payload: Payload): Promise<void> {
  const sitio = await cargarContenidoDeSabrina(payload);
  payload.logger.info(`Sitio de Sabrina publicado con el contenido de referencia (sitio ${sitio.id})`);
}
