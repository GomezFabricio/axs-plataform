"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, Diapositiva, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Icono } from "../../basicos/Icono";
import { ImagenOSilueta } from "../../basicos/ImagenOSilueta";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { Precio } from "../../basicos/Precio";
import { hayParaCuando, LoQueDiceElParaCuando } from "../../catalogo/catalogo/DatosDelProducto";
import { PREFIJO_DE_LA_FICHA } from "../../catalogo/vitrina/direccion";
import { useSeMueve } from "../../movimiento/seMueve";
import { ESPERA_DE_LA_FUENTE_EN_LA_PISTA } from "../estatica";
import { ControlDelGiro } from "../giro/ControlDelGiro";
import { ANCHO_DEL_GIRO_GRANDE, conexionSinGiro, TAMANOS_DEL_GIRO } from "../giro/fuente";
import { VideoDelGiro } from "../giro/VideoDelGiro";
import { useNavegador } from "../navegador";
import { materialDeGiro, type ManifiestoDeLujo, type MaterialDeGiro } from "../tipos";
import { MINIMO_DE_DIAPOSITIVAS } from "./Escenario";
import { ESTILO_DE_LOS_GIROS } from "./giros.css";
import { usarTramoActivo } from "./usarTramoActivo";

/**
 * La pasarela de productos, variante `giros` (DP12 del rediseño de los sitios, la sección «Lo que vas a oler» de la maqueta
 * `direccion-a-v5.html`): el giro de cada perfume sobre la banda de estudio (D7), con su casa, su nombre, sus notas, para cuándo, la
 * primera presentación con su precio, «Ver la ficha» (`#perfume/<ancla>`, la del contrato: la ficha es la del catálogo «vitrina», DP15) y
 * el control del giro. El texto nunca va encima del giro. Es una lista con dos modos (`data-modo`):
 *
 * - **`fila`**, lo del servidor: la lista quieta (cinco columnas en escritorio, un carrusel en el celular) con el cuadro final de cada
 *   giro y «Ver el giro», escondido hasta saber si hay movimiento y conexión. Es lo que queda con menos movimiento o con el estilo
 *   `sin-animacion`: ningún giro anda solo y «Ver el giro» pone en bucle solo ese (`pedido`), que pasa a «Pausar el giro».
 * - **`pista`**, al hidratar, si se mueve (`useSeMueve`) y hay material de giro para todos: el escenario pegado durante
 *   `--pasos` × 105 % del alto de la pantalla, un tramo por perfume, y el tramo activo lo dice su centinela (`usarTramoActivo`, con un
 *   `IntersectionObserver`; nada escucha el scroll). Solo anda el giro del tramo activo y el que sale se pausa; los cinco nunca bajan a la
 *   vez. Los tramos que no son el activo son `inert`: si el foco estaba en el que se tapa, pasa al mismo lugar del tramo nuevo («Ver
 *   la ficha» o el control), así nunca queda en `<body>`. Debajo, el índice con un botón por perfume, que lleva a su centinela; en el
 *   celular los botones no se ven pero siguen en el orden del foco y para el lector, y aparecen al recibir el foco. El texto va en la
 *   caja de arriba del índice, que mide su alto (`--alto-del-indice`, con un `ResizeObserver`): crezca lo que crezca, no lo pisa.
 *
 * Con ahorro de datos o una conexión lenta (L2), la pista funciona igual, con los cuadros finales y sin video: `VideoDelGiro` no le da
 * fuente y `ControlDelGiro` se esconde (`conexionSinGiro`, que es la regla de `debeSerEstatica` para la conexión). Sin material de giro
 * para alguno, la fila entera con las fotos del CMS y ningún video ni control; una foto del CMS ilustrativa lleva su leyenda si el sitio
 * escribió el texto (decants lo deja vacío, D8). Con el material no hay leyenda: el giro se produce con el frasco real. Con menos de dos
 * perfumes no dibuja nada, como la otra variante.
 *
 * Cada giro tiene su nombre en la pausa (`idDelGiro`): «Ver el giro» saca de la pausa solo al que la persona pidió.
 */
