"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Ajustes, Diapositiva, SeccionDePasarelaDeProductos } from "@axs/cms-client";
import { motion } from "framer-motion";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { preload } from "react-dom";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Icono } from "../../basicos/Icono";
import { hayLeyendaIlustrativa, LeyendaIlustrativa } from "../../basicos/LeyendaIlustrativa";
import { lineaDelPerfume } from "../../basicos/lineaDelPerfume";
import { Precio } from "../../basicos/Precio";
import { accionDeConsulta } from "../../enlaces";
import { useSeMueve } from "../../movimiento/seMueve";
import { debeSerEstatica, ESPERA_DEL_PRIMER_VIDEO, LIMITE_DEL_MOVIMIENTO_SOLO } from "../estatica";
import { useEnPantalla, useNavegador } from "../navegador";
import { materialDePasarela, rutaDelMaterial, srcSetDelPoster, type ManifiestoDeLujo, type MaterialDePasarela, type VideoDeLujo } from "../tipos";
import { CAPA, EASE_DE_LA_PASARELA, FUNDIDO_AL_DETENERSE, TAMANOS_DEL_POSTER } from "./medidas";
import { PasarelaEstatica } from "./PasarelaEstatica";
import { usarTramos, type TramosDeLaPasarela, type Tramo } from "./usarTramos";

/**
 * La pasarela de productos, variante `escenario` (diseño del molde de perfumerías, sección 8.1): video por tramos de un grupo chico
 * de productos. Ocupa la pantalla entera: en escritorio, el escenario a la izquierda en el 60 % del ancho y, a la derecha, sobre el
 * fondo de la paleta, la casa, el nombre, la familia, la descripción, el precio de la primera presentación, el botón de consulta y
 * los controles; en el celular, el escenario arriba (70 % del alto) y la información debajo. El texto nunca va encima del video:
 * el escenario es material (el fondo de estudio viene en el video, como una foto de borde a borde), no un tema oscuro.
 *
 * Si la diapositiva que se ve no tiene material y el escenario dibuja la foto del producto del CMS, y esa foto está marcada como
 * ilustrativa, la leyenda va con la información del producto (nunca en el escenario). Con el póster o el video del material, que se
 * produce con el frasco real, no hay foto del CMS que ilustrar.
 *
 * Lo del servidor es la versión estática (`PasarelaEstatica`): todo se ve sin JavaScript. Al hidratar pasa al video solo si la
 * sección entró en pantalla, se mueve (`useSeMueve`), la conexión lo permite y hay material para todas las diapositivas
 * (`debeSerEstatica`). Si el primer video no puede reproducirse en 4 segundos, o un video falla, vuelve a la estática y no lo
 * intenta más. Con menos de dos diapositivas no dibuja nada (una pasarela de uno no es una pasarela; lo publicado ya lo impide).
 *
 * Con el cuadro de inicio del material (`inicio`, opcional: el primer cuadro de la entrada, para el material cuyo póster es el último
 * cuadro y no el primero), eso es lo que se ve entre que la pasarela pasa al video y que termina la entrada; sin él, el póster. La
 * versión estática muestra siempre el póster. Si la sección trae una `nota`, va debajo del escenario (nunca dentro: el escenario es
 * solo material), en la misma columna.
 *
 * Lo que se mueve solo dura 5 segundos o menos (WCAG 2.2.2, D64): la entrada del primero y el giro hasta ese límite, y después
 * el póster, quieto. Lo que pide la persona con los controles (la salida, la entrada y un giro entero) corre completo y termina
 * en el póster. Nada queda en bucle.
 *
 * Los controles son dos íconos con el `aria-label` de los textos de la sección (D50); las flechas del teclado hacen lo mismo
 * cuando el foco está en la sección. Nunca escucha el scroll: lo que ve la pantalla lo dice un `IntersectionObserver`.
 */

