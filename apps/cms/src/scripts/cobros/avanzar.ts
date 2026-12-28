import { getPayload } from "payload";
import configPromise from "../../../payload.config.js";
import { dependenciasDeCobros } from "../../cobros/proveedor.js";
import { avanzar } from "../../cobros/servicios/avanzar.js";
import { manejoDeLaBase, motivoParaNoArrancar } from "../manejoDeLaBase.js";
import { ahoraDeLaCorrida } from "./ahoraDeLaCorrida.js";

/**
 * Punto de entrada de `cobros:avanzar` (diseño de suscripciones y cobros, sección 10; DP8): la secuencia de impago, las renovaciones por
 * transferencia, los aumentos, los cupones que terminan, los cambios de plan pedidos y los resúmenes (`cobros/servicios/avanzar.ts`). Corre
 * una vez por día; lo programa el proyecto 8 (D44: no se cobra de verdad antes). Es un comando de servidor: no lo importa ningún archivo de
 * `src/app` ni `payload.config.ts`, así que no tiene ruta HTTP. Se corre desde la raíz del repo:
 *
 *     NODE_ENV=production DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=$(mktemp -d) PROVEEDOR_DE_PAGOS=mercadoPago MP_ACCESS_TOKEN=... MP_SECRETO_DE_AVISOS=... URL_DEL_SITIO_DE_AXS=... pnpm --filter @axs/cms cobros:avanzar
 *
 * Fuera de producción acepta `-- --ahora <ISO>` (por ejemplo `-- --ahora 2027-03-18T00:00:00-03:00`) para probar fechas a mano: la corrida
 * entera usa ese instante. Con `NODE_ENV=production` se rechaza y sale con 1 sin tocar nada (`ahoraDeLaCorrida`). Los cuidados de la base y
 * del `--` son los de `permisos:clave-provisoria` (cabecera de `src/scripts/claveProvisoria.ts`).
 *
 * Imprime un resumen sin datos de ninguna clienta y sale con 0; con 1 si alguna suscripción no se pudo avanzar (las demás sí se avanzaron:
 * la corrida siguiente vuelve a mirarla). Espera a `main()` con `await`: `payload run` termina el proceso apenas se resuelve la importación.
 */

async function main(): Promise<number> {
  let ahora: Date | null;
  try {
    ahora = ahoraDeLaCorrida(process.argv.slice(2), process.env);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
  const url = process.env["DATABASE_URI"];
  if (!url) {
    console.error("Falta DATABASE_URI: la base del CMS.");
    return 1;
  }
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), "NODE_ENV=production pnpm --filter @axs/cms cobros:avanzar");
  if (motivo) {
    console.error(motivo);
    return 1;
  }

  const payload = await getPayload({ config: configPromise });
  const deLaCorrida = dependenciasDeCobros(payload);
  const fijo = ahora;
  const deps = fijo === null ? deLaCorrida : { ...deLaCorrida, reloj: { ahora: () => new Date(fijo.getTime()) } };
  const resumen = await avanzar(payload, deps);
  console.log(`Suscripciones miradas: ${resumen.suscripciones}. Cambios de estado: ${resumen.cambiosDeEstado}. Renovaciones creadas: ${resumen.renovaciones}.`);
  console.log(
    `Aumentos y cupones: ${resumen.aumentos.avisos} correos, ${resumen.aumentos.montosCambiados} montos cambiados, ${resumen.aumentos.revisiones} revisiones.`,
  );
  console.log(`Resúmenes mensuales: ${resumen.reportes.mensuales}. Resumen semanal de Axs: ${resumen.reportes.semanal ? "sí" : "no"}. Sucesos entregados: ${resumen.sucesosEntregados}.`);
  const fallidas = resumen.fallidas + resumen.aumentos.fallidas;
  if (fallidas > 0) console.error(`No se pudieron avanzar ${fallidas}: están en el log y la corrida siguiente las vuelve a mirar.`);
  return fallidas > 0 ? 1 : 0;
}

await main().then(
  (codigo) => process.exit(codigo),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
