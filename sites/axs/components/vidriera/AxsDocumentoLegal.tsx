import { anclaDe } from "@axs/cms-client/claves";
import type { DocumentoLegal, SeccionDeAxsLegales } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { parrafosDe } from "@/lib/legales";
import { plazoDeArrepentimiento } from "@/lib/arrepentimiento";
import { completarMarcas, fechaLarga, sinMarcasSueltas } from "@/lib/marcas";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";
import {
  AIRE_DE_SECCION,
  AIRE_DE_SECCION_ABAJO,
  CABEZA_DE_PAGINA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  COLUMNAS_DE_LA_GRILLA,
  CONTENEDOR,
  DEBAJO_DE_LA_INTRO,
  TITULO_DE_PAGINA,
  TITULO_DE_SECCION,
} from "./clases";

const TITULO_DEL_APARTADO = "m-0 font-[family-name:var(--fuente-titulos)] text-[1.375rem] leading-[1.2] font-[650] tracking-[-0.015em] text-balance text-[var(--texto)]";

export interface PropiedadesDelDocumentoLegal {
  documento: DocumentoLegal;
  /**
   * El nivel del título: 1 en su propia página (`/legales/privacidad`), donde es el `h1`; 2 debajo del `h1` de otra página, como el
   * documento del arrepentimiento bajo su formulario (tarea 12b). Los apartados van un nivel más abajo.
   */
  nivel?: 1 | 2;
  /**
   * Los valores de las marcas `{nombre}` que pueda traer el texto (la 12b llena el plazo de arrepentimiento). Sin el plazo, `{plazo}` dice el
   * mínimo de la ley, como la página del botón sin el CMS; cualquier otra marca sin valor se quita: nunca se dibuja una llave (D112).
   */
  valores?: Readonly<Record<string, string>>;
}

/**
 * Un documento legal de `axsLegales` (secciones 8.8 y 15 del diseño): su título, la fecha de la última revisión y sus apartados, como texto
 * plano (React lo escribe escapado: un `<script>` del panel se lee, no corre). Cada apartado es una fila de la grilla de la página, con un
 * filete arriba: el título en la columna angosta de la izquierda y el texto en la ancha, con el largo de línea de un texto para leer. Un
 * apartado sin título deja su texto en la misma columna, así todos arrancan en la misma x (D102). Hasta 1080 px, uno debajo del otro.
 */
export function AxsDocumentoLegal({ documento, nivel = 1, valores = {} }: PropiedadesDelDocumentoLegal) {
  const id = `documento-${documento.documento}`;
  const Titulo = nivel === 1 ? "h1" : "h2";
  const TituloDelApartado = nivel === 1 ? "h2" : "h3";
  return (
    <article
      id={id}
      aria-labelledby={`${id}-titulo`}
      data-fondo="base"
      className={nivel === 1 ? `${CABEZA_DE_PAGINA} ${AIRE_DE_SECCION_ABAJO}` : AIRE_DE_SECCION}
    >
      <div className={CONTENEDOR}>
        <Titulo id={`${id}-titulo`} className={nivel === 1 ? TITULO_DE_PAGINA : TITULO_DE_SECCION}>
          {documento.titulo}
        </Titulo>
        <p className="mt-5 mb-0 text-[0.9375rem] text-[var(--texto-secundario)]">
          {TEXTOS_DEL_SITIO.vidriera.actualizadoEl} <time dateTime={documento.actualizadoEl}>{fechaLarga(documento.actualizadoEl)}</time>
        </p>
        <div className={`${DEBAJO_DE_LA_INTRO} border-b border-[var(--borde)]`}>
          {documento.apartados.map((apartado, indice) => (
            <div key={indice} data-apartado="" className={`${COLUMNAS_DE_LA_GRILLA} items-baseline border-t border-[var(--borde)] py-[clamp(28px,3.4vw,44px)]`}>
              {apartado.titulo === null ? null : (
                <TituloDelApartado className={`${TITULO_DEL_APARTADO} ${COLUMNA_ANGOSTA_A_LA_IZQUIERDA} max-[1080px]:mb-3`}>{apartado.titulo}</TituloDelApartado>
              )}
              <div className={`${COLUMNA_ANCHA_A_LA_DERECHA} max-w-[68ch] [&>p+p]:mt-4`}>
                {parrafosDe(apartado.texto).map((parrafo, numero) => (
                  <p key={numero} data-parrafo="" className="m-0 text-[1.0625rem] leading-[1.7] text-pretty text-[var(--texto)]">
                    {sinMarcasSueltas(completarMarcas(parrafo, { plazo: plazoDeArrepentimiento(undefined), ...valores }))}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}

/**
 * `axsLegales`, variante `documento`: cada documento que trae, uno debajo del otro. Su página (`/legales/privacidad`) lo dibuja con el
 * documento de esa ruta solo, como la de un rubro; la vista previa (tarea 13), con los dos.
 */
export function AxsLegales({ seccion }: PropiedadesDeSeccion<SeccionDeAxsLegales>) {
  return (
    <div id={anclaDe(seccion.tipo)}>
      {seccion.documentos.map((documento) => (
        <AxsDocumentoLegal key={documento.documento} documento={documento} />
      ))}
    </div>
  );
}
