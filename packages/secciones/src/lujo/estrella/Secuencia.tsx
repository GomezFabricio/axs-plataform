"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, Producto, SeccionDeProductoEstrella } from "@axs/cms-client";
import { useMotionValueEvent, useScroll } from "framer-motion";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { useSeMueve } from "../../movimiento/seMueve";
import { debeSerEstatica, ESPERA_DEL_PRIMER_VIDEO } from "../estatica";
import { useEnPantalla, useNavegador } from "../navegador";
import { materialDeSecuencia, rutaDelMaterial, type ManifiestoDeLujo, type MaterialDeSecuencia } from "../tipos";
import { crearCargaDeCuadros, cuadroMasCercano, cuadroParaAvance, type CargaDeCuadros } from "./cargarCuadros";
import { dibujarCuadro, type CajaDelLienzo } from "./dibujarCuadro";
import { CierreDelProducto, PosterDelProducto, SecuenciaEstatica, TextoDelMomento } from "./SecuenciaEstatica";

/**
 * El producto estrella, variante `secuencia` (diseño del molde de perfumerías, sección 8.2): una secuencia de cuadros que avanza con
 * el scroll, como en los sitios de Apple. La sección mide unas cuatro pantallas; un lienzo queda fijo (`sticky`) a la derecha
 * (arriba en el celular) y dibuja el cuadro que corresponde al avance del scroll dentro de la sección, mientras los momentos pasan
 * al costado (debajo en el celular), cada uno con su entrada por `whileInView`. Al final, el nombre, el precio y el botón. Sin
 * aviso de bajar (reglas anti-IA, sección 7).
 *
 * El avance lo da `useScroll` de Framer Motion sobre la sección, y el cuadro se dibuja en el siguiente cuadro de animación: nunca
 * escucha el evento de scroll, y Lenis sigue como en el resto del sitio. Lo mueve la persona al bajar: cuando deja de bajar, nada se
 * mueve, así que la pauta de lo que se mueve solo (WCAG 2.2.2) no aplica (D65).
 *
 * Lo del servidor es la versión estática (`SecuenciaEstatica`), y la sección queda así con menos movimiento, con ahorro de datos,
 * con una conexión lenta o sin material (`debeSerEstatica`). Como la secuencia mide varias pantallas y la estática lo que su
 * contenido, el cambio cambia el alto de la sección: pasa a la secuencia solo si la sección está todavía abajo de la pantalla, así
 * nunca mueve lo que la persona está mirando. Si el primer cuadro no llega en 4 segundos, o falla, deja de pedir cuadros: con la
 * sección todavía abajo vuelve a la estática, y si ya está a la vista se queda en el póster, sin cambiar de alto.
 *
 * Si el producto llega nulo (no puede salir: desactivado, de otro cliente o sin foto en lo publicado), no dibuja nada.
 */
export function Secuencia({ seccion, ajustes, manifiesto }: PropiedadesDeSeccion<SeccionDeProductoEstrella> & { manifiesto: ManifiestoDeLujo }): ReactNode {
  const { producto } = seccion;
  const seMueve = useSeMueve();
  const material = useMemo(() => materialDeSecuencia(manifiesto, seccion.material), [manifiesto, seccion.material]);
  const hayMaterial = material !== null && material.cuadros.grande.length > 0 && material.cuadros.chico.length > 0;
  const navegador = useNavegador();
  const referencia = useRef<HTMLElement>(null);
  const idDelTitulo = useId();
  const [enSecuencia, setEnSecuencia] = useState(false);
  /** Si el primer cuadro ya no llegó una vez: no se vuelve a intentar. */
  const fallo = useRef(false);

  const puedeMoverse =
    navegador !== null &&
    !debeSerEstatica({ seMueve, ahorroDeDatos: navegador.ahorroDeDatos, tipoDeConexion: navegador.tipoDeConexion, hayMaterial });
  useEffect(() => {
    if (!puedeMoverse) setEnSecuencia(false);
    else if (!fallo.current && abajoDeLaPantalla(referencia.current)) setEnSecuencia(true);
  }, [puedeMoverse]);

  const alFallar = useCallback(() => {
    fallo.current = true;
    if (abajoDeLaPantalla(referencia.current)) setEnSecuencia(false);
  }, []);

  if (producto === null) return null;

  return (
    <section
      ref={referencia}
      id={anclaDe(seccion.tipo)}
      className="estrella"
      data-estrella=""
      data-modo={enSecuencia ? "secuencia" : "estatica"}
      aria-labelledby={idDelTitulo}
    >
      <style href="axs-producto-estrella" precedence="default">
        {ESTILO_DEL_PRODUCTO_ESTRELLA}
      </style>
      {enSecuencia && material !== null ? (
        <SecuenciaEnMovimiento
          seccion={seccion}
          producto={producto}
          ajustes={ajustes}
          material={material}
          cuadrosGrandes={navegador?.cuadrosGrandes ?? false}
          referencia={referencia}
          idDelTitulo={idDelTitulo}
          alFallar={alFallar}
        />
      ) : (
        <SecuenciaEstatica seccion={seccion} producto={producto} ajustes={ajustes} poster={material?.poster ?? null} idDelTitulo={idDelTitulo} />
      )}
    </section>
  );
}