/** Las diapositivas que hacen falta para que la pasarela se dibuje (el mínimo de la regla de publicación, H7). */
export const MINIMO_DE_DIAPOSITIVAS = 2;

export function Escenario({ seccion, ajustes, manifiesto }: PropiedadesDeSeccion<SeccionDePasarelaDeProductos> & { manifiesto: ManifiestoDeLujo }): ReactNode {
  const { diapositivas } = seccion;
  // Una nota de solo espacios es una nota ausente: sin esto dibujaría un `<p>` vacío con su relleno.
  const nota = seccion.nota?.trim() ? seccion.nota : null;
  const seMueve = useSeMueve();
  const materiales = useMemo(() => diapositivas.map((diapositiva) => materialDePasarela(manifiesto, diapositiva.material)), [diapositivas, manifiesto]);
  const hayMaterial = materiales.length > 0 && materiales.every((material) => material !== null);
  const navegador = useNavegador();
  const referencia = useRef<HTMLElement>(null);
  const { vista, enPantalla } = useEnPantalla(referencia);
  const [fallo, setFallo] = useState(false);
  const alFallar = useCallback(() => setFallo(true), []);

  const estatica =
    navegador === null ||
    !vista ||
    fallo ||
    debeSerEstatica({ seMueve, ahorroDeDatos: navegador.ahorroDeDatos, tipoDeConexion: navegador.tipoDeConexion, hayMaterial });
  const tramos = usarTramos(diapositivas, manifiesto, !estatica);
  const idDelTitulo = useId();

  if (diapositivas.length < MINIMO_DE_DIAPOSITIVAS) return null;

  const alPresionar = (evento: KeyboardEvent<HTMLElement>) => {
    if (evento.key === "ArrowRight") tramos.siguiente();
    else if (evento.key === "ArrowLeft") tramos.anterior();
    else return;
    evento.preventDefault();
  };

  return (
    <section
      ref={referencia}
      id={anclaDe(seccion.tipo)}
      className="pasarela"
      data-pasarela=""
      data-indice={tramos.indice}
      data-tramo={tramos.tramo}
      {...(nota === null ? {} : { "data-con-nota": "" })}
      aria-labelledby={seccion.titulo === null ? undefined : idDelTitulo}
      onKeyDown={alPresionar}
    >
      <style href="axs-pasarela-escenario" precedence="default">
        {ESTILO_DE_LA_PASARELA}
      </style>
      <div className="pasarela-escenario" data-escenario="" data-modo={estatica ? "estatica" : "video"}>
        {estatica ? (
          <PasarelaEstatica
            diapositivas={diapositivas}
            materiales={materiales}
            indice={tramos.indice}
            seMueve={seMueve}
            ahorroDeDatos={navegador?.ahorroDeDatos ?? false}
            enPantalla={enPantalla}
          />
        ) : (
          <VideoDelEscenario
            diapositivas={diapositivas}
            materiales={materiales as readonly MaterialDePasarela[]}
            tramos={tramos}
            enPantalla={enPantalla}
            medida={navegador?.escritorio ? "grande" : "chico"}
            alFallar={alFallar}
          />
        )}
      </div>
      {nota === null ? null : (
        <p className="pasarela-nota" data-nota="">
          {nota}
        </p>
      )}
      <Informacion
        seccion={seccion}
        ajustes={ajustes}
        tramos={tramos}
        seMueve={seMueve}
        idDelTitulo={idDelTitulo}
        conFotoDelCms={estatica && materiales[tramos.indice] === null}
      />
    </section>
  );
}

