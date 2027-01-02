import { existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { archivosDe } from "@axs/secciones/guardias";
import { it } from "vitest";
import { RAIZ_DEL_SITIO } from "./vidriera";

/**
 * El build que miran los tests de `sinTerceros` y del peso del inicio (D123, I2 de la revisión final). Sin build se saltaban en verde, y con
 * uno viejo en `.next/` pasaban mirando un HTML que ya no es el del sitio. Ahora:
 *
 * - con `EXIGIR_BUILD_DE_AXS=1`, sin build o con uno más viejo que el código, **fallan**: así se corren a mano después de `next build`
 *   (`EXIGIR_BUILD_DE_AXS=1 pnpm --filter @axs/sitio-axs exec vitest run tests/sinTerceros.test.ts tests/pesoDelInicio.test.ts`);
 * - sin la variable (`pnpm test` y el CI, que no construye el sitio), se saltan con un aviso fuerte que dice por qué.
 */

/**
 * El código que entra en el build, relativo a la carpeta del sitio: el del sitio y el de los dos paquetes que Next compila con él. Los tests
 * y las pruebas no cuentan: cambiarlos no cambia el build.
 */
export const FUENTES_DEL_BUILD = [
  "app",
  "components",
  "lib",
  "next.config.ts",
  "proxy.ts",
  "postcss.config.mjs",
  "package.json",
  "../../packages/secciones/src",
  "../../packages/cms-client/src",
] as const;

const EXTENSIONES = [".ts", ".tsx", ".mjs", ".js", ".css", ".json"];

export interface EstadoDelBuild {
  listo: boolean;
  /** Por qué no está listo: no hay build, o es más viejo que un archivo del código (lo nombra). `null` si está listo. */
  motivo: string | null;
}

/**
 * Si hay un build en `<raiz>/.next` y es posterior a todo el código de `fuentes`: compara la fecha de `.next/BUILD_ID`, que `next build`
 * escribe al terminar, con la del archivo más nuevo del código. Una fuente que no existe no cuenta.
 */
export function estadoDelBuild(raiz: string = RAIZ_DEL_SITIO, fuentes: readonly string[] = FUENTES_DEL_BUILD): EstadoDelBuild {
  const marca = join(raiz, ".next", "BUILD_ID");
  if (!existsSync(marca) || !existsSync(join(raiz, ".next", "server", "app"))) {
    return { listo: false, motivo: `no hay build en ${join(raiz, ".next")}: correr \`next build\` antes` };
  }
  const delBuild = statSync(marca).mtimeMs;
  const archivos = fuentes
    .map((fuente) => join(raiz, fuente))
    .filter((ruta) => existsSync(ruta))
    .flatMap((ruta) => (statSync(ruta).isDirectory() ? archivosDe(ruta, EXTENSIONES) : [ruta]));
  const masNuevo = archivos.reduce<{ ruta: string; fecha: number } | null>((elegido, ruta) => {
    const fecha = statSync(ruta).mtimeMs;
    return elegido === null || fecha > elegido.fecha ? { ruta, fecha } : elegido;
  }, null);
  if (masNuevo !== null && masNuevo.fecha > delBuild) {
    return { listo: false, motivo: `el build de ${join(raiz, ".next")} es más viejo que ${relative(raiz, masNuevo.ruta)}: correr \`next build\` otra vez` };
  }
  return { listo: true, motivo: null };
}

/** Si los tests del build tienen que fallar sin un build listo: `EXIGIR_BUILD_DE_AXS=1`. */
export function exigeElBuild(entorno: Readonly<Record<string, string | undefined>> = process.env): boolean {
  return entorno["EXIGIR_BUILD_DE_AXS"] === "1";
}

/**
 * Lo que hacen los tests de un build cuando el build no está listo: con la variable, un test que falla con el motivo; sin ella, uno que se
 * salta y avisa fuerte en la salida. Con el build listo no agrega nada. `que` dice qué se deja de mirar.
 */
export function siElBuildNoEstaListo(estado: EstadoDelBuild, que: string): void {
  if (estado.listo) return;
  if (exigeElBuild()) {
    it(`EXIGIR_BUILD_DE_AXS=1: ${que} necesita un build fresco`, () => {
      throw new Error(`${que}: ${estado.motivo}.`);
    });
    return;
  }
  it.skip(`sin un build fresco, ${que} no se mira (EXIGIR_BUILD_DE_AXS=1 lo convierte en falla)`, () => {});
  // Al juntar los tests, fuera de todo `it`: los saltados no corren nada y vitest no muestra la consola de la recolección.
  process.stderr.write(
    [
      "",
      "################################################################################",
      `AVISO: ${que} NO SE MIRÓ: ${estado.motivo}.`,
      "Este salto no es un verde. Para correrlo: `next build` del sitio contra un CMS y después",
      "EXIGIR_BUILD_DE_AXS=1 pnpm --filter @axs/sitio-axs exec vitest run tests/sinTerceros.test.ts tests/pesoDelInicio.test.ts",
      "################################################################################",
      "",
    ].join("\n"),
  );
}
