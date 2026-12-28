"use client";

import { anclaDe, ETIQUETAS_DE_LOS_FILTROS, type GrupoDeFiltro } from "@axs/cms-client/claves";
import type { Ajustes, SeccionDeCatalogo } from "@axs/cms-client";
import { useContext, useId, type ReactNode, type RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ContextoDeMovimiento } from "../../movimiento/seMueve";
import { seMueveSegun } from "../../movimiento/seMueveSegun";
import { PieDelCatalogo, TANDA, filtrosDe, useCatalogo, type Filtro, type GrupoConOpciones } from "../catalogo/partes";
import { EstiloDelCatalogo } from "../catalogo/piezas";
import { EtiquetaDelDecant, perfumeDeLaEtiqueta } from "./EtiquetaDelDecant";
import { TarjetaDeVitrina } from "./TarjetaDeVitrina";
import { ESTILO_DE_LA_VITRINA } from "./vitrina.css";

/**
 * El catálogo en la variante «vitrina» (DP1 y tarea 10 del rediseño de los sitios, la sección «Los perfumes» de la maqueta aprobada
 * `direccion-a-v5.html`, familia `productos`). Sirve a cualquier perfumería a medida; hoy la ofrece el molde de decants.
 *
 * - **El encabezado**: el título y la bajada y, si algún perfume tiene número de botella y el cliente escribió la leyenda de la
 *   etiqueta, la etiqueta del decant dibujada con ese perfume (`EtiquetaDelDecant`).
 * - **Los filtros**, como fichas: «Todos» y un grupo por fila con su nombre a la vista, que es también el que lo nombra para el lector
 *   (`ETIQUETAS_DE_LOS_FILTROS`, como en la grilla). Los grupos y sus valores son los de `filtrosDe`; se combinan como en la grilla
 *   (`useCatalogo`): un valor por grupo, tocar el elegido lo suelta y «Todos» suelta todo. Sin resultados, el texto de la sección
 *   (`PieDelCatalogo`) va debajo de los filtros, antes de la grilla, donde sigue la celda de ayuda.
 * - **La grilla**, con una tarjeta por perfume (`TarjetaDeVitrina`): el servidor dibuja los primeros 12 con sus fotos, nombres, notas y
 *   precios, y «Ver más» suma de a 12, como la grilla. Cada tarjeta es el enlace a `#perfume/<ancla>`; la ficha la monta la tarea 11.
 * - **La celda de ayuda**, al final de la grilla, si la sección la trae: el título, el texto y el botón de la acción de la sección (el
 *   de WhatsApp lleva su logo, `soloWhatsApp`).
 *
 * El contenido mide 1232 px, el contenedor de 1360 de la maqueta menos sus márgenes: así su borde cae donde caen la cabecera y las
 * secciones de lujo de la página (no en los 1160 de las demás secciones de catálogo). Nada de lo que se ve espera a JavaScript: la
 * entrada de las tarjetas es una línea de tiempo de scroll que solo corre con movimiento (`data-se-mueve`, que el servidor no pone con
 * `sin-animacion`). El contador de la maqueta («Se ven 9 perfumes») no se dibuja: el contrato no tiene su texto.
 */