/** El costado (o, en el celular, lo de abajo): el título de la sección, el producto que se ve, la consulta y los controles. */
function Informacion({
  seccion,
  ajustes,
  tramos,
  seMueve,
  idDelTitulo,
  conFotoDelCms,
}: {
  seccion: SeccionDePasarelaDeProductos;
  ajustes: Ajustes;
  tramos: TramosDeLaPasarela;
  seMueve: boolean;
  idDelTitulo: string;
  /** El escenario dibuja la foto del producto del CMS (la versión estática de una diapositiva sin material). */
  conFotoDelCms: boolean;
}): ReactNode {
  const { indice, tramo, ocupado } = tramos;
  const primera = useRef(indice);
  const { producto } = seccion.diapositivas[indice]!;
  const presentacion = producto.presentaciones[0]!;
  const linea = lineaDelPerfume(producto);
  // El cambio de producto es un fundido: se va con la salida del video y llega con la entrada. La primera vez, nada: se ve sin
  // JavaScript. Con menos movimiento, de una vez.
  const conFundido = seMueve && indice !== primera.current;

  return (
    <div className="pasarela-informacion" data-informacion="">
      {seccion.titulo === null ? null : (
        <h2 id={idDelTitulo} className="pasarela-titulo">
          {seccion.titulo}
        </h2>
      )}
      <div className="pasarela-producto" aria-live="polite">
        <motion.div
          key={indice}
          initial={conFundido ? { opacity: 0 } : false}
          animate={{ opacity: seMueve && tramo === "saliendo" ? 0 : 1 }}
          transition={{ duration: tramo === "saliendo" ? 0.35 : 0.6, ease: EASE_DE_LA_PASARELA }}
        >
          <p className="pasarela-casa">{producto.casa}</p>
          <h3 data-nombre="" className="pasarela-nombre">
            {producto.nombre}
          </h3>
          {linea === null ? null : <p className="pasarela-familia">{linea}</p>}
          {producto.descripcion === null ? null : <p className="pasarela-descripcion">{producto.descripcion}</p>}
          <p className="pasarela-precio">
            <span className="pasarela-presentacion">{presentacion.etiqueta}</span>
            <Precio precio={presentacion.precio} textos={ajustes.textosDePrecios} />
          </p>
          {conFotoDelCms && hayLeyendaIlustrativa(producto, ajustes.textosDeFotos) ? <LeyendaIlustrativa textos={ajustes.textosDeFotos} /> : null}
        </motion.div>
      </div>
      <div className="pasarela-acciones">
        <BotonDeAccion
          boton={{ texto: seccion.textos.consultar, accion: accionDeConsulta(seccion.accion, seccion.mensajeDeConsulta, { producto: producto.nombre, casa: producto.casa, presentacion: presentacion.etiqueta }) }}
          ajustes={ajustes}
          variante="principal"
        />
        <div className="pasarela-controles">
          <ol className="pasarela-progreso" aria-hidden="true">
            {seccion.diapositivas.map((diapositiva, posicion) => (
              <li key={posicion} {...(posicion === indice ? { "data-activa": "" } : {})} data-producto={diapositiva.producto.id} />
            ))}
          </ol>
          <Control cual="anterior" texto={seccion.textos.anterior} ocupado={ocupado} alTocar={tramos.anterior} />
          <Control cual="siguiente" texto={seccion.textos.siguiente} ocupado={ocupado} alTocar={tramos.siguiente} />
        </div>
      </div>
    </div>
  );
}

/**
 * Un control: solo el ícono, con el `aria-label` de la sección. Mientras corre una transición queda `aria-disabled` (no `disabled`:
 * un botón deshabilitado pierde el foco y el teclado se queda sin lugar).
 */
function Control({ cual, texto, ocupado, alTocar }: { cual: "anterior" | "siguiente"; texto: string; ocupado: boolean; alTocar: () => void }): ReactNode {
  return (
    <button type="button" className="pasarela-control" data-control={cual} aria-label={texto} aria-disabled={ocupado ? true : undefined} onClick={alTocar}>
      <Icono nombre={cual === "anterior" ? "arrow-left" : "arrow-right"} peso="light" size={22} color="currentColor" />
    </button>
  );
}

