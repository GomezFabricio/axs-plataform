import { MOLDES, type Producto, type SeccionDe } from "@axs/cms-client";
import { PERFUMES_CON_PRECIO_DE_DECANTS } from "@axs/cms-client/fixtures";

/**
 * Las dos secciones de lujo del molde de decants armadas como las entrega el CMS (D4 del rediseño de los sitios): cada diapositiva de
 * la pasarela con un perfume de prueba y una clave de material del molde, en su orden, y el producto estrella con la clave de su
 * secuencia. El manifiesto del sitio está vacío, así que se dibujan en su versión estática, con la foto del CMS.
 *
 * Las claves de la pasarela son los `slug` de los perfumes reales del cliente (DP18), que no están en el repositorio: cada una se
 * asigna, en su orden, a uno de los perfumes de prueba con precio. La de la estrella sigue siendo la de un perfume de prueba.
 */

const MATERIAL = MOLDES.decants.material!;

/** El perfume de prueba cuyo nombre empieza con la clave de material (`zahir-noir` es Zahir Noir). */
function perfumeDe(clave: string): Producto {
  const perfume = PERFUMES_CON_PRECIO_DE_DECANTS.find((candidato) => clave.startsWith(slugDe(candidato.nombre)));
  if (perfume === undefined) throw new Error(`Ningún perfume de prueba tiene la clave de material ${clave}`);
  return structuredClone(perfume);
}

function slugDe(nombre: string): string {
  return nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export function pasarelaDeDecants(): SeccionDe<"pasarelaDeProductos"> {
  return {
    id: "pasarela",
    tipo: "pasarelaDeProductos",
    variante: "escenario",
    titulo: "Cinco botellas de la casa",
    nota: null,
    bajada: null,
    diapositivas: (MATERIAL.pasarelaDeProductos ?? []).map((material, i) => ({ producto: structuredClone(PERFUMES_CON_PRECIO_DE_DECANTS[i]!), material })),
    accion: { tipo: "whatsapp", mensaje: null },
    mensajeDeConsulta: "Hola, quiero consultar por el {producto} en {presentacion}.",
    textos: { consultar: "Consultar", anterior: "Ver la anterior", siguiente: "Ver la siguiente", pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro", verLaFicha: "Ver la ficha", indice: "Perfumes" },
  };
}

export function estrellaDeDecants(): SeccionDe<"productoEstrella"> {
  const material = MATERIAL.productoEstrella![0]!;
  return {
    id: "estrella",
    tipo: "productoEstrella",
    variante: "secuencia",
    titulo: "Zahir Noir, el de las cenas de invierno",
    producto: perfumeDe(material),
    material,
    momentos: [
      { titulo: "Salida de pimienta negra", texto: "Lo primero que se siente al abrir el frasquito, seco y picante." },
      { titulo: "Fondo de cuero y pachulí", texto: "Queda en la piel hasta la mañana siguiente." },
    ],
    boton: { texto: "Consultar por Zahir Noir", accion: { tipo: "whatsapp", mensaje: "Hola, quería consultar por Zahir Noir." } },
  };
}