/**
 * Cuánto puede asomar la sección por abajo de la pantalla y todavía pasar a la secuencia, en píxeles (D67). Pegada a una portada que
 * mide la pantalla, su `top` vale justo `innerHeight` con la página arriba: sin margen, un píxel de scroll antes de hidratar la dejaba
 * estática para siempre. En esos 40 px las dos versiones muestran lo mismo: el aire de arriba del texto (al menos 44 px en escritorio)
 * y el póster (en el celular va arriba de todo), así que el cambio no mueve ningún texto que la persona esté viendo.
 */
export const MARGEN_DEL_ARRANQUE = 40;

/** Si la sección empieza abajo de lo que se ve (con el margen del arranque): cambiarle el alto no mueve nada de lo que la persona está mirando. */
function abajoDeLaPantalla(elemento: HTMLElement | null): boolean {
  return elemento !== null && elemento.getBoundingClientRect().top >= window.innerHeight - MARGEN_DEL_ARRANQUE;
}

/** Cuánto antes de entrar en pantalla se empiezan a pedir los cuadros: una pantalla. */
const MARGEN_DE_CARGA = "100% 0px";

/**
 * La secuencia: el lienzo fijo, con el póster debajo (es lo que se ve hasta que llega el primer cuadro), y el recorrido con el
 * título, los momentos y el cierre.
 *
 * Los cuadros se piden cuando la sección está a una pantalla y el póster ya llegó (`crearCargaDeCuadros`): primero la primera pasada
 * (el 0 y uno de cada ocho) y después una ventana alrededor del cuadro que se ve, con un tope de memoria (D66). Con la sección fuera
 * de pantalla se suelta todo salvo la primera pasada, y al volver se rearma la ventana. Los grandes desde 1024 px o con un puntero
 * fino; si no, los del celular. Cada avance del scroll pide un dibujo para el siguiente cuadro de animación, y varios avances en el
 * mismo cuadro dejan uno solo. Se dibuja el cuadro del avance o, si no llegó, el más cercano que haya; cuando llega uno más cerca,
 * se vuelve a dibujar. El tamaño de la caja lo da un `ResizeObserver`, no se mide en cada dibujo.
 */
