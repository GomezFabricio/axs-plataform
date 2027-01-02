import type { Registro } from "@axs/secciones";
import { Combos } from "./Combos";
import { ComoPedir } from "./ComoPedir";
import { Definicion, FotoYExplicacion } from "./QueEsUnDecant";

/**
 * Las exclusivas del sitio de decants: lo que solo este sitio dibuja («Qué es un decant», «Cómo pedir» y «Combos», DP1). Cada una vive
 * en cuatro lugares (diseño, sección 4): su clave en el molde, su esquema, su bloque y este registro. Un tipo sin componente es un
 * defecto del registro y no contenido del cliente: el renderizador lanza, y `tests/registro.test.ts` lo ata a las variantes del molde.
 */
export const REGISTRO_DE_DECANTS_EXCLUSIVAS: Registro = {
  decantsQueEs: { fotoYExplicacion: FotoYExplicacion, definicion: Definicion },
  decantsComoPedir: { pasos: ComoPedir },
  decantsCombos: { porOcasion: Combos },
};
