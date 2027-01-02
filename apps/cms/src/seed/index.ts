import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { motivoParaNoSembrar } from "./barreraDeProduccion.js";
import { cargarElSitioDeDecants, carpetaProvisoriaDelEntorno } from "./decants.js";
import { cargarElSitioDeCostanera, cargarSitiosDeMuestra } from "./muestra.js";
import { seedSabrina } from "./sabrina.js";
import { cargarSitioDeAxs, carpetaDeCapturasDelEntorno } from "./sitioDeAxs.js";

/**
 * Runner del seed. Ejecutar con:
 *   pnpm --filter @axs/cms cms:seed
 *
 * Idempotente: re-correrlo no duplica clientes, archivos ni sitios. Reinicia el sitio de Sabrina: lo vuelve a
 * publicar con el contenido de referencia, aunque tenga cambios en el panel o un borrador más nuevo (ver
 * `seed/sabrina.ts`). Después carga los sitios de muestra de los moldes genéricos (el de comercios, Tienda Costanera, en último
 * lugar), que también vuelven a su contenido de referencia (ver `seed/muestra.ts`), y al final el sitio de decants, el sitio a medida de un negocio de decants (ver
 * `seed/decants.ts`) y, al último, el sitio de Axs, la vidriera de la plataforma, en borrador (ver `seed/sitioDeAxs.ts`).
 * Con `NODE_ENV=production` se niega: sale con 1 y un mensaje, sin conectarse a la base, salvo que se lo pida con
 *   pnpm --filter @axs/cms cms:seed -- --forzar
 * (ver `seed/barreraDeProduccion.ts`). Corrido por error contra producción, pisaría lo publicado de verdad.
 * Requiere DATABASE_URI y PAYLOAD_SECRET en el entorno (leer de .env antes de invocar).
 * El sitio de decants se carga con la carpeta provisoria de `.superpowers/sdd/rediseno/decants-provisorio/` de esta copia; desde
 * otra copia del repositorio (que no tiene `.superpowers/`), se le pasa la de la copia principal con
 *   CARPETA_PROVISORIA_DE_DECANTS=<ruta> pnpm --filter @axs/cms cms:seed
 * (absoluta, o relativa a donde se escribe el comando; ver `seed/decants.ts`). Si esa carpeta no existe o no tiene `catalogo.json`, sale con
 * 1 antes de conectarse a la base, sin cargar nada.
 * El sitio de Axs toma sus capturas de `sites/axs/pruebas/capturas/salida/` si existe (las deja el script de la tarea 8) y, si no, usa
 * las fotos de prueba de la aplicación genérica; desde otra copia del repositorio se le pasa la carpeta con
 *   CARPETA_DE_CAPTURAS_DE_AXS=<ruta> pnpm --filter @axs/cms cms:seed
 * (absoluta, o relativa a donde se escribe el comando). Si esa carpeta no existe, sale con 1 antes de conectarse a la base.
 * El sitio de Axs es el único que no se pisa al repetir la carga: si ya tiene una versión publicada, no toca ni lo publicado ni el borrador y lo dice
 * en el registro (los demás sitios de la carga vuelven a su contenido de referencia cada vez).
 */
async function main(): Promise<void> {
  // Antes de arrancar Payload: negarse no se conecta a la base ni cambia nada.
  const motivo = motivoParaNoSembrar(process.env["NODE_ENV"], process.argv.slice(2));
  if (motivo !== null) {
    console.error(motivo);
    process.exit(1);
  }

  // La carpeta provisoria de decants se revisa antes de conectarse: una pedida que no sirve frena sin cargar nada.
  const carpetaProvisoria = carpetaProvisoriaDelEntorno(process.env);
  // Y la de las capturas del sitio de Axs, por lo mismo.
  const capturasDeAxs = carpetaDeCapturasDelEntorno(process.env);

  const payload = await getPayload({ config: configPromise });

  payload.logger.info("Iniciando seed de Sabrina...");
  await seedSabrina(payload);
  // Después de Sabrina: los sitios de muestra de los moldes genéricos (`seed/muestra.ts`).
  payload.logger.info("Iniciando seed de los sitios de muestra...");
  await cargarSitiosDeMuestra(payload);
  // Y el de comercios, Tienda Costanera, con sus diez productos (`seed/muestra.ts`).
  const deComercios = await cargarElSitioDeCostanera(payload);
  payload.logger.info(`Sitio de muestra de Tienda Costanera publicado (sitio ${deComercios.id})`);
  // Al final, el sitio a medida de decants: con la carpeta provisoria (la de `CARPETA_PROVISORIA_DE_DECANTS` o la de
  // `.superpowers/sdd/rediseno/decants-provisorio/`) si está en esta máquina (las fotos de Higgsfield, las pirámides, la portada con giro
  // y la pasarela), y si no con los perfumes de prueba (ver `seed/decants.ts`).
  payload.logger.info("Iniciando seed del sitio de decants...");
  await cargarElSitioDeDecants(payload, { carpetaProvisoria });
  // Después de decants, que es uno de sus ejemplos: el sitio de Axs, con su cortesía, en borrador (ver `seed/sitioDeAxs.ts`).
  payload.logger.info("Iniciando seed del sitio de Axs...");
  await cargarSitioDeAxs(payload, { capturas: capturasDeAxs });
  payload.logger.info("Seed completado");

  process.exit(0);
}

// `payload run` termina el proceso apenas se resuelve la importación de este módulo: sin `await`
// el seed no llegaría a correr y el comando saldría con 0 sin hacer nada.
await main().catch((err: unknown) => {
  console.error("Error en el seed:", err);
  process.exit(1);
});