function SecuenciaEnMovimiento({
  seccion,
  producto,
  ajustes,
  material,
  cuadrosGrandes,
  referencia,
  idDelTitulo,
  alFallar,
}: {
  seccion: SeccionDeProductoEstrella;
  producto: Producto;
  ajustes: Ajustes;
  material: MaterialDeSecuencia;
  cuadrosGrandes: boolean;
  referencia: RefObject<HTMLElement | null>;
  idDelTitulo: string;
  alFallar: () => void;
}): ReactNode {
  const rutas = useMemo(() => (cuadrosGrandes ? material.cuadros.grande : material.cuadros.chico).map(rutaDelMaterial), [cuadrosGrandes, material]);
  const { scrollYProgress } = useScroll({ target: referencia, offset: ["start start", "end end"] });
  const { enPantalla } = useEnPantalla(referencia, MARGEN_DE_CARGA);
  const enPantallaAhora = useRef(enPantalla);
  enPantallaAhora.current = enPantalla;
  const lienzo = useRef<HTMLCanvasElement>(null);
  const carga = useRef<CargaDeCuadros<HTMLImageElement> | null>(null);
  const caja = useRef<CajaDelLienzo>({ ancho: 0, alto: 0 });
  const dibujado = useRef<{ cuadro: number; ancho: number; alto: number } | null>(null);
  const animacion = useRef<number | null>(null);
  const [posterListo, setPosterListo] = useState(false);
  const alLlegarElPoster = useCallback(() => setPosterListo(true), []);
  const poster = useRef<HTMLDivElement>(null);
  // La sección ya estuvo cerca una vez: desde ahí corre la espera de 4 segundos, haya llegado o no el póster.
  const [cerca, setCerca] = useState(false);
  if (!cerca && enPantalla) setCerca(true);
  const [detenida, setDetenida] = useState(false);
  const pedir = cerca && posterListo && !detenida;

  const cuadroDelAvance = useCallback(() => cuadroParaAvance(scrollYProgress.get(), rutas.length), [scrollYProgress, rutas]);

  const dibujar = useCallback(() => {
    animacion.current = null;
    const elemento = lienzo.current;
    const cargados = carga.current;
    if (elemento === null || cargados === null) return;
    const pedido = cuadroDelAvance();
    if (enPantallaAhora.current) cargados.centrar(pedido);
    const cuadro = cuadroMasCercano(pedido, cargados.listos);
    const imagen = cuadro === null ? undefined : cargados.imagen(cuadro);
    if (cuadro === null || imagen === undefined) return;
    const { ancho, alto } = caja.current;
    const antes = dibujado.current;
    if (antes !== null && antes.cuadro === cuadro && antes.ancho === ancho && antes.alto === alto) return;
    const contexto = elemento.getContext("2d");
    if (contexto === null) return;
    dibujarCuadro(contexto, imagen, { ancho, alto }, window.devicePixelRatio);
    dibujado.current = { cuadro, ancho, alto };
    elemento.dataset["cuadro"] = String(cuadro);
  }, [cuadroDelAvance]);

  const pedirDibujo = useCallback(() => {
    animacion.current ??= requestAnimationFrame(dibujar);
  }, [dibujar]);
  useMotionValueEvent(scrollYProgress, "change", pedirDibujo);

  const detener = useCallback(() => {
    setDetenida(true);
    alFallar();
  }, [alFallar]);

  // El póster pudo llegar antes de hidratar: entonces no avisa.
  useEffect(() => {
    const imagen = poster.current?.querySelector("img");
    if (imagen?.complete && imagen.naturalWidth > 0) setPosterListo(true);
  }, []);

  // Si en 4 segundos desde que la sección se acercó no llegó ningún cuadro, no se piden más (DP6 y D66).
  useEffect(() => {
    if (!cerca) return;
    const espera = setTimeout(() => {
      if ((carga.current?.listos.size ?? 0) === 0) detener();
    }, ESPERA_DEL_PRIMER_VIDEO);
    return () => clearTimeout(espera);
  }, [cerca, detener]);

  // Los cuadros, con su tope. Si falla el primero y todavía no llegó ninguno, tampoco se piden más; si ya llegaron otros, se
  // dibuja el más cercano que haya.
  useEffect(() => {
    if (!pedir) return;
    const nueva = crearCargaDeCuadros(rutas, {
      alCargar: () => pedirDibujo(),
      alFallar: (indice) => {
        if (indice === 0 && nueva.listos.size === 0) detener();
      },
    });
    carga.current = nueva;
    nueva.centrar(cuadroDelAvance());
    return () => {
      nueva.cancelar();
      carga.current = null;
    };
  }, [pedir, rutas, pedirDibujo, detener, cuadroDelAvance]);

  // Fuera de pantalla se suelta todo salvo la primera pasada; al volver, la ventana se rearma donde está el avance.
  useEffect(() => {
    const cargados = carga.current;
    if (cargados === null) return;
    if (enPantalla) {
      cargados.centrar(cuadroDelAvance());
      pedirDibujo();
    } else {
      cargados.soltar();
    }
  }, [enPantalla, cuadroDelAvance, pedirDibujo]);

  // El tamaño de la caja: se mide una vez al montar y después lo avisa el `ResizeObserver` (la ventana, el celular que gira).
  useEffect(() => {
    const elemento = lienzo.current;
    if (elemento === null) return;
    const { width, height } = elemento.getBoundingClientRect();
    caja.current = { ancho: width, alto: height };
    if (typeof ResizeObserver === "undefined") return;
    const observador = new ResizeObserver(([entrada]) => {
      if (entrada === undefined) return;
      caja.current = { ancho: entrada.contentRect.width, alto: entrada.contentRect.height };
      pedirDibujo();
    });
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [pedirDibujo]);

  useEffect(
    () => () => {
      if (animacion.current !== null) cancelAnimationFrame(animacion.current);
    },
    [],
  );

  return (
    <div className="estrella-secuencia">
      <div ref={poster} className="estrella-lienzo">
        <PosterDelProducto poster={material.poster} producto={producto} alLlegar={alLlegarElPoster} />
        <canvas ref={lienzo} aria-hidden="true" />
      </div>
      <div className="estrella-recorrido">
        <div className="estrella-paso estrella-paso-titulo">
          <h2 id={idDelTitulo} className="estrella-titulo">
            {seccion.titulo}
          </h2>
        </div>
        <ol className="estrella-momentos">
          {seccion.momentos.map((momento, posicion) => (
            <li key={posicion} className="estrella-paso">
              <Reveal desplazamiento={16} duracion={0.9}>
                <TextoDelMomento momento={momento} />
              </Reveal>
            </li>
          ))}
        </ol>
        <div className="estrella-paso estrella-paso-cierre">
          <CierreDelProducto seccion={seccion} producto={producto} ajustes={ajustes} />
        </div>
      </div>
    </div>
  );
}

/*
 * Las dos versiones comparten las columnas: el texto a la izquierda (dos quintos) y la imagen a la derecha (tres quintos), al
 * revés que la pasarela, así las dos secciones de lujo no se repiten una debajo de la otra. La imagen va de borde a borde y sin
 * radio: es material, no una tarjeta. En el celular, la imagen arriba y el texto debajo.
 *
 * La estática: la foto del alto del texto (en el celular, cuadrada, como el material) y los momentos separados por un filete
 * fino. La secuencia: el lienzo fijo del alto de la pantalla y cada paso del recorrido con su pantalla, así la sección mide unas
 * cuatro. En el celular, el lienzo ocupa el 62 % de arriba y el recorrido pasa por debajo de él, cada paso un poco más alto que la
 * franja que queda (38 %), así en ella se lee un momento por vez. Lo que recibe el foco en el recorrido lleva el alto del lienzo
 * como `scroll-margin-top`: al llegar con el teclado, el navegador lo deja debajo del lienzo y no tapado (WCAG 2.4.11).
 */
const ESTILO_DEL_PRODUCTO_ESTRELLA = `.estrella {
  position: relative;
  font-family: var(--fuente-texto);
  background: var(--fondo);
  color: var(--texto);
}
.estrella-estatica,
.estrella-secuencia {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
}
.estrella-foto {
  grid-column: 2;
  grid-row: 1;
  position: relative;
  overflow: hidden;
  background: var(--superficie);
}
.estrella-foto-con-leyenda {
  grid-column: 2;
  grid-row: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.estrella-foto-con-leyenda > .estrella-foto {
  flex: 1 1 auto;
}
.estrella-foto-con-leyenda > [data-leyenda-ilustrativa] {
  padding: 0 clamp(16px, 2vw, 28px) 12px;
}
.estrella-lienzo {
  grid-column: 2;
  grid-row: 1;
  align-self: start;
  position: sticky;
  top: 0;
  height: 100svh;
  overflow: hidden;
  background: var(--superficie);
}
.estrella-lienzo > img,
.estrella-lienzo > canvas {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
}
.estrella-texto,
.estrella-recorrido {
  grid-column: 1;
  grid-row: 1;
  min-width: 0;
  padding-inline: clamp(28px, 4.4vw, 80px);
}
.estrella-texto {
  display: flex;
  flex-direction: column;
  gap: 44px;
  padding-block: clamp(44px, 5.6vw, 96px);
}
.estrella-titulo {
  margin: 0;
  max-width: 16ch;
  font-family: var(--fuente-titulos);
  font-weight: 400;
  font-size: clamp(32px, 3.4vw, 52px);
  line-height: 1.08;
  letter-spacing: -0.01em;
  text-wrap: balance;
}
.estrella-momentos {
  margin: 0;
  padding: 0;
  list-style: none;
}
.estrella-texto .estrella-momentos > li {
  padding: 20px 0 22px;
  border-top: 1px solid var(--borde-tenue);
}
.estrella-momento-titulo {
  margin: 0;
  font-family: var(--fuente-titulos);
  font-weight: 400;
  font-size: clamp(21px, 1.8vw, 27px);
  line-height: 1.2;
  text-wrap: balance;
}
.estrella-momento-texto {
  margin: 8px 0 0;
  max-width: 42ch;
  font-size: 16px;
  line-height: 1.6;
  color: var(--texto-secundario);
  text-wrap: pretty;
}
.estrella-casa {
  margin: 0;
  font-size: 15px;
  line-height: 1.4;
  color: var(--texto-secundario);
}
.estrella-nombre {
  margin: 10px 0 0;
  font-family: var(--fuente-titulos);
  font-weight: 400;
  font-size: clamp(44px, 5vw, 80px);
  line-height: 1;
  letter-spacing: -0.015em;
  text-wrap: balance;
}
.estrella-precio {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  margin: 22px 0 30px;
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
.estrella-presentacion {
  font-size: 14px;
  color: var(--texto-tenue);
}
.estrella-paso {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-height: 90svh;
  padding-block: 64px;
}
.estrella-paso-titulo {
  min-height: 80svh;
}
.estrella-paso-cierre {
  min-height: 100svh;
}
.estrella-paso-titulo .estrella-titulo {
  font-size: clamp(36px, 4.2vw, 64px);
}
.estrella-recorrido .estrella-momento-titulo {
  font-size: clamp(28px, 2.8vw, 44px);
  line-height: 1.12;
}
.estrella-recorrido .estrella-momento-texto {
  margin-top: 16px;
  max-width: 34ch;
  font-size: 17px;
}
@media (max-width: 767px) {
  .estrella-estatica {
    grid-template-columns: minmax(0, 1fr);
  }
  .estrella-foto {
    grid-column: 1;
    grid-row: 1;
    aspect-ratio: 1 / 1;
  }
  .estrella-foto-con-leyenda {
    grid-column: 1;
    grid-row: 1;
  }
  .estrella-foto-con-leyenda > .estrella-foto {
    flex: none;
  }
  .estrella-foto-con-leyenda > [data-leyenda-ilustrativa] {
    padding-inline: 20px;
  }
  .estrella-texto {
    grid-column: 1;
    grid-row: 2;
    gap: 32px;
    padding: 32px 20px 48px;
  }
  .estrella-secuencia {
    --alto-del-lienzo: 62svh;
    display: block;
  }
  .estrella-lienzo {
    z-index: 1;
    height: var(--alto-del-lienzo);
  }
  .estrella-recorrido :is(a, button, input, select, textarea, [tabindex]) {
    scroll-margin-top: var(--alto-del-lienzo);
  }
  .estrella-recorrido {
    padding-inline: 20px;
  }
  .estrella-paso {
    min-height: 42svh;
    padding-block: 24px;
  }
  .estrella-paso-titulo .estrella-titulo {
    font-size: clamp(32px, 9vw, 40px);
  }
  .estrella-paso-titulo,
  .estrella-paso-cierre {
    min-height: 38svh;
  }
  .estrella-nombre {
    font-size: clamp(38px, 11vw, 48px);
  }
}`;