/** Qué archivo del material corre en cada tramo. */
const ARCHIVO_DEL_TRAMO: Record<Tramo, "entrada" | "giro" | "salida"> = { entrando: "entrada", girando: "giro", saliendo: "salida" };

interface VideoAMontar {
  clave: string;
  diapositiva: number;
  tramo: "entrada" | "giro" | "salida";
  video: VideoDeLujo;
  /** `auto` para lo que corre ahora o enseguida; `metadata` para el resto (diseño, sección 8.1, punto 4). */
  precarga: "auto" | "metadata";
}

/**
 * El escenario con video. Monta los tres tramos de la diapositiva que se ve y la entrada de la que viene (la siguiente mientras
 * gira, o la de destino mientras sale): así nunca baja más de dos productos antes de que la persona toque un control (sección
 * 12). Cada video es una capa; se ve solo la del tramo activo, sin fundido, porque los tramos empalman cuadro a cuadro. Debajo,
 * el póster del producto: es lo que se ve mientras el video todavía no llegó y cuando la pasarela queda quieta.
 *
 * Quieta (D64): el giro no va en bucle. Corre una vez y, al terminar, se ve el póster, que es su primer cuadro y por eso también el
 * último. Lo que arrancó solo, además, se detiene cuando lleva `LIMITE_DEL_MOVIMIENTO_SOLO` en pantalla desde que el primer video
 * pudo correr (el tiempo fuera de pantalla no cuenta: ahí los videos están pausados y nadie los ve): los videos se pausan y se
 * funden al póster, y el fundido termina justo en el límite. Si el corte cae en plena entrada, el tramo pasa a `girando` (`reposar`):
 * sin eso los controles, que solo andan en un giro, quedaban bloqueados para siempre. Se detiene en el póster y no en el cuadro
 * donde cae el corte: el póster es el frasco de frente con la etiqueta derecha, y un cuadro a mitad del giro puede ser el dorso o la
 * etiqueta torcida. Un «anterior» o «siguiente» saca a la pasarela de su quietud y lo que pidió corre entero, sin límite.
 */
