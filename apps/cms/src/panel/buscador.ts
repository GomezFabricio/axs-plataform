import { puede } from "../permisos/motor";
import type { Persona } from "../permisos/tipos";
import { atajosDelSitio } from "./editorDelSitio";
import { mismoEspacio, type Espacio } from "./eleccionDelEspacio";
import type { ItemDelMenu } from "./menu";

/**
 * Los comandos del buscador (⌘K) como datos: lo que ofrece el menú, más los atajos al editor del sitio, subir
 * archivos, restablecer una contraseña y cambiar de espacio. Es presentación, no da acceso. No importa `payload`.
 */

export interface Comando {
  etiqueta: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  tipo: "Ir a" | "Acción" | "Cliente" | "Espacio";
  destino: { ruta: string } | { espacio: Espacio };
}

/**
 * Las acciones del buscador que piden un permiso propio, además de ver la lista adonde llevan: los atajos a las partes
 * del editor del sitio (`sitio.editar`), subir (`fotos.subir` o `videos.subir`) y restablecer una contraseña
 * (`personas.editar`). Son datos: el buscador no ofrece lo que la pantalla después no dejaría hacer, pero quien decide
 * es el servidor.
 */
export interface AccionesDelBuscador {
  editarSitio: boolean;
  subirArchivos: boolean;
  restablecerClaves: boolean;
}

/** Ninguna acción: la de quien no tiene persona. */
export const SIN_ACCIONES: AccionesDelBuscador = { editarSitio: false, subirArchivos: false, restablecerClaves: false };

/** Las acciones que el buscador le ofrece a una persona, según sus permisos (`puede` ya niega a una inactiva). */
export function accionesDelBuscador(persona: Persona): AccionesDelBuscador {
  return {
    editarSitio: puede(persona, "sitio.editar"),
    subirArchivos: puede(persona, "fotos.subir") || puede(persona, "videos.subir"),
    restablecerClaves: puede(persona, "personas.editar"),
  };
}

/**
 * `items` son los del menú de la persona en `actual`; `espacios`, los que puede elegir. Un "Ir a" por
 * ítem que no sea externo; las acciones solo si el ítem al que llevan está en el menú y `acciones` las
 * permite. Los atajos al editor del sitio son los del resumen (`atajosDelSitio`) sin el de subir, que el buscador
 * ya ofrece como «Subir fotos o videos».
 */
export function comandosDelBuscador(
  items: readonly ItemDelMenu[],
  espacios: readonly { espacio: Espacio; nombre: string }[],
  actual: Espacio | null,
  acciones: AccionesDelBuscador,
): Comando[] {
  const comandos: Comando[] = items
    .filter((item) => !item.externo)
    .map((item) => ({ etiqueta: item.etiqueta, icono: item.icono, tipo: "Ir a", destino: { ruta: item.ruta } }));

  const sitio = items.find((item) => item.id === "sitio");
  if (sitio && acciones.editarSitio) {
    for (const atajo of atajosDelSitio(sitio.ruta, "", false)) {
      comandos.push({ etiqueta: atajo.etiqueta, icono: atajo.icono, tipo: "Acción", destino: { ruta: atajo.ruta } });
    }
  }

  const archivos = items.find((item) => item.id === "archivos");
  if (archivos && acciones.subirArchivos) {
    comandos.push({
      etiqueta: "Subir fotos o videos",
      icono: "upload-simple",
      tipo: "Acción",
      destino: { ruta: archivos.ruta },
    });
  }

  const listaDePersonas = items.find((item) => item.id === "personas") ?? items.find((item) => item.id === "equipo");
  if (listaDePersonas && acciones.restablecerClaves) {
    comandos.push({
      etiqueta: "Restablecer una contraseña",
      icono: "key",
      tipo: "Acción",
      destino: { ruta: listaDePersonas.ruta },
    });
  }

  const otros = espacios.filter(({ espacio }) => actual === null || !mismoEspacio(espacio, actual));
  for (const { espacio, nombre } of otros) {
    if (espacio.tipo === "clienta") {
      comandos.push({ etiqueta: `Ir al espacio de ${nombre}`, icono: "storefront", tipo: "Cliente", destino: { espacio } });
    }
  }
  const axs = otros.find(({ espacio }) => espacio.tipo === "axs");
  if (axs) {
    comandos.push({ etiqueta: "Volver a Axs", icono: "house", tipo: "Espacio", destino: { espacio: axs.espacio } });
  }
  return comandos;
}

function sinTildes(texto: string): string {
  return texto.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Los comandos cuya etiqueta contiene el texto, sin mayúsculas ni tildes. Sin texto, todos. */
export function filtrarComandos(comandos: readonly Comando[], texto: string): Comando[] {
  const buscado = sinTildes(texto.trim());
  if (buscado === "") return [...comandos];
  return comandos.filter((comando) => sinTildes(comando.etiqueta).includes(buscado));
}
