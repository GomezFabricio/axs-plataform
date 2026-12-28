import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { hayArchivo } from "../../archivos";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Precio } from "../../basicos/Precio";
import { unirLista } from "../../basicos/unirLista";
import { accionDeConsulta } from "../../enlaces";

/*
 * Lo que dicen de un producto la ficha del catálogo y el destacado grande (diseño del molde de perfumerías, secciones 6.1 y 6.2):
 * las notas de salida, corazón y fondo con sus rótulos y cada presentación con su precio y su botón de consulta. Los textos son
 * los de la sección (D50); el estilo de las filas (`catalogo-presentacion`) viene con el de `partes.tsx`.
 */

/** Los textos de la ficha de un producto: los cinco que comparten el catálogo y los destacados. */
export type TextosDeLaFicha = Pick<SeccionDeCatalogo["textos"], "consultar" | "salida" | "corazon" | "fondo" | "cerrar">;

/**
 * Los tres textos que suma la ficha del sitio de decants (diseño, sección 10): el rótulo de «para cuándo», «Botella {numero}» y la
 * frase de la prueba. Solo el catálogo los trae; los destacados abren la misma ficha sin ellos y, sin el texto, esa parte no se dibuja.
 */
export type TextosDeLaPrueba = Pick<SeccionDeCatalogo["textos"], "paraCuando" | "botella" | "prueba">;

/** Lo que una sección con ficha le pide al contrato: la acción de consulta, su mensaje y los textos. */
export type SeccionConFicha = Pick<SeccionDeCatalogo, "accion" | "mensajeDeConsulta"> & { textos: TextosDeLaFicha & Partial<TextosDeLaPrueba> };

const FILA_DE_NOTA: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "88px 1fr",
  gap: 16,
  alignItems: "baseline",
  padding: "12px 0",
  borderTop: "1px solid var(--borde-tenue)",
};

/** Las notas simples en una línea («Ciruela, cacao y vainilla»): la primera letra se lee en mayúscula por CSS, como en la tarjeta. */
export function NotasSimplesDelProducto({ producto }: { producto: Producto }): ReactNode {
  const notas = unirLista(producto.notasSimples);
  if (notas === "") return null;
  return (
    <p data-notas-simples="" className="catalogo-notas" style={{ margin: "12px 0 0", fontSize: 16, lineHeight: 1.4, color: "var(--texto-secundario)" }}>
      {notas}
    </p>
  );
}

/**
 * Lo que dice «para cuándo» de un perfume (diseño, sección 10): la frase de los socios o, sin ella, los momentos y las estaciones unidos
 * con la conjunción del idioma, separados por un punto medio que dibuja la hoja de quien lo usa (`[data-separador]`: «Noche · otoño e
 * invierno»). Se guardan en minúscula y la primera letra se lee en mayúscula por CSS. Nulo sin ningún dato. Lo usan la ficha y la
 * pasarela de giros (que lo escribe sin rótulo).
 */
export function LoQueDiceElParaCuando({ producto }: { producto: Producto }): ReactNode {
  const { momentos, estaciones, frase } = producto.paraCuando;
  const propia = frase?.trim() ?? "";
  if (propia !== "") return propia;
  const partes = [momentos, estaciones].map((lista) => unirLista(lista.map(({ etiqueta }) => etiqueta.toLocaleLowerCase("es-AR")))).filter((parte) => parte !== "");
  if (partes.length === 0) return null;
  return partes.map((parte, i) => (
    <Fragment key={parte}>
      {/* Un espacio de texto a cada lado: sin él, copiar, leer sin hoja de estilos o con el modo lectura junta las dos partes. */}
      {i === 0 ? null : (
        <>
          {" "}
          <span data-separador="" aria-hidden="true" />{" "}
        </>
      )}
      <span data-parte="">{parte}</span>
    </Fragment>
  ));
}

/** Si el perfume dice algo de «para cuándo»: la frase o algún momento o estación. */
export function hayParaCuando(producto: Producto): boolean {
  const { momentos, estaciones, frase } = producto.paraCuando;
  return (frase?.trim() ?? "") !== "" || momentos.length > 0 || estaciones.length > 0;
}

/**
 * Para cuándo en la ficha: el rótulo de la sección y lo que dice el perfume (`LoQueDiceElParaCuando`). Sin ningún dato, o sin el rótulo
 * de la sección, no se dibuja.
 */
export function ParaCuandoDelProducto({ producto, rotulo }: { producto: Producto; rotulo: string | undefined }): ReactNode {
  if (rotulo === undefined || !hayParaCuando(producto)) return null;
  return (
    <dl data-para-cuando="" style={{ margin: "24px 0 0", padding: 0 }}>
      <div style={FILA_DE_NOTA}>
        <dt style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{rotulo}</dt>
        <dd data-valor="" style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "var(--texto)" }}>
          <LoQueDiceElParaCuando producto={producto} />
        </dd>
      </div>
    </dl>
  );
}