function VideoDelEscenario({
  diapositivas,
  materiales,
  tramos,
  enPantalla,
  medida,
  alFallar,
}: {
  diapositivas: readonly Diapositiva[];
  materiales: readonly MaterialDePasarela[];
  tramos: TramosDeLaPasarela;
  enPantalla: boolean;
  medida: keyof VideoDeLujo;
  alFallar: () => void;
}): ReactNode {
  const { indice, tramo, precargar, destino, terminoElTramo, reposar } = tramos;
  const elementos = useRef(new Map<string, HTMLVideoElement>());
  const listo = useRef(false);
  const enPantallaAhora = useRef(enPantalla);
  enPantallaAhora.current = enPantalla;
  const [quieta, setQuieta] = useState(false);
  /** Si el primer video ya pudo correr: desde ahí cuenta el límite de lo que se mueve solo. */
  const [empezo, setEmpezo] = useState(false);
  /** Si la persona ya tocó un control: desde ahí no hay límite. */
  const [pidio, setPidio] = useState(false);
  /** Lo que le queda de pantalla a lo que se mueve solo antes de empezar el fundido. */
  const restante = useRef(LIMITE_DEL_MOVIMIENTO_SOLO - FUNDIDO_AL_DETENERSE);
  // Solo un control lleva a una salida: lo que viene lo pidió la persona y corre entero. Se corrige en el mismo render, así los
  // efectos de abajo ya ven la pasarela en movimiento.
  if (tramo === "saliendo" && (quieta || !pidio)) {
    if (!pidio) setPidio(true);
    if (quieta) setQuieta(false);
  }
  const quietaAhora = useRef(quieta);
  quietaAhora.current = quieta && tramo !== "saliendo";
  const activa = `${indice}-${ARCHIVO_DEL_TRAMO[tramo]}`;
  const material = materiales[indice]!;
  // Entre que la pasarela pasa al video y que termina la entrada se ve el cuadro de inicio, si el material lo trae, encima del póster;
  // el resto del tiempo, el póster (lo que queda debajo del giro y de la salida, y lo único que queda al quedar quieta). El póster
  // sigue debajo mientras el cuadro de inicio llega: en una conexión lenta se ve el que ya estaba en pantalla, no un hueco.
  const inicio = tramo === "entrando" ? material.inicio : undefined;

  const reproducir = useCallback(
    (elemento: HTMLVideoElement) => {
      // Un `play()` que el navegador no deja (iPhone con ahorro de energía) es como un video que no llega: queda la estática.
      // Uno cortado por un `pause()` no es un error.
      elemento.play()?.catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "NotAllowedError") alFallar();
      });
    },
    [alFallar],
  );

  // Si el primer video no puede reproducirse en 4 segundos, la versión estática (DP6).
  useEffect(() => {
    const espera = setTimeout(() => {
      if (!listo.current) alFallar();
    }, ESPERA_DEL_PRIMER_VIDEO);
    return () => clearTimeout(espera);
  }, [alFallar]);

  // El límite de lo que se mueve solo cuenta solo con la sección en pantalla. Al llegar, todo se pausa, el tramo queda en un giro
  // (si el corte cayó en la entrada) y se funde al póster.
  useEffect(() => {
    if (!empezo || pidio || quieta || !enPantalla) return;
    const desde = Date.now();
    const parada = setTimeout(() => {
      for (const elemento of elementos.current.values()) elemento.pause();
      reposar();
      setQuieta(true);
    }, restante.current);
    return () => {
      clearTimeout(parada);
      restante.current = Math.max(0, restante.current - (Date.now() - desde));
    };
  }, [empezo, pidio, quieta, enPantalla, reposar]);

  // Cambia el tramo: el nuevo arranca de su primer cuadro y los demás se detienen.
  useEffect(() => {
    for (const [clave, elemento] of elementos.current) {
      if (clave === activa) {
        elemento.currentTime = 0;
        if (enPantallaAhora.current && !quietaAhora.current) reproducir(elemento);
      } else if (!elemento.paused) {
        elemento.pause();
      }
    }
  }, [activa, reproducir]);

  // Fuera de pantalla se pausa; al volver, sigue desde donde estaba.
  useEffect(() => {
    const elemento = elementos.current.get(activa);
    if (elemento === undefined || quietaAhora.current) return;
    if (enPantalla) reproducir(elemento);
    else elemento.pause();
    // Solo cuando entra o sale de pantalla: el cambio de tramo lo atiende el efecto de arriba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enPantalla]);

  // Mientras gira, el cuadro de inicio y el póster del que viene (la entrada se monta abajo, con `preload="auto"`).
  useEffect(() => {
    if (precargar === null) return;
    // El cuadro de inicio es lo primero que se ve de la que viene; el póster, lo último (y lo que queda quieto).
    for (const imagen of [precargar.material.inicio, precargar.material.poster]) {
      if (imagen !== undefined) preload(rutaDelMaterial(imagen.chico), { as: "image", imageSrcSet: srcSetDelPoster(imagen), imageSizes: TAMANOS_DEL_POSTER });
    }
  }, [precargar]);

  const aMontar: VideoAMontar[] = [
    { clave: `${indice}-entrada`, diapositiva: indice, tramo: "entrada", video: material.entrada, precarga: "auto" },
    { clave: `${indice}-giro`, diapositiva: indice, tramo: "giro", video: material.giro, precarga: "auto" },
    { clave: `${indice}-salida`, diapositiva: indice, tramo: "salida", video: material.salida, precarga: tramo === "entrando" ? "metadata" : "auto" },
  ];
  for (const proximo of [precargar?.indice ?? null, destino]) {
    if (proximo === null || proximo === indice || aMontar.some(({ clave }) => clave === `${proximo}-entrada`)) continue;
    aMontar.push({ clave: `${proximo}-entrada`, diapositiva: proximo, tramo: "entrada", video: materiales[proximo]!.entrada, precarga: "auto" });
  }

  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={rutaDelMaterial(material.poster.chico)}
        srcSet={srcSetDelPoster(material.poster)}
        sizes={TAMANOS_DEL_POSTER}
        alt={diapositivas[indice]!.producto.imagen?.textoAlternativo ?? ""}
        loading="lazy"
        style={{ ...CAPA, display: "block", width: "100%", height: "100%", objectFit: "cover" }}
      />
      {inicio === undefined ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={rutaDelMaterial(inicio.chico)}
          srcSet={srcSetDelPoster(inicio)}
          sizes={TAMANOS_DEL_POSTER}
          alt=""
          loading="eager"
          data-inicio=""
          style={{ ...CAPA, display: "block", width: "100%", height: "100%", objectFit: "cover" }}
        />
      )}
      {aMontar.map(({ clave, diapositiva, tramo: archivo, video, precarga }) => (
        <video
          key={clave}
          ref={(elemento) => {
            if (elemento === null) {
              elementos.current.delete(clave);
              return;
            }
            elementos.current.set(clave, elemento);
            // El primer cuadro con el tramo activo ya montado arranca acá: el efecto de cambio de tramo corrió antes de que existiera.
            if (clave === activa && elemento.paused && enPantallaAhora.current && !quietaAhora.current) reproducir(elemento);
          }}
          data-diapositiva={diapositiva}
          data-tramo={archivo}
          src={rutaDelMaterial(video[medida])}
          muted
          playsInline
          preload={precarga}
          disablePictureInPicture
          aria-hidden="true"
          tabIndex={-1}
          style={{
            ...CAPA,
            width: "100%",
            height: "100%",
            objectFit: "cover",
            opacity: clave === activa && !quieta ? 1 : 0,
            // Solo el paso a la quietud se funde; entre tramos el cambio es seco, porque empalman.
            transition: quieta ? `opacity ${FUNDIDO_AL_DETENERSE}ms cubic-bezier(${EASE_DE_LA_PASARELA.join(", ")})` : undefined,
          }}
          onCanPlay={() => {
            if (clave !== activa || listo.current) return;
            listo.current = true;
            // Desde que el primer video puede correr, lo que se mueve solo tiene su límite; el fundido termina justo ahí.
            setEmpezo(true);
          }}
          onEnded={() => {
            if (clave !== activa) return;
            // El giro corre una vez y la pasarela queda quieta en el póster; los otros tramos llevan al siguiente.
            if (archivo === "giro") setQuieta(true);
            else terminoElTramo();
          }}
          onError={alFallar}
        />
      ))}
    </>
  );
}

