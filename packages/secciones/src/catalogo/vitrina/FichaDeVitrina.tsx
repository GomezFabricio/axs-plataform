"use client";

import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useState, type CSSProperties, type ReactNode } from "react";
import { hayArchivo } from "../../archivos";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { unirLista } from "../../basicos/unirLista";
import { accionDeConsulta, mensajeDeConsultaPara } from "../../enlaces";
import { hayParaCuando, LoQueDiceElParaCuando } from "../catalogo/DatosDelProducto";
import { PiramideOlfativa } from "./PiramideOlfativa";

/** Lo que la ficha le pide a la sección: la acción de consulta, su mensaje y los textos. */
export type SeccionDeLaFicha = Pick<SeccionDeCatalogo, "accion" | "mensajeDeConsulta" | "textos">;

/**
 * La ficha de un perfume de la vitrina (tarea 11 del rediseño de los sitios, la ficha de `direccion-a-v5.html`): lo que hay adentro del
 * `<dialog>` y de la ficha que el servidor deja para quien no tiene JavaScript (los dos los pone `Vitrina`).
 *
 * - **Las fotos**: la 1 y la del decant, cada una en su pozo de 3:4. Si una está marcada como ilustrativa y el sitio escribió el texto,
 *   lleva su leyenda debajo y fuera de la caja (`LeyendaIlustrativa`), y el detalle («Todavía no tenemos la foto…»), si lo escribió,
 *   va una sola vez debajo de las dos. Decants deja los dos textos vacíos (D8, G5 del preflight): ahí no se ve ninguno.
 * - **El texto**: la casa, el nombre (el que nombra la ficha), las notas simples unidas como las diría una persona, la pirámide
 *   (`PiramideOlfativa`), para cuándo con su rótulo, la botella en uso si el perfume tiene número (el rótulo `botellaEnUso`, el número
 *   aparte como cifra y la ayuda; `botella`, «Botella {numero}», es de la ficha de la grilla, L4), las presentaciones como un grupo de
 *   opciones con su precio, y un solo botón de consulta con la elegida. Con WhatsApp, debajo, el mensaje que se va a abrir entre
 *   comillas («Se abre WhatsApp con este mensaje:»).
 *
 * La ficha no compone `NotasSimplesDelProducto` ni `ParaCuandoDelProducto`, que traen el tamaño y la fila de la ficha de la grilla en
 * línea: usa sus piezas (`unirLista`, `LoQueDiceElParaCuando` y `hayParaCuando`) con las medidas de la v5.
 *
 * **La presentación elegida.** Con JavaScript (`interactiva`), las opciones son un estado y el botón y el mensaje cambian al elegir.
 * Sin JavaScript, cada presentación tiene su consulta lista (`data-consulta-de`) y la hoja muestra solo la de la opción marcada
 * (`:has(:checked)`): elegir funciona igual.
 *
 * `id` hace únicos los ids de adentro (la ficha del `<dialog>` y la de la página son dos); el del nombre es `<id>-nombre`, el que pone
 * quien la usa en `aria-labelledby`. `carga` es el `loading` de las fotos: la de la página va en diferido, así no se baja mientras no
 * se ve.
 */
export function FichaDeVitrina({
  producto,
  seccion,
  ajustes,
  id,
  interactiva,
  carga,
}: {
  producto: Producto;
  seccion: SeccionDeLaFicha;
  ajustes: Ajustes;
  id: string;
  interactiva: boolean;
  carga?: "lazy";
}): ReactNode {
  const [elegida, setElegida] = useState(0);
  const { textos } = seccion;
  const notas = unirLista(producto.notasSimples);
  const numero = producto.numeroDeBotella?.trim() ?? "";

  return (
    <div className="vitrina-ficha-cuerpo" data-ficha="" {...(interactiva ? {} : { "data-sin-js": "" })}>
      <FotosDeLaFicha producto={producto} textosDeFotos={ajustes.textosDeFotos} carga={carga} />
      <div className="vitrina-ficha-texto">
        <p className="vitrina-ficha-casa" data-casa="">
          {producto.casa}
        </p>
        <h2 id={`${id}-nombre`} className="vitrina-ficha-nombre" data-nombre="" style={{ fontFamily: "var(--fuente-titulos)" }}>
          {producto.nombre}
        </h2>
        {notas === "" ? null : (
          <p className="vitrina-ficha-notas" data-notas-simples="">
            {notas}
          </p>
        )}
        <PiramideOlfativa producto={producto} textos={textos} />
        {hayParaCuando(producto) ? (
          <div className="vitrina-ficha-fila" data-para-cuando="">
            <p className="vitrina-rotulo" data-rotulo="">
              {textos.paraCuando}
            </p>
            <p className="vitrina-ficha-valor" data-valor="">
              <LoQueDiceElParaCuando producto={producto} />
            </p>
          </div>
        ) : null}
        {numero === "" ? null : (
          <div className="vitrina-ficha-fila" data-botella="">
            <p className="vitrina-rotulo" data-rotulo="">
              {textos.botellaEnUso}
            </p>
            <div>
              <p className="vitrina-botella-numero" data-numero="" data-cifra="">
                {numero}
              </p>
              {textos.botellaAyuda.trim() === "" ? null : (
                <p className="vitrina-botella-ayuda" data-ayuda-de-la-botella="">
                  {textos.botellaAyuda}
                </p>
              )}
            </div>
          </div>
        )}
        <fieldset className="vitrina-presentaciones">
          <legend className="vitrina-rotulo">{textos.presentacion}</legend>
          {producto.presentaciones.map(({ etiqueta, precio }, posicion) => (
            // El contrato no pide etiquetas distintas: la posición es la clave.
            <label key={posicion} className="vitrina-presentacion">
              <input
                type="radio"
                name={`${id}-presentacion`}
                value={posicion}
                data-presentacion={posicion}
                {...(interactiva ? { checked: elegida === posicion, onChange: () => setElegida(posicion) } : { defaultChecked: posicion === 0 })}
              />
              <span className="vitrina-presentacion-etiqueta">{etiqueta}</span>
              <span className="vitrina-presentacion-precio" data-cifra="">
                <Precio precio={precio} textos={ajustes.textosDePrecios} />
              </span>
            </label>
          ))}
        </fieldset>
        {interactiva ? (
          <ConsultaDeLaPresentacion producto={producto} seccion={seccion} ajustes={ajustes} posicion={Math.min(elegida, producto.presentaciones.length - 1)} />
        ) : (
          producto.presentaciones.map((_, posicion) => <ConsultaDeLaPresentacion key={posicion} producto={producto} seccion={seccion} ajustes={ajustes} posicion={posicion} />)
        )}
      </div>
    </div>
  );
}