export function Giros({ seccion, ajustes, manifiesto }: PropiedadesDeSeccion<SeccionDePasarelaDeProductos> & { manifiesto: ManifiestoDeLujo }): ReactNode {
  const { diapositivas, textos } = seccion;
  const materiales = useMemo(() => diapositivas.map((diapositiva) => materialDeGiro(manifiesto, diapositiva.material)), [diapositivas, manifiesto]);
  const hayMaterial = materiales.length > 0 && materiales.every((material) => material !== null);
  const seMueve = useSeMueve();
  const navegador = useNavegador();
  const centinelas = useRef<HTMLElement[]>([]);
  const activo = usarTramoActivo(centinelas, diapositivas.length);
  const pasos = useRef<HTMLLIElement[]>([]);
  const escena = useRef<HTMLDivElement>(null);
  const refDelIndice = useRef<HTMLElement>(null);
  const refDeLaSeccion = useRef<HTMLElement>(null);
  /** La sección de la dirección con la que se entró, si va después de la pasarela y el navegador ya la puso en su lugar. */
  const destinoDeLaDireccion = useRef<HTMLElement | null>(null);
  /** Dónde está el foco dentro de la lista: en qué tramo y si en «Ver la ficha» o en el control. */
  const enfocado = useRef<{ tramo: number; enElControl: boolean } | null>(null);
  const activoAntes = useRef(activo);
  const [pedidos, setPedidos] = useState<ReadonlySet<number>>(() => new Set());
  const [fallidos, setFallidos] = useState<ReadonlySet<number>>(() => new Set());
  const pedir = useCallback((indice: number) => setPedidos((antes) => new Set(antes).add(indice)), []);
  const fallar = useCallback((indice: number) => setFallidos((antes) => new Set(antes).add(indice)), []);
  const base = useId();
  // Antes de hidratar (`navegador` nulo) es siempre la fila: el servidor y la primera pasada del cliente coinciden.
  const modo = hayMaterial && navegador !== null && seMueve ? "pista" : "fila";

  // El tramo que tenía el foco se tapa (`inert`): el foco pasa al mismo lugar del tramo nuevo, antes de que el navegador lo suelte.
  useLayoutEffect(() => {
    const antes = activoAntes.current;
    activoAntes.current = activo;
    const foco = enfocado.current;
    if (modo !== "pista" || antes === activo || foco === null || foco.tramo !== antes) return;
    const nuevo = pasos.current[activo];
    const destino = (foco.enElControl ? nuevo?.querySelector<HTMLElement>("[data-control-giro]:not([hidden])") : null) ?? nuevo?.querySelector<HTMLElement>("[data-ver-la-ficha]");
    destino?.focus({ preventScroll: true });
  }, [activo, modo]);

  // Al entrar por la dirección de una sección que va después (`/#catalogo`), el navegador ya bajó hasta ella con la fila; la pista
  // mide varias pantallas más y la empujaría hacia abajo (el anclaje del scroll no lo corrige si lo de arriba se mueve con `view()`).
  // Se mira al hidratar, todavía con la fila, y al pasar a la pista se la vuelve a poner en su lugar, antes de que se pinte.
  useLayoutEffect(() => {
    destinoDeLaDireccion.current = destinoEnSuLugar(refDeLaSeccion.current);
  }, []);
  useLayoutEffect(() => {
    const destino = destinoDeLaDireccion.current;
    if (modo !== "pista" || destino === null) return;
    destinoDeLaDireccion.current = null;
    destino.scrollIntoView({ block: "start", behavior: "instant" });
  }, [modo]);

  // El alto del índice, para que el texto le deje su lugar (crece si los nombres van en dos filas).
  useEffect(() => {
    const elemento = refDelIndice.current;
    const caja = escena.current;
    if (modo !== "pista" || elemento === null || caja === null || typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada === undefined) return;
      const alto = entrada.borderBoxSize?.[0]?.blockSize ?? entrada.target.getBoundingClientRect().height;
      caja.style.setProperty("--alto-del-indice", `${Math.ceil(alto)}px`);
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [modo]);

  if (diapositivas.length < MINIMO_DE_DIAPOSITIVAS) return null;

  const alEnfocar = (evento: FocusEvent<HTMLOListElement>) => {
    const paso = evento.target.closest<HTMLLIElement>("[data-paso]");
    const tramo = paso === null ? -1 : pasos.current.indexOf(paso);
    enfocado.current = tramo === -1 ? null : { tramo, enElControl: evento.target.closest("[data-control-giro]") !== null };
  };
  // Se olvida dónde estaba si el foco se fue a otra parte o si la persona lo soltó (un clic en un lugar que no se enfoca: sin
  // `relatedTarget`, con el tramo a la vista); si se perdió porque el tramo se tapó (`inert`), se recuerda para devolverlo.
  const alDesenfocar = (evento: FocusEvent<HTMLOListElement>) => {
    const siguiente = evento.relatedTarget;
    if (siguiente instanceof Node) {
      if (!evento.currentTarget.contains(siguiente)) enfocado.current = null;
      return;
    }
    if (evento.target.closest("[inert]") === null) enfocado.current = null;
  };
  const idDelTitulo = `${base}-titulo`;
  const cantidad = diapositivas.length;
  const pista = { "--pasos": cantidad, "--avance": (activo + 1) / cantidad } as CSSProperties;

  return (
    <section
      ref={refDeLaSeccion}
      id={anclaDe(seccion.tipo)}
      className="giros"
      data-giros=""
      data-estudio=""
      data-modo={modo}
      aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo}
    >
      <style href="axs-pasarela-giros" precedence="default">
        {ESTILO_DE_LOS_GIROS}
      </style>
      {seccion.titulo === null && seccion.bajada === null ? null : (
        <div className="giros-intro">
          {seccion.titulo === null ? null : (
            <h2 id={idDelTitulo} className="giros-titulo">
              {seccion.titulo}
            </h2>
          )}
          {seccion.bajada === null ? null : (
            <p className="giros-bajada" data-bajada="">
              {seccion.bajada}
            </p>
          )}
        </div>
      )}
      <div className="giros-pista" data-pista="" style={pista}>
        {diapositivas.map((diapositiva, indice) => (
          <div
            key={`centinela-${indice}`}
            ref={(elemento) => {
              if (elemento !== null) centinelas.current[indice] = elemento;
            }}
            className="giros-centinela"
            data-centinela=""
            aria-hidden="true"
            style={{ "--i": indice } as CSSProperties}
          />
        ))}
        <div ref={escena} className="giros-escena">
          <ol className="giros-lista" onFocus={alEnfocar} onBlur={alDesenfocar}>
            {diapositivas.map((diapositiva, indice) => (
              <Paso
                key={`${diapositiva.producto.id}-${indice}`}
                referencia={(elemento) => {
                  if (elemento !== null) pasos.current[indice] = elemento;
                }}
                diapositiva={diapositiva}
                material={hayMaterial ? materiales[indice]! : null}
                estado={modo === "pista" ? (indice < activo ? "antes" : indice === activo ? "activo" : "despues") : null}
                anda={modo === "pista" ? indice === activo : pedidos.has(indice)}
                pedido={pedidos.has(indice)}
                quieto={modo === "pista" && !conexionSinGiro(navegador) ? "inicio" : "final"}
                tamanos={modo === "pista" ? TAMANOS_DEL_GIRO : TAMANOS_DE_LA_FILA}
                modoDelControl={modo === "pista" || pedidos.has(indice) ? "pausa" : "pedido"}
                fallo={fallidos.has(indice)}
                idDelGiro={`${base}-giro-${indice}`}
                seccion={seccion}
                ajustes={ajustes}
                alPedir={() => pedir(indice)}
                alFallar={() => fallar(indice)}
              />
            ))}
          </ol>
          {modo === "pista" ? (
            <nav ref={refDelIndice} className="giros-indice" aria-label={textos.indice}>
              <div className="giros-riel" aria-hidden="true">
                <span />
              </div>
              {diapositivas.map(({ producto }, indice) => (
                <button
                  key={`${producto.id}-${indice}`}
                  type="button"
                  aria-current={indice === activo ? "true" : undefined}
                  onClick={() => centinelas.current[indice]?.scrollIntoView({ block: "center", behavior: "smooth" })}
                >
                  {producto.nombre}
                </button>
              ))}
            </nav>
          ) : null}
        </div>
      </div>
    </section>
  );
}