/*
 * La pasarela en dos columnas que llenan la pantalla: el escenario, de borde a borde y sin radio (es una imagen grande), y la
 * información con su aire, el título arriba, el producto al medio y la consulta con los controles abajo, sobre un filete fino. En
 * el celular, el escenario arriba con el 70 % del alto y la información debajo. Los controles cambian de fondo al pasar el
 * mouse sin transición (solo `transform` y `opacity` se animan); bloqueados, bajan su opacidad.
 */
const ESTILO_DE_LA_PASARELA = `.pasarela {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  min-height: 100svh;
  font-family: var(--fuente-texto);
  background: var(--fondo);
  color: var(--texto);
}
.pasarela-escenario {
  position: relative;
  overflow: hidden;
  min-height: 100svh;
  background: var(--superficie);
}
.pasarela-informacion {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 48px;
  padding: clamp(40px, 5.6vw, 96px) clamp(28px, 4.4vw, 80px) clamp(36px, 4.4vw, 64px);
}
.pasarela-titulo {
  margin: 0;
  max-width: 24ch;
  font-family: var(--fuente-titulos);
  font-weight: 400;
  font-size: clamp(20px, 1.7vw, 25px);
  line-height: 1.25;
  color: var(--texto-secundario);
  text-wrap: balance;
}
.pasarela-producto {
  max-width: 520px;
}
.pasarela-casa {
  margin: 0;
  font-size: 15px;
  line-height: 1.4;
  color: var(--texto-secundario);
}
.pasarela-nombre {
  margin: 12px 0 0;
  font-family: var(--fuente-titulos);
  font-weight: 400;
  font-size: clamp(42px, 4.6vw, 72px);
  line-height: 1.02;
  letter-spacing: -0.01em;
  color: var(--texto);
  text-wrap: balance;
}
.pasarela-familia {
  margin: 16px 0 0;
  font-size: 14px;
  color: var(--texto-tenue);
}
.pasarela-descripcion {
  margin: 24px 0 0;
  max-width: 42ch;
  font-size: 16px;
  line-height: 1.6;
  color: var(--texto-secundario);
  text-wrap: pretty;
}
.pasarela-precio {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 14px;
  margin: 28px 0 0;
  font-size: 20px;
  font-variant-numeric: tabular-nums;
}
.pasarela-presentacion {
  font-size: 14px;
  color: var(--texto-tenue);
}
.pasarela-acciones {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding-top: 28px;
  border-top: 1px solid var(--borde-tenue);
}
.pasarela-controles {
  display: flex;
  align-items: center;
  gap: 10px;
}
.pasarela-progreso {
  display: flex;
  gap: 6px;
  margin: 0 14px 0 0;
  padding: 0;
  list-style: none;
}
.pasarela-progreso > li {
  width: 22px;
  height: 2px;
  background: var(--borde);
}
.pasarela-progreso > li[data-activa] {
  background: var(--acento-texto);
}
.pasarela-control {
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  padding: 0;
  border: 1px solid var(--borde);
  border-radius: var(--radio-pill, 999px);
  background: none;
  color: var(--texto);
  cursor: pointer;
}
.pasarela-control:hover {
  background: var(--acento-suave);
}
.pasarela-control:focus-visible {
  outline: 2px solid var(--acento-texto);
  outline-offset: 3px;
}
.pasarela-control[aria-disabled="true"] {
  opacity: 0.45;
  cursor: default;
}
.pasarela-control[aria-disabled="true"]:hover {
  background: none;
}
.pasarela[data-con-nota] {
  grid-template-rows: minmax(0, 1fr) auto;
}
.pasarela[data-con-nota] .pasarela-escenario {
  grid-column: 1;
  grid-row: 1;
  min-height: 0;
}
.pasarela[data-con-nota] .pasarela-informacion {
  grid-column: 2;
  grid-row: 1 / span 2;
}
.pasarela-nota {
  grid-column: 1;
  grid-row: 2;
  margin: 0;
  padding: 14px clamp(28px, 4.4vw, 80px) 18px;
  font-size: 14px;
  line-height: 1.5;
  color: var(--texto-tenue);
  text-wrap: pretty;
}
@media (max-width: 767px) {
  .pasarela {
    grid-template-columns: minmax(0, 1fr);
  }
  .pasarela[data-con-nota] {
    grid-template-rows: none;
  }
  .pasarela[data-con-nota] .pasarela-escenario,
  .pasarela[data-con-nota] .pasarela-informacion,
  .pasarela-nota {
    grid-column: auto;
    grid-row: auto;
  }
  .pasarela-nota {
    padding: 12px 20px 0;
  }
  .pasarela-escenario {
    min-height: 0;
    height: 70svh;
  }
  .pasarela-informacion {
    justify-content: flex-start;
    gap: 32px;
    padding: 28px 20px 44px;
  }
  .pasarela-nombre {
    font-size: clamp(36px, 10vw, 44px);
  }
  .pasarela-progreso {
    display: none;
  }
}`;