export function Vitrina({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCatalogo>): ReactNode {
  const filtros = filtrosDe(seccion);
  const catalogo = useCatalogo(seccion.productos, filtros?.map(({ grupo }) => grupo) ?? []);
  const conEstiloQueSeMueve = seMueveSegun(useContext(ContextoDeMovimiento), false);
  const prefijo = useId();
  if (seccion.productos.length === 0) return null;
  const deLaEtiqueta = perfumeDeLaEtiqueta(seccion);

  return (
    <section id={anclaDe(seccion.tipo)} className="vitrina" data-vitrina="" {...(conEstiloQueSeMueve ? { "data-se-mueve": "" } : {})} style={{ fontFamily: "var(--fuente-texto)" }}>
      <EstiloDelCatalogo />
      <style href="axs-vitrina" precedence="default">
        {ESTILO_DE_LA_VITRINA}
      </style>
      <div style={{ maxWidth: 1232, margin: "0 auto" }}>
        <header className="vitrina-cabeza">
          <div>
            <h2 className="vitrina-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
              {seccion.titulo}
            </h2>
            {seccion.bajada === null ? null : <p className="vitrina-bajada">{seccion.bajada}</p>}
          </div>
          {deLaEtiqueta === null ? null : <EtiquetaDelDecant producto={deLaEtiqueta} ajustes={ajustes} leyenda={seccion.textos.etiquetaLeyenda} />}
        </header>
        {filtros === null ? null : (
          <FiltrosDeLaVitrina grupos={filtros} filtro={catalogo.filtro} todos={seccion.textos.todos} prefijo={prefijo} alElegir={catalogo.elegir} alSoltar={catalogo.soltar} />
        )}
        {/* Sin resultados, el texto va antes de la grilla: debajo de los filtros que lo causaron y arriba de la ayuda, que queda. */}
        {catalogo.sinResultados ? <PieDelCatalogo hayMas={false} sinResultados textos={seccion.textos} alVerMas={catalogo.verMas} /> : null}
        <ul ref={catalogo.lista as RefObject<HTMLUListElement>} className="vitrina-grilla" data-grilla="">
          {catalogo.visibles.map((producto, indice) => (
            <li key={producto.id} data-producto={producto.id}>
              <TarjetaDeVitrina
                producto={producto}
                prefijo={prefijo}
                carga={indice >= TANDA ? "lazy" : undefined}
                verLaFicha={seccion.textos.verLaFicha}
                textosDePrecios={ajustes.textosDePrecios}
                textosDeFotos={ajustes.textosDeFotos}
              />
            </li>
          ))}
          {seccion.ayuda === null ? null : <CeldaDeAyuda ayuda={seccion.ayuda} accion={seccion.accion} ajustes={ajustes} />}
        </ul>
        <PieDelCatalogo hayMas={catalogo.hayMas} sinResultados={false} textos={seccion.textos} alVerMas={catalogo.verMas} />
      </div>
    </section>
  );
}

/**
 * Los filtros de la vitrina: «Todos» y, debajo uno del otro, los grupos que la sección ofrece, cada uno con su nombre y sus valores como
 * fichas. La elegida lo dice `aria-pressed`. Se ven sin JavaScript (filtran recién al hidratar).
 */
function FiltrosDeLaVitrina({
  grupos,
  filtro,
  todos,
  prefijo,
  alElegir,
  alSoltar,
}: {
  grupos: readonly GrupoConOpciones[];
  filtro: Filtro;
  todos: string;
  prefijo: string;
  alElegir: (grupo: GrupoDeFiltro, clave: string) => void;
  alSoltar: () => void;
}): ReactNode {
  const sinFiltro = grupos.every(({ grupo }) => filtro[grupo] === undefined);
  return (
    <div className="vitrina-filtros" data-filtros="">
      <Ficha elegida={sinFiltro} alTocar={alSoltar}>
        {todos}
      </Ficha>
      <div className="vitrina-grupos">
        {grupos.map(({ grupo, opciones }) => {
          const nombre = `${prefijo}-filtro-${grupo}`;
          return (
            <div key={grupo} className="vitrina-grupo" role="group" aria-labelledby={nombre}>
              <span id={nombre} className="vitrina-grupo-nombre">
                {ETIQUETAS_DE_LOS_FILTROS[grupo]}
              </span>
              {opciones.map((opcion) => (
                <Ficha key={opcion.clave} elegida={filtro[grupo] === opcion.clave} alTocar={() => alElegir(grupo, opcion.clave)}>
                  {opcion.etiqueta}
                </Ficha>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Ficha({ elegida, alTocar, children }: { elegida: boolean; alTocar: () => void; children: ReactNode }): ReactNode {
  return (
    <button type="button" className="vitrina-ficha" aria-pressed={elegida} onClick={alTocar}>
      {children}
    </button>
  );
}

/** «¿No sabés por cuál empezar?»: la última celda de la grilla, con el botón de la acción de la sección. */
function CeldaDeAyuda({ ayuda, accion, ajustes }: { ayuda: NonNullable<SeccionDeCatalogo["ayuda"]>; accion: SeccionDeCatalogo["accion"]; ajustes: Ajustes }): ReactNode {
  return (
    <li className="vitrina-ayuda" data-ayuda="">
      <p className="vitrina-ayuda-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
        {ayuda.titulo}
      </p>
      <p className="vitrina-ayuda-texto">{ayuda.texto}</p>
      <div className="vitrina-ayuda-boton">
        <BotonDeAccion boton={{ texto: ayuda.boton, accion }} ajustes={ajustes} variante="secundario" icono="soloWhatsApp" />
      </div>
    </li>
  );
}
