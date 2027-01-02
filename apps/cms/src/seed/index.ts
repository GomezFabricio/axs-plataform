import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { motivoParaNoSembrar } from "./barreraDeProduccion.js";
import { cargarElSitioDeCasaBenitez } from "./casaBenitez.js";
import { cargarElSitioDeDecants } from "./decants.js";
import { cargarSitiosDeMuestra } from "./muestra.js";
import { seedSabrina } from "./sabrina.js";

/**
 * Runner del seed. Ejecutar con:
 *   pnpm --filter @axs/cms cms:seed
 *
 * Idempotente: re-correrlo no duplica clientes, archivos ni sitios. Reinicia el sitio de Sabrina: lo vuelve a
 * publicar con el contenido de referencia, aunque tenga cambios en el panel o un borrador más nuevo (ver
 * `seed/sabrina.ts`). Después carga los sitios de muestra de los moldes genéricos, que también vuelven a su contenido
 * de referencia (ver `seed/muestra.ts`), después Casa Benítez, la demo a medida de una perfumería (ver `seed/casaBenitez.ts`), y al final
 * el sitio de decants, el sitio a medida de un negocio de decants (ver `seed/decants.ts`).
 * Con `NODE_ENV=production` se niega: sale con 1 y un mensaje, sin conectarse a la base, salvo que se lo pida con
 *   pnpm --filter @axs/cms cms:seed -- --forzar
 * (ver `seed/barreraDeProduccion.ts`). Corrido por error contra producción, pisaría lo publicado de verdad.
 * Requiere DATABASE_URI y PAYLOAD_SECRET en el entorno (leer de .env antes de invocar).
 */
async function main(): Promise<void> {
  // Antes de arrancar Payload: negarse no se conecta a la base ni cambia nada.
  const motivo = motivoParaNoSembrar(process.env["NODE_ENV"], process.argv.slice(2));
  if (motivo !== null) {
    console.error(motivo);
    process.exit(1);
  }

  const payload = await getPayload({ config: configPromise });

  payload.logger.info("Iniciando seed de Sabrina...");
  await seedSabrina(payload);
  // Después de Sabrina: los sitios de muestra de los moldes genéricos (`seed/muestra.ts`).
  payload.logger.info("Iniciando seed de los sitios de muestra...");
  await cargarSitiosDeMuestra(payload);
  // Al final, la demo a medida de perfumerías: usa los mismos productos de demostración que Perfumería Acosta.
  payload.logger.info("Iniciando seed de Casa Benítez...");
  await cargarElSitioDeCasaBenitez(payload);
  // Y el sitio a medida de decants: con las fotos provisorias de `.superpowers/sdd/decants/` si están en esta máquina, y si no con
  // los perfumes de prueba (ver `seed/decants.ts`).
  payload.logger.info("Iniciando seed del sitio de decants...");
  await cargarElSitioDeDecants(payload);
  payload.logger.info("Seed completado");

  process.exit(0);
}

// `payload run` termina el proceso apenas se resuelve la importación de este módulo: sin `await`
// el seed no llegaría a correr y el comando saldría con 0 sin hacer nada.
await main().catch((err: unknown) => {
  console.error("Error en el seed:", err);
  process.exit(1);
});
