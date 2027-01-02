import type { Registro } from "../renderizador/registro";
import { Grilla } from "./catalogo/Grilla";
import { Lista } from "./catalogo/Lista";
import { Vitrina as VitrinaDelCatalogo } from "./vitrina/Vitrina";
import { Protagonista } from "./destacados/Protagonista";
import { Tira as TiraDeDestacados } from "./destacados/Tira";
import { Datos } from "./local/Datos";
import { FotoYDatos } from "./local/FotoYDatos";
import { Precios } from "./promociones/Precios";
import { Vitrina } from "./promociones/Vitrina";
import { Formulario } from "./contacto/Formulario";
import { Destacada } from "./cifras/Destacada";
import { Franja as FranjaDeCifras } from "./cifras/Franja";
import { Columnas } from "./enlaces/Columnas";
import { ConFoto as EnlacesConFoto } from "./enlaces/ConFoto";
import { Lista as ListaDeEnlaces } from "./enlaces/Lista";
import { Pasos } from "./comoTrabajo/Pasos";
import { Cuadricula } from "./contenidos/Cuadricula";
import { Tira as TiraDeContenidos } from "./contenidos/Tira";
import { Abierta } from "./faq/Abierta";
import { Acordeon } from "./faq/Acordeon";
import { Franja } from "./marcas/Franja";
import { DestacadaYLista as PropuestaDestacadaYLista } from "./propuestas/DestacadaYLista";
import { Filas } from "./propuestas/Filas";
import { Mosaico } from "./galeria/Mosaico";
import { Tira } from "./galeria/Tira";
import { FotoCompleta } from "./portada/FotoCompleta";
import { RetratoAlCostado } from "./portada/RetratoAlCostado";
import { Frase } from "./proposito/Frase";
import { FotoAlCostado } from "./sobreMi/FotoAlCostado";
import { DestacadoYLista } from "./testimonios/DestacadoYLista";

/**
 * Qué componente dibuja cada sección de catálogo, en cada variante (diseño, sección 2). Es lo que comparte todo sitio:
 * el de un sitio a medida lo junta con sus exclusivas (`combinarRegistros`). Una variante nueva suma su componente acá
 * y su clave en `packages/cms-client/src/catalogo/claves.ts`; un molde la ofrece recién cuando está acá.
 */
export const REGISTRO_DE_CATALOGO: Registro = {
  faq: { acordeon: Acordeon, abierta: Abierta },
  testimonios: { destacadoYLista: DestacadoYLista },
  sobreMi: { fotoAlCostado: FotoAlCostado },
  contacto: { formulario: Formulario },
  marcas: { franja: Franja },
  comoTrabajo: { pasos: Pasos },
  proposito: { frase: Frase },
  portada: { retratoAlCostado: RetratoAlCostado, fotoCompleta: FotoCompleta },
  galeria: { mosaico: Mosaico, tira: Tira },
  enlaces: { lista: ListaDeEnlaces, columnas: Columnas, conFoto: EnlacesConFoto },
  cifras: { franja: FranjaDeCifras, destacada: Destacada },
  propuestas: { destacadaYLista: PropuestaDestacadaYLista, filas: Filas },
  contenidos: { tira: TiraDeContenidos, cuadricula: Cuadricula },
  catalogo: { grilla: Grilla, lista: Lista, vitrina: VitrinaDelCatalogo },
  destacados: { protagonista: Protagonista, tira: TiraDeDestacados },
  promociones: { precios: Precios, vitrina: Vitrina },
  local: { fotoYDatos: FotoYDatos, datos: Datos },
};
