import type { Payload } from "payload";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DIR_PUBLIC_GENERICOS, OPCIONES_DEL_SISTEMA } from "@/seed/muestra";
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

/**
 * Borra de los medios las fotos con esos nombres de archivo (de cualquier cliente), para que la próxima carga las cree de nuevo. Los
 * tests la usan después de volver a cargar con la foto de respaldo: ningún producto las usa, así que la guardia de borrado las deja ir.
 */
export async function olvidarLasFotos(payload: Payload, nombres: readonly string[]): Promise<void> {
  const { docs } = await payload.find({ collection: "medios", where: { filename: { in: [...nombres] } }, limit: 100, depth: 0, overrideAccess: true });
  for (const medio of docs) await payload.delete({ collection: "medios", id: medio.id, ...OPCIONES_DEL_SISTEMA });
}