/**
 * Las fotos de la ficha: la 1 y, si hay, la del decant, cada una con su leyenda si es ilustrativa y el sitio escribió el texto, y el
 * detalle una sola vez debajo de las dos. Entran en escalera, la 1 primero (la hoja, por su posición).
 */
function FotosDeLaFicha({ producto, textosDeFotos, carga }: { producto: Producto; textosDeFotos: Ajustes["textosDeFotos"]; carga?: "lazy" }): ReactNode {
  const decant = producto.imagenDelDecant !== null && hayArchivo(producto.imagenDelDecant) ? producto.imagenDelDecant : null;
  const conLeyenda = hayLeyendaIlustrativa(producto, textosDeFotos);
  const decantConLeyenda = decant !== null && producto.imagenDelDecantIlustrativa && textosDeFotos.ilustrativa.trim() !== "";
  const detalle = (conLeyenda || decantConLeyenda) && textosDeFotos.ilustrativaDetalle.trim() !== "" ? textosDeFotos.ilustrativaDetalle : null;
  return (
    <div className="vitrina-ficha-fotos">
      <figure className="vitrina-ficha-foto" data-foto-de-la-ficha="">
        <div className="vitrina-ficha-pozo" data-pozo="">
          <ImagenOSilueta medio={producto.imagen} forma="retrato" motivo="producto" recorte carga={carga} />
        </div>
        {conLeyenda ? <LeyendaIlustrativa textos={textosDeFotos} /> : null}
      </figure>
      {decant === null ? null : (
        <figure className="vitrina-ficha-foto" data-foto-de-la-ficha="">
          <div className="vitrina-ficha-pozo" data-pozo="">
            <ImagenOSilueta medio={decant} forma="retrato" motivo="producto" recorte carga={carga} />
          </div>
          {decantConLeyenda ? <LeyendaIlustrativa textos={textosDeFotos} /> : null}
        </figure>
      )}
      {detalle === null ? null : (
        <p className="vitrina-ficha-detalle" data-detalle-ilustrativo="">
          {detalle}
        </p>
      )}
    </div>
  );
}

/**
 * La consulta de una presentación: el botón lleno con la acción de la sección (con WhatsApp, el chat con el mensaje armado para ese
 * perfume y esa presentación) y, con WhatsApp y el texto escrito, el mensaje que se abre entre comillas. Sin JavaScript hay una por
 * presentación, con su posición (`data-consulta-de`), y la hoja muestra la de la opción marcada.
 */
function ConsultaDeLaPresentacion({ producto, seccion, ajustes, posicion }: { producto: Producto; seccion: SeccionDeLaFicha; ajustes: Ajustes; posicion: number }): ReactNode {
  const etiqueta = producto.presentaciones[posicion]?.etiqueta ?? "";
  const valores = { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta };
  const accion = accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, valores);
  const mensaje = accion.tipo === "whatsapp" && seccion.textos.mensajeQueSeAbre.trim() !== "" ? mensajeDeConsultaPara(seccion.mensajeDeConsulta, valores) : null;
  return (
    <div className="vitrina-consulta" data-consulta-de={posicion}>
      <BotonDeAccion boton={{ texto: seccion.textos.consultar, accion }} ajustes={ajustes} variante="principal" estilo={ANCHO_ENTERO} />
      {mensaje === null ? null : (
        <p className="vitrina-mensaje" data-mensaje="">
          {seccion.textos.mensajeQueSeAbre} <span>«{mensaje}»</span>
        </p>
      )}
    </div>
  );
}

const ANCHO_ENTERO: CSSProperties = { display: "flex", width: "100%", justifyContent: "center" };
