import { getPayload } from "payload";
import configPromise from "../../payload.config.js";
import { seedSabrina } from "./sabrina.js";

/**
 * Runner del seed. Ejecutar con:
 *   pnpm --filter @axs/cms cms:seed
 *
 * Idempotente: re-correrlo no duplica clientes, archivos ni sitios. Reinicia el sitio de Sabrina: lo vuelve a
 * publicar con el contenido de referencia, aunque tenga cambios en el panel o un borrador más nuevo (ver
 * `seed/sabrina.ts`).
 * Requiere DATABASE_URI y PAYLOAD_SECRET en el entorno (leer de .env antes de invocar).
 */
async function main(): Promise<void> {
  const payload = await getPayload({ config: configPromise });

  payload.logger.info("Iniciando seed de Sabrina...");
  await seedSabrina(payload);
  payload.logger.info("Seed completado");

  process.exit(0);
}

// `payload run` termina el proceso apenas se resuelve la importación de este módulo: sin `await`
// el seed no llegaría a correr y el comando saldría con 0 sin hacer nada.
await main().catch((err: unknown) => {
  console.error("Error en el seed:", err);
  process.exit(1);
});
