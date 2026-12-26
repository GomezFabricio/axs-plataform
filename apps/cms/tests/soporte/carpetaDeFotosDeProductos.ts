import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DIR_PUBLIC_GENERICOS } from "@/seed/muestra";
import { imagenDePrueba } from "./fabricas";

/**
 * Una `public/` temporal para las cargas de muestra: el muestrario de la aplicación genérica sin su carpeta `perfumes/` (así lo
 * que Fabricio deje ahí no cambia los tests) y, en ella, una `<slug>.webp` por cada slug que se pide. Quien la pide la borra.
 */
export function armarCarpetaDeFotosDeProductos(slugs: readonly string[] = []): string {
  const carpeta = mkdtempSync(join(tmpdir(), "fotos-de-productos-"));
  cpSync(join(DIR_PUBLIC_GENERICOS, "muestrario"), join(carpeta, "muestrario"), { recursive: true, filter: (origen) => !origen.includes("/perfumes") });
  mkdirSync(join(carpeta, "muestrario", "perfumes"), { recursive: true });
  for (const slug of slugs) writeFileSync(join(carpeta, "muestrario", "perfumes", `${slug}.webp`), imagenDePrueba({ tipo: "webp" }).contenido);
  return carpeta;
}
