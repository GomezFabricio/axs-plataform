import { mismoEspacio, type Espacio } from "./eleccionDelEspacio";
import type { ItemDelMenu } from "./menu";

/**
 * Los comandos del buscador (⌘K) como datos: lo que ofrece el menú, más subir archivos, restablecer
 * una contraseña y cambiar de espacio. Es presentación, no da acceso. No importa `payload`.
 */

export interface Comando {
  etiqueta: string;
  /** Nombre del ícono de Phosphor, sin el prefijo `ph-`. */
  icono: string;
  tipo: "Ir a" | "Acción" | "Clienta" | "Espacio";
  destino: { ruta: string } | { espacio: Espacio };
}

/**
 * `items` son los del menú de la persona en `actual`; `espacios`, los que puede elegir. Un "Ir a" por
 * ítem que no sea externo; las acciones solo si el ítem al que llevan está en el menú.
 */
export function comandosDelBuscador(
  items: readonly ItemDelMenu[],
  espacios: readonly { espacio: Espacio; nombre: string }[],
  actual: Espacio | null,
): Comando[] {
  const comandos: Comando[] = items
    .filter((item) => !item.externo)
    .map((item) => ({ etiqueta: item.etiqueta, icono: item.icono, tipo: "Ir a", destino: { ruta: item.ruta } }));

  const archivos = items.find((item) => item.id === "archivos");
  if (archivos) {
    comandos.push({
      etiqueta: "Subir fotos o videos",
      icono: "upload-simple",
      tipo: "Acción",
      destino: { ruta: archivos.ruta },
    });
  }

  const listaDePersonas = items.find((item) => item.id === "personas") ?? items.find((item) => item.id === "equipo");
  if (listaDePersonas) {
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
      comandos.push({ etiqueta: `Ir al espacio de ${nombre}`, icono: "storefront", tipo: "Clienta", destino: { espacio } });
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