/** Lo que se dibuja de la prueba: la foto del decant junto a la botella, su frase y el número de esa botella. */
export interface DatosDeLaPrueba {
  foto: NonNullable<Producto["imagenDePrueba"]>;
  frase: string | null;
  botella: string | null;
}

/**
 * La prueba de la ficha (diseño, secciones 10 y 16, y el foco 4 del plan): solo con una foto de prueba que se ve y con los textos de
 * la sección. El número se arma con el texto `botella` y el número del producto, y solo si hay las dos cosas: sin foto de prueba no
 * hay número («Botella B07» suelto, junto a una foto ilustrativa, se leería como la foto de esa botella), y sin número la leyenda
 * dice solo la frase, nunca «Botella null» ni «Botella {numero}».
 */
export function datosDeLaPrueba(producto: Producto, textos: Partial<TextosDeLaPrueba>): DatosDeLaPrueba | null {
  const foto = producto.imagenDePrueba;
  if (foto === null || !hayArchivo(foto) || textos.prueba === undefined || textos.botella === undefined) return null;
  const numero = producto.numeroDeBotella?.trim() ?? "";
  return {
    foto,
    frase: textos.prueba.trim() === "" ? null : textos.prueba,
    botella: numero === "" || textos.botella.trim() === "" ? null : textos.botella.replaceAll("{numero}", numero),
  };
}

/** Las notas que el producto tiene, cada una con su rótulo; nada si no tiene ninguna. */
export function NotasDelProducto({ producto, textos, separacion = 28 }: { producto: Producto; textos: TextosDeLaFicha; separacion?: number }): ReactNode {
  const notas = [
    [textos.salida, producto.notas.salida],
    [textos.corazon, producto.notas.corazon],
    [textos.fondo, producto.notas.fondo],
  ].filter((nota): nota is [string, string] => nota[1] !== null);
  if (notas.length === 0) return null;
  return (
    <dl style={{ margin: `${separacion}px 0 0`, padding: 0 }}>
      {notas.map(([rotulo, nota]) => (
        <div key={rotulo} style={FILA_DE_NOTA}>
          <dt style={{ fontSize: 13, color: "var(--texto-tenue)" }}>{rotulo}</dt>
          <dd style={{ margin: 0, fontSize: 15, lineHeight: 1.45, color: "var(--texto)" }}>{nota}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Cada presentación con su precio y su consulta: un botón lleno (`BotonDeAccion` `principal`, D29) con el mensaje de esa
 * presentación (DP5). `soloEnPromocion` deja solo las que tienen un precio promocional.
 */
export function PresentacionesConConsulta({
  producto,
  seccion,
  ajustes,
  soloEnPromocion = false,
  separacion = 32,
}: {
  producto: Producto;
  seccion: Pick<SeccionConFicha, "accion" | "mensajeDeConsulta"> & { textos: Pick<TextosDeLaFicha, "consultar"> };
  ajustes: Ajustes;
  soloEnPromocion?: boolean;
  separacion?: number;
}): ReactNode {
  const presentaciones = soloEnPromocion ? presentacionesEnPromocion(producto) : producto.presentaciones;
  return (
    <ul style={{ margin: `${separacion}px 0 0`, padding: 0, listStyle: "none" }}>
      {presentaciones.map(({ etiqueta, precio }, posicion) => (
        // El contrato no pide etiquetas distintas: la posición es la clave.
        <li key={posicion} className="catalogo-presentacion">
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <span className={empiezaEnMinuscula(etiqueta) ? "catalogo-etiqueta" : undefined} style={{ fontSize: 14, color: "var(--texto-secundario)" }}>
              {etiqueta}
            </span>
            <span style={{ fontSize: 18, fontVariantNumeric: "tabular-nums" }}>
              <Precio precio={precio} textos={ajustes.textosDePrecios} />
            </span>
          </div>
          <BotonDeAccion
            boton={{ texto: seccion.textos.consultar, accion: accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: etiqueta }) }}
            ajustes={ajustes}
            variante="principal"
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * Una etiqueta cargada en minúscula («decant de 5 ml», para que el mensaje de WhatsApp se lea bien) se muestra con la inicial en
 * mayúscula por CSS. Solo las que empiezan en minúscula llevan la clase: una que ya empieza en mayúscula o con un número se dibuja
 * como siempre, sin el pseudoelemento `::first-letter`, que no es gratis para el texto.
 */
function empiezaEnMinuscula(etiqueta: string): boolean {
  const inicial = etiqueta.charAt(0);
  return inicial !== inicial.toLocaleUpperCase("es-AR");
}

/**
 * Las presentaciones de un producto que están en promoción. El armado solo entrega productos con alguna vigente, así que nunca
 * queda vacía; si un dato roto lo dejara así, se muestran todas antes que una fila sin precio.
 */
export function presentacionesEnPromocion(producto: Producto): Producto["presentaciones"] {
  const enPromocion = producto.presentaciones.filter(({ precio }) => precio.promocional !== null);
  return enPromocion.length > 0 ? enPromocion : producto.presentaciones;
}