/** El id que nombra la dirección, o nulo si está mal escrita («%E0%A4%A», que `decodeURIComponent` no lee): no lanza. */
function idDeLaDireccion(hash: string): string | null {
  try {
    return decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
}

/**
 * La sección que nombra la dirección (`#<id>`), si va después de la pasarela y está donde la deja el salto del navegador (arriba, con
 * su `scroll-margin-top`). Una dirección de ficha es de la vitrina, y una sección de antes no cambia de lugar.
 */
function destinoEnSuLugar(pasarela: HTMLElement | null): HTMLElement | null {
  const id = idDeLaDireccion(location.hash);
  if (pasarela === null || id === null || id === "" || `#${id}`.startsWith(PREFIJO_DE_LA_FICHA)) return null;
  const destino = document.getElementById(id);
  if (destino === null || pasarela.contains(destino) || !(pasarela.compareDocumentPosition(destino) & Node.DOCUMENT_POSITION_FOLLOWING)) return null;
  const margen = Number.parseFloat(getComputedStyle(destino).scrollMarginTop) || 0;
  return Math.abs(destino.getBoundingClientRect().top - margen) <= 2 ? destino : null;
}

/** El ancho de un cuadro de la fila: una de cinco columnas en escritorio (un 20 % de la pantalla) y el 80 % del carrusel en el celular. */
const TAMANOS_DE_LA_FILA = `(max-width: ${ANCHO_DEL_GIRO_GRANDE - 1}px) 80vw, 20vw`;

/** Un perfume de la lista: el giro (o la foto del CMS, sin material) y su texto, en la fila o como un tramo de la pista. */
function Paso({
  referencia,
  diapositiva,
  material,
  estado,
  anda,
  pedido,
  quieto,
  tamanos,
  modoDelControl,
  fallo,
  idDelGiro,
  seccion,
  ajustes,
  alPedir,
  alFallar,
}: {
  referencia: (elemento: HTMLLIElement | null) => void;
  diapositiva: Diapositiva;
  /** El giro de este perfume, o nulo si la pasarela va con las fotos del CMS (falta el material de alguno). */
  material: MaterialDeGiro | null;
  /** En la pista, dónde está este tramo respecto del activo; en la fila, nulo. */
  estado: "antes" | "activo" | "despues" | null;
  anda: boolean;
  pedido: boolean;
  quieto: "inicio" | "final";
  tamanos: string;
  modoDelControl: "pausa" | "pedido";
  fallo: boolean;
  idDelGiro: string;
  seccion: SeccionDePasarelaDeProductos;
  ajustes: Ajustes;
  alPedir: () => void;
  alFallar: () => void;
}): ReactNode {
  const { producto } = diapositiva;
  const presentacion = producto.presentaciones[0];
  const escalon = (orden: number) => ({ "--d": orden }) as CSSProperties;

  return (
    <li ref={referencia} className="giros-paso" data-paso="" {...(estado === null ? {} : { "data-estado": estado })} inert={estado !== null && estado !== "activo"}>
      <div className="giros-ventana">
        <div className="giros-marco">
          <div className="giros-marco-dentro">
            {material === null ? (
              <ImagenOSilueta medio={producto.imagen} forma="retrato" motivo="producto" recorte carga="lazy" tono="acento" />
            ) : (
              <VideoDelGiro
                material={material}
                activo={anda}
                quieto={quieto}
                alt={producto.imagen?.textoAlternativo ?? ""}
                pedido={pedido}
                tamanos={tamanos}
                idDelGiro={idDelGiro}
                esperaDeLaFuente={estado === null ? 0 : ESPERA_DE_LA_FUENTE_EN_LA_PISTA}
                alFallar={alFallar}
              />
            )}
          </div>
        </div>
      </div>
      <div className="giros-texto">
        <p className="giros-casa giros-lt" style={escalon(0)}>
          {producto.casa}
        </p>
        <h3 className="giros-nombre">
          <span className="giros-mascara">
            <span className="giros-nombre-dentro">{producto.nombre}</span>
          </span>
        </h3>
        {producto.notasSimples.length === 0 ? null : (
          <ul className="giros-notas giros-lt" data-notas="" style={escalon(2)}>
            {producto.notasSimples.map((nota) => (
              <li key={nota}>{nota}</li>
            ))}
          </ul>
        )}
        {hayParaCuando(producto) ? (
          <p className="giros-cuando giros-lt" style={escalon(3)}>
            <LoQueDiceElParaCuando producto={producto} />
          </p>
        ) : null}
        {presentacion === undefined ? null : (
          <p className="giros-precio giros-lt" style={escalon(4)}>
            <span className="giros-presentacion">{presentacion.etiqueta}</span>{" "}
            <span data-cifra="">
              <Precio precio={presentacion.precio} textos={ajustes.textosDePrecios} />
            </span>
          </p>
        )}
        <div className="giros-acciones giros-lt" style={escalon(5)}>
          <a className="giros-ficha" data-ver-la-ficha="" href={`#perfume/${producto.ancla}`}>
            {seccion.textos.verLaFicha}
            <Icono nombre="arrow-right" peso="regular" size={20} color="currentColor" />
          </a>
          {material === null || fallo ? null : <ControlDelGiro textos={seccion.textos} modo={modoDelControl} idDelGiro={idDelGiro} alPedir={alPedir} />}
        </div>
        {material === null && hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
      </div>
    </li>
  );
}
