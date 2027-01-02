import { getPayload } from "payload";
import configPromise from "../../../payload.config.js";
import { dependenciasDeCobros } from "../../cobros/proveedor.js";
import { conciliar } from "../../cobros/servicios/conciliar.js";
import { manejoDeLaBase, motivoParaNoArrancar } from "../manejoDeLaBase.js";
import { ahoraDeLaCorrida } from "./ahoraDeLaCorrida.js";

/**
 * Punto de entrada de `cobros:conciliar` (diseño de suscripciones y cobros, sección 10; DP8): pone de acuerdo lo guardado con lo que dice
 * Mercado Pago (`cobros/servicios/conciliar.ts`). Corre cada hora; lo programa el proyecto 8 (D44: no se cobra de verdad antes). Es un
 * comando de servidor: no lo importa ningún archivo de `src/app` ni `payload.config.ts`, así que no tiene ruta HTTP. Se corre desde la raíz
 * del repo:
 *
 *     NODE_ENV=production DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=$(mktemp -d) PROVEEDOR_DE_PAGOS=mercadoPago MP_ACCESS_TOKEN=... MP_SECRETO_DE_AVISOS=... URL_DEL_SITIO_DE_AXS=... pnpm --filter @axs/cms cobros:conciliar
 *
 * Fuera de producción acepta `-- --ahora <ISO>` (por ejemplo `-- --ahora 2027-03-18T00:00:00-03:00`) para probar fechas a mano: la corrida
 * entera usa ese instante. Con `NODE_ENV=production` se rechaza y sale con 1 sin tocar nada (`ahoraDeLaCorrida`). Los cuidados de la base y
 * del `--` son los de `permisos:clave-provisoria` (cabecera de `src/scripts/claveProvisoria.ts`).
 *
 * Imprime un resumen sin datos de ninguna clienta y sale con 0; con 1 si algo no se pudo conciliar (lo demás sí: la corrida siguiente lo
 * vuelve a mirar). Si otra conciliación tiene el candado de la corrida, no hace nada, lo dice y sale con 0. Espera a `main()` con `await`: `payload run` termina el proceso apenas se resuelve la importación.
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
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), "NODE_ENV=production pnpm --filter @axs/cms cobros:conciliar");
  if (motivo) {
    console.error(motivo);
    return 1;
  }

  const payload = await getPayload({ config: configPromise });
  const deLaCorrida = dependenciasDeCobros(payload);
  const fijo = ahora;
  const deps = fijo === null ? deLaCorrida : { ...deLaCorrida, reloj: { ahora: () => new Date(fijo.getTime()) } };
  const resumen = await conciliar(payload, deps);
  if (resumen.otraCorridaEnCurso) {
    // No es una falla: la que está corriendo hace lo mismo. Si pasa seguido, una corrida tarda más que el intervalo que la programa.
    console.log("Otra conciliación está corriendo: esta no hizo nada.");
    return 0;
  }
  console.log(`Avisos reprocesados: ${resumen.avisosReprocesados}. Pagos nuevos: ${resumen.pagosNuevos}. Revisiones abiertas: ${resumen.revisionesAbiertas}.`);
  console.log(
    `Cancelaciones repetidas: ${resumen.cancelacionesRepetidas}. Pedidos completados: ${resumen.pedidosCompletados}. Sucesos entregados: ${resumen.sucesosEntregados}.`,
  );
  if (resumen.fallidas > 0) console.error(`No se pudieron conciliar ${resumen.fallidas}: están en el log y la corrida siguiente las vuelve a mirar.`);
  return resumen.fallidas > 0 ? 1 : 0;
}

await main().then(
  (codigo) => process.exit(codigo),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
