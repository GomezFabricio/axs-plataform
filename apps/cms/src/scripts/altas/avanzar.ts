import { getPayload } from "payload";
import configPromise from "../../../payload.config.js";
import { avanzarAltas } from "../../altas/servicios/avanzar.js";
import { dependenciasDeCobros } from "../../cobros/proveedor.js";
import { ahoraDeLaCorrida } from "../cobros/ahoraDeLaCorrida.js";
import { manejoDeLaBase, motivoParaNoArrancar } from "../manejoDeLaBase.js";

/**
 * Punto de entrada de `altas:avanzar` (diseño del alta con vista previa, sección 13; DP9, D72): vence las vistas previas sin pagar, avisa las
 * transferencias rechazadas, entrega y reintenta los accesos y olvida lo que ya no hace falta (`altas/servicios/avanzar.ts`). Corre cada
 * hora; lo programa el proyecto 8. **Borra datos** (el cliente y el sitio de una vista previa vencida): se corre con la base que se quiere
 * limpiar y nada más. Es un comando de servidor: no lo importa ningún archivo de `src/app` ni `payload.config.ts`, así que no tiene ruta
 * HTTP. Se corre desde la raíz del repo:
 *
 *     NODE_ENV=production DATABASE_URI=... PAYLOAD_SECRET=... MEDIA_DIR=... PROVEEDOR_DE_PAGOS=mercadoPago MP_ACCESS_TOKEN=... MP_SECRETO_DE_AVISOS=... URL_DEL_SITIO_DE_AXS=... pnpm --filter @axs/cms altas:avanzar
 *
 * Fuera de producción acepta `-- --ahora <ISO>` (por ejemplo `-- --ahora 2027-03-18T00:00:00-03:00`) para probar fechas a mano: la corrida
 * entera usa ese instante. Con `NODE_ENV=production` se rechaza y sale con 1 sin tocar nada (`ahoraDeLaCorrida`). Los cuidados de la base
 * y del `--` son los de `cobros:avanzar`.
 *
 * Imprime un resumen con cuentas y nada más: ni nombres, ni marcas, ni correos, ni direcciones. Sale con 0; con 1 si alguna alta no se pudo
 * avanzar (las demás sí: la corrida siguiente vuelve a mirarla). Si otra corrida tiene el candado, no hace nada y sale con 0. Espera a
 * `main()` con `await`: `payload run` termina el proceso apenas se resuelve la importación.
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
  const motivo = motivoParaNoArrancar(await manejoDeLaBase(url), "NODE_ENV=production pnpm --filter @axs/cms altas:avanzar");
  if (motivo) {
    console.error(motivo);
    return 1;
  }

  const payload = await getPayload({ config: configPromise });
  const deLaCorrida = dependenciasDeCobros(payload);
  const fijo = ahora;
  const deps = fijo === null ? deLaCorrida : { ...deLaCorrida, reloj: { ahora: () => new Date(fijo.getTime()) } };
  const resumen = await avanzarAltas(payload, deps, deps.reloj.ahora());
  if (resumen.otraCorridaEnCurso) {
    // No es una falla: la que está corriendo hace lo mismo. Si pasa seguido, una corrida tarda más que el intervalo que la programa.
    console.log("Otra corrida de altas:avanzar está corriendo: esta no hizo nada.");
    return 0;
  }
  console.log(
    `Vencidas: ${resumen.vencidas}. Descartadas: ${resumen.descartadas}. Salteadas: ${resumen.salteadas.pagoEnCurso} por un pago en curso, ${resumen.salteadas.transferenciaInformada} por una transferencia informada, ${resumen.salteadas.tocadaPorAxs} por haberlas tocado Axs.`,
  );
  console.log(`Transferencias rechazadas avisadas: ${resumen.rechazosAvisados}.`);
  console.log(`Accesos entregados: ${resumen.accesosEntregados}. Reintentados: ${resumen.accesosReintentados}. Correos que no salieron: ${resumen.accesosQueNoSalieron}.`);
  console.log(
    `Huellas borradas: ${resumen.huellasBorradas}. Correos borrados: ${resumen.correosBorrados}. Consultas borradas: ${resumen.consultasBorradas}. Resumen de consultas del día: ${resumen.consultasDelDia ? "sí" : "no"}.`,
  );
  if (resumen.fallidas > 0) console.error(`No se pudieron avanzar ${resumen.fallidas}: están en el log y la corrida siguiente las vuelve a mirar.`);
  return resumen.fallidas > 0 ? 1 : 0;
}

await main().then(
  (codigo) => process.exit(codigo),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  },
);
