"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useAnimate } from "framer-motion";
import { hayArchivo } from "@axs/secciones/acciones";
import { esEnlaceSeguro, indiceCircular, type ReelParaLaPasarela } from "@/lib/reels";
import { Icono } from "@axs/secciones/basicos";

/** Copia de --ease-suave (app/globals.css) para las animaciones que corren en JS. */
const EASE_SUAVE = [0.22, 0.61, 0.36, 1] as const;
const CONSULTA_MENOS_MOVIMIENTO = "(prefers-reduced-motion: reduce)";
/** Distancia mínima, en px, para que un deslizamiento horizontal cambie de reel. */
const DESLIZAMIENTO_MINIMO = 48;
/** Un gesto corto pero rápido (px por ms) también cuenta. */
const VELOCIDAD_MINIMA = 0.3;

type Paso = 1 | -1;

const SOLO_LECTORES: CSSProperties = {
  position: "absolute",
  width: 1,
  height: 1,
  padding: 0,
  margin: -1,
  overflow: "hidden",
  clip: "rect(0 0 0 0)",
  whiteSpace: "nowrap",
  border: 0,
};

function suscribirMenosMovimiento(aviso: () => void) {
  const consulta = window.matchMedia(CONSULTA_MENOS_MOVIMIENTO);
  consulta.addEventListener("change", aviso);
  return () => consulta.removeEventListener("change", aviso);
}

/** Igual en servidor y en la primera pasada del cliente, así la hidratación no choca. */
function usePrefiereMenosMovimiento() {
  return useSyncExternalStore(
    suscribirMenosMovimiento,
    () => window.matchMedia(CONSULTA_MENOS_MOVIMIENTO).matches,
    () => false,
  );
}

/**
 * Pasarela de reels: un reel por vez, en grande. El marco del video queda quieto y los
 * clips pasan por adentro; el texto de cada reel va fuera del video.
 *
 * Reproducción: solo el clip activo, solo mientras el marco está en pantalla
 * (IntersectionObserver). Sin reproducción automática si la persona pidió menos
 * movimiento, si el navegador rechazó play() o si la persona la pausó: en ese caso se ve
 * la portada (o el cuadro donde se pausó) con un botón para reproducir. El botón de pausa
 * existe porque un video en bucle que arranca solo tiene que poder detenerse (WCAG 2.2.2).
 */
export function PasarelaReels({ reels, textoDelEnlace, encabezado }: { reels: ReelParaLaPasarela[]; textoDelEnlace: string; encabezado?: ReactNode }) {
  const total = reels.length;
  const reducido = usePrefiereMenosMovimiento();

  const [activo, setActivo] = useState(0);
  const [direccion, setDireccion] = useState<Paso>(1);
  const [enPantalla, setEnPantalla] = useState(false);
  const [silenciado, setSilenciado] = useState(true);
  const [bloqueado, setBloqueado] = useState(false);
  const [pausadoPorPersona, setPausadoPorPersona] = useState(false);
  // Reel que la persona pidió reproducir a mano cuando no hay reproducción automática.
  const [reproduccionPedida, setReproduccionPedida] = useState<number | null>(null);
  const [reproduciendo, setReproduciendo] = useState(false);

  const [marco, animar] = useAnimate<HTMLDivElement>();
  const capas = useRef<(HTMLDivElement | null)[]>([]);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  const gesto = useRef<{ x: number; y: number; t: number; id: number } | null>(null);
  // El activo según los manejadores de eventos del video, que corren fuera del render.
  const activoActual = useRef(0);

  const automatica = !reducido && !bloqueado && !pausadoPorPersona;
  // Versión estática (menos movimiento, o el navegador no deja reproducir): sin
  // reproducción automática y con cambio de reel instantáneo.
  const instantaneo = reducido || bloqueado;
  const debeReproducir = enPantalla && (automatica || reproduccionPedida === activo);
  const mostrarReproducir = !automatica && !reproduciendo;
  const reel = reels[activo]!;

  const reproducir = useCallback((video: HTMLVideoElement) => {
    // Un pause() que interrumpe a play() no es un rechazo del navegador.
    const esInterrupcion = (error: unknown) => error instanceof DOMException && error.name === "AbortError";
    const quedarEstatica = (error: unknown) => {
      if (esInterrupcion(error)) return;
      setBloqueado(true);
      setReproduccionPedida(null);
    };
    video.play().catch((error: unknown) => {
      if (esInterrupcion(error)) return;
      if (video.muted) return quedarEstatica(error);
      // El navegador acepta el video pero no el sonido: sigue sin sonido, si todavía es
      // el reel activo (la persona pudo haber pasado a otro mientras tanto).
      if (videos.current[activoActual.current] !== video) return;
      video.muted = true;
      setSilenciado(true);
      video.play().catch(quedarEstatica);
    });
  }, []);

  // El marco en pantalla habilita la reproducción; al salir se pausa y se olvida el
  // pedido manual, para no volver a arrancar sola cuando se pidió menos movimiento.
  useEffect(() => {
    const elemento = marco.current;
    if (!elemento) return;
    const observador = new IntersectionObserver(
      ([entrada]) => {
        const visible = entrada?.isIntersecting ?? false;
        setEnPantalla(visible);
        if (!visible) setReproduccionPedida(null);
      },
      { threshold: 0.35 },
    );
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [marco]);

  // Sincroniza los <video> con el estado: nunca hay dos clips sonando.
  useEffect(() => {
    videos.current.forEach((video, i) => {
      if (!video) return;
      video.muted = silenciado;
      if (i !== activo) {
        if (!video.paused) video.pause();
        return;
      }
      if (debeReproducir) reproducir(video);
      else if (!video.paused) video.pause();
    });
  }, [activo, debeReproducir, silenciado, reproducir]);

  function pasarA(nuevo: number, paso: Paso) {
    if (nuevo === activo) return;
    const saliente = capas.current[activo];
    const entrante = capas.current[nuevo];
    const videoSaliente = videos.current[activo];
    videoSaliente?.pause();

    capas.current.forEach((capa, i) => {
      if (capa) capa.style.zIndex = i === nuevo ? "2" : i === activo ? "1" : "0";
    });

    if (instantaneo) {
      if (saliente) Object.assign(saliente.style, { opacity: "0", transform: "none" });
      if (entrante) Object.assign(entrante.style, { opacity: "1", transform: "none" });
      if (videoSaliente) volverAlInicio(videoSaliente);
    } else {
      // El que llega entra desde el lado hacia el que se avanza y se asienta; el que se
      // va se corre apenas al lado contrario mientras se desvanece. Cada desplazamiento
      // va con la escala justa para que la capa siempre cubra el marco: con un
      // corrimiento de d% hace falta escala 1 + 2d%, así nunca asoma el borde.
      if (entrante) {
        const estaOculto = Number(getComputedStyle(entrante).opacity) < 0.05;
        const reposo = "translateX(0%) scale(1)";
        animar(
          entrante,
          {
            opacity: 1,
            transform: estaOculto ? [`translateX(${paso * 4}%) scale(1.08)`, reposo] : reposo,
          },
          { duration: 0.5, ease: EASE_SUAVE },
        );
      }
      if (saliente) {
        animar(
          saliente,
          { opacity: 0, transform: `translateX(${paso * -2}%) scale(1.04)` },
          { duration: 0.42, ease: EASE_SUAVE },
        ).then(() => {
          if (videoSaliente && videos.current[activoActual.current] !== videoSaliente) {
            volverAlInicio(videoSaliente);
          }
        });
      }
    }

    activoActual.current = nuevo;
    setDireccion(paso);
    setActivo(nuevo);
    setReproduciendo(false);
    // Un pedido de reproducción vale para el reel en que se hizo: al volver no arranca solo.
    setReproduccionPedida(null);

    // Arranca dentro del gesto de la persona: así el navegador también deja el sonido.
    const videoEntrante = videos.current[nuevo];
    if (videoEntrante && enPantalla && automatica) {
      videoEntrante.muted = silenciado;
      reproducir(videoEntrante);
    }
  }

  function avanzar(paso: Paso) {
    if (total < 2) return;
    pasarA(indiceCircular(activo, paso, total), paso);
  }

  function alTeclear(evento: KeyboardEvent<HTMLDivElement>) {
    // Una flecha mantenida apretada no recorre los reels en ráfaga.
    if (evento.repeat || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey) return;
    if (evento.key === "ArrowLeft") {
      evento.preventDefault();
      avanzar(-1);
    } else if (evento.key === "ArrowRight") {
      evento.preventDefault();
      avanzar(1);
    }
  }

  // Deslizar con el dedo. touch-action: pan-y pinch-zoom deja el scroll vertical al navegador; si el
  // gesto resulta vertical, el navegador lo cancela y no se cambia de reel.
  function alApoyar(evento: PointerEvent<HTMLDivElement>) {
    if (evento.pointerType === "mouse" || gesto.current) return;
    gesto.current = { x: evento.clientX, y: evento.clientY, t: evento.timeStamp, id: evento.pointerId };
  }

  function alSoltar(evento: PointerEvent<HTMLDivElement>) {
    const inicio = gesto.current;
    if (!inicio || inicio.id !== evento.pointerId) return;
    gesto.current = null;
    const dx = evento.clientX - inicio.x;
    const dy = evento.clientY - inicio.y;
    if (Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const velocidad = Math.abs(dx) / Math.max(1, evento.timeStamp - inicio.t);
    if (Math.abs(dx) >= DESLIZAMIENTO_MINIMO || (Math.abs(dx) >= 16 && velocidad >= VELOCIDAD_MINIMA)) {
      avanzar(dx < 0 ? 1 : -1);
    }
  }

  function alCancelar(evento: PointerEvent<HTMLDivElement>) {
    if (gesto.current?.id === evento.pointerId) gesto.current = null;
  }

  function pedirReproduccion() {
    setPausadoPorPersona(false);
    setReproduccionPedida(activo);
    const video = videos.current[activo];
    if (video) {
      video.muted = silenciado;
      reproducir(video);
    }
  }

  function alternarPausa() {
    if (reproduciendo) {
      setPausadoPorPersona(true);
      setReproduccionPedida(null);
      videos.current[activo]?.pause();
    } else {
      pedirReproduccion();
    }
  }

  function alternarSonido() {
    const nuevo = !silenciado;
    // Dentro del clic: Safari solo deja activar el sonido en respuesta a un gesto.
    videos.current.forEach((video) => {
      if (video) video.muted = nuevo;
    });
    setSilenciado(nuevo);
  }

  const transicionTexto = instantaneo
    ? { duration: 0 }
    : { duration: 0.42, ease: EASE_SUAVE, delay: 0.06 };

  return (
    <div className="reels-escenario" onKeyDown={alTeclear}>
      <MarcoConEntrada reducido={reducido}>
        {/* Forma suave detrás del marco: el mismo gesto que las formas del hero. */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: "-9%",
            left: "-22%",
            width: "112%",
            aspectRatio: "1",
            borderRadius: "47% 53% 44% 56% / 52% 45% 55% 48%",
            background: "radial-gradient(circle at 50% 46%, var(--halo-centro) 0%, var(--halo-medio) 46%, var(--halo-orilla) 70%)",
            pointerEvents: "none",
          }}
        />
        <div
          ref={marco}
          onPointerDown={alApoyar}
          onPointerUp={alSoltar}
          onPointerCancel={alCancelar}
          style={{
            position: "relative",
            aspectRatio: "9 / 16",
            width: "100%",
            borderRadius: "var(--radio-lg)",
            overflow: "hidden",
            background: "var(--acento-suave)",
            boxShadow: "var(--sombra-figura)",
            // El navegador conserva el scroll vertical y el zoom con dos dedos.
            touchAction: "pan-y pinch-zoom",
            // Recorta el contenido animado también en Safari.
            isolation: "isolate",
          }}
        >
          {reels.map((r, i) => (
            <div
              key={i}
              ref={(capa) => {
                capas.current[i] = capa;
              }}
              aria-hidden={i === activo ? undefined : true}
              style={{
                position: "absolute",
                inset: 0,
                opacity: i === 0 ? 1 : 0,
                zIndex: i === 0 ? 1 : 0,
              }}
            >
              <video
                ref={(video) => {
                  videos.current[i] = video;
                }}
                // Sin portada, el fragmento `#t=0.001` hace que el navegador pinte el primer cuadro en lugar de una caja negra.
                src={hayArchivo(r.imagen) ? r.video.url : `${r.video.url}#t=0.001`}
                poster={hayArchivo(r.imagen) ? r.imagen.url : undefined}
                aria-label={r.imagen.textoAlternativo || r.titulo}
                muted
                playsInline
                loop
                preload={i === activo ? "metadata" : "none"}
                onPlaying={() => {
                  if (i === activoActual.current) setReproduciendo(true);
                }}
                onPause={() => {
                  if (i === activoActual.current) setReproduciendo(false);
                }}
                style={{ display: "block", width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          ))}

          {mostrarReproducir && (
            <button
              type="button"
              className="reels-control"
              onClick={pedirReproduccion}
              aria-label="Reproducir"
              style={{
                position: "absolute",
                top: "50%",
                left: "50%",
                transform: "translate(-50%,-50%)",
                zIndex: 3,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 72,
                height: 72,
                padding: 0,
                border: "none",
                borderRadius: "var(--radio-pill)",
                background: "var(--boton-reproducir-fondo)",
                boxShadow: "var(--sombra-boton-reproducir)",
                cursor: "pointer",
              }}
            >
              <Icono nombre="play" peso="fill" size={26} color="var(--acento-texto)" style={{ marginLeft: 3 }} />
            </button>
          )}
        </div>
      </MarcoConEntrada>

      {encabezado && <div className="reels-encabezado">{encabezado}</div>}

      <div className="reels-texto">
        <div style={{ position: "relative" }}>
          <AnimatePresence mode="popLayout" initial={false} custom={direccion}>
            <motion.div
              key={activo}
              custom={direccion}
              initial="entra"
              animate="quieto"
              exit="sale"
              transition={transicionTexto}
              variants={{
                entra: (paso: Paso) => ({ opacity: 0, transform: `translateX(${paso * 18}px)` }),
                quieto: { opacity: 1, transform: "translateX(0px)" },
                sale: (paso: Paso) => ({
                  opacity: 0,
                  transform: `translateX(${paso * -12}px)`,
                  transition: instantaneo ? { duration: 0 } : { duration: 0.2, ease: EASE_SUAVE },
                }),
              }}
            >
              <h3
                className="serif"
                style={{
                  fontWeight: 500,
                  fontSize: "clamp(28px,2.9vw,42px)",
                  lineHeight: 1.06,
                  letterSpacing: "-.005em",
                  margin: 0,
                  color: "var(--texto)",
                  textWrap: "balance",
                }}
              >
                {reel.titulo}
              </h3>
              {reel.descripcion && (
                <p
                  style={{
                    margin: "16px 0 0",
                    fontSize: "clamp(16px,1.4vw,17px)",
                    lineHeight: 1.7,
                    color: "var(--texto-secundario)",
                    maxWidth: "38ch",
                    textWrap: "pretty",
                  }}
                >
                  {reel.descripcion}
                </p>
              )}
              {esEnlaceSeguro(reel.enlace) && textoDelEnlace !== "" && (
                <a
                  href={reel.enlace}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="reels-control"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 9,
                    minHeight: 44,
                    marginTop: 14,
                    fontWeight: 600,
                    fontSize: 15,
                    color: "var(--acento-texto)",
                    textDecoration: "none",
                  }}
                >
                  <Icono nombre="instagram-logo" size={19} color="var(--acento-texto)" />
                  <span
                    style={{
                      textDecoration: "underline",
                      textDecorationThickness: 1,
                      textUnderlineOffset: 6,
                      textDecorationColor: "var(--subrayado-de-enlace)",
                    }}
                  >
                    {textoDelEnlace}
                  </span>
                  <Icono nombre="arrow-up-right" size={14} color="var(--acento-texto)" />
                </a>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="reels-controles">
          {total > 1 && (
            <div style={{ display: "flex", gap: 6 }}>
              {reels.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  className="reels-control"
                  onClick={() => pasarA(i, i > activo ? 1 : -1)}
                  aria-label={`Ver reel ${i + 1} de ${total}`}
                  aria-current={i === activo}
                  style={{
                    flex: "1 1 0",
                    minWidth: 24,
                    height: 44,
                    padding: 0,
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      position: "relative",
                      display: "block",
                      width: "100%",
                      height: 2,
                      borderRadius: "var(--radio-pill)",
                      background: "var(--pista-de-progreso)",
                      overflow: "hidden",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        inset: 0,
                        background: "var(--acento)",
                        transform: i === activo ? "scaleX(1)" : "scaleX(0)",
                        // La marca entra por el lado desde donde se llega y sale por el otro.
                        transformOrigin: (i === activo) === (direccion === 1) ? "left" : "right",
                        transition: instantaneo ? "none" : "transform .45s var(--ease-suave)",
                      }}
                    />
                  </span>
                </button>
              ))}
            </div>
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: total > 1 ? "space-between" : "flex-end",
              gap: 12,
              marginTop: 6,
            }}
          >
            {total > 1 && (
              <div style={{ display: "flex", gap: 10 }}>
                <BotonRedondo etiqueta="Reel anterior" icono="arrow-left" onClick={() => avanzar(-1)} conBorde />
                <BotonRedondo etiqueta="Reel siguiente" icono="arrow-right" onClick={() => avanzar(1)} conBorde />
              </div>
            )}
            <div style={{ display: "flex", gap: 2 }}>
              <BotonRedondo
                etiqueta="Pausar"
                icono={reproduciendo ? "pause" : "play"}
                onClick={alternarPausa}
                presionado={!reproduciendo}
              />
              <BotonRedondo
                etiqueta="Sonido"
                icono={silenciado ? "speaker-slash" : "speaker-high"}
                onClick={alternarSonido}
                presionado={!silenciado}
              />
            </div>
          </div>
        </div>

        <p aria-live="polite" style={SOLO_LECTORES}>
          {`Reel ${activo + 1} de ${total}: ${reel.titulo}`}
        </p>
      </div>
    </div>
  );
}

/** Lleva un clip que dejó de estar activo a su primer cuadro, para que vuelva a empezar. */
function volverAlInicio(video: HTMLVideoElement) {
  if (video.currentTime > 0) video.currentTime = 0;
}

/**
 * Entrada única del marco al aparecer en pantalla: se asienta, sin subir. Con menos
 * movimiento aparece de golpe. El elemento es siempre el mismo: si cambiara de tipo al
 * hidratar (la preferencia vale false en el servidor), React volvería a montar el marco y
 * los videos, y el IntersectionObserver quedaría mirando el nodo viejo.
 */
function MarcoConEntrada({ reducido, children }: { reducido: boolean; children: ReactNode }) {
  return (
    <motion.div
      className="reels-marco"
      style={{ position: "relative", flex: "0 0 auto" }}
      initial={{ opacity: 0, transform: "scale(0.965)" }}
      whileInView={{ opacity: 1, transform: "scale(1)" }}
      viewport={{ once: true, amount: 0.2 }}
      transition={reducido ? { duration: 0 } : { duration: 0.9, ease: EASE_SUAVE }}
    >
      {children}
    </motion.div>
  );
}

function BotonRedondo({
  etiqueta,
  icono,
  onClick,
  presionado,
  conBorde = false,
}: {
  etiqueta: string;
  icono: string;
  onClick: () => void;
  presionado?: boolean;
  conBorde?: boolean;
}) {
  return (
    <motion.button
      type="button"
      className="reels-control"
      onClick={onClick}
      aria-label={etiqueta}
      aria-pressed={presionado}
      whileTap={{ transform: "scale(0.95)" }}
      transition={{ duration: 0.16, ease: EASE_SUAVE }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: conBorde ? 48 : 44,
        height: conBorde ? 48 : 44,
        padding: 0,
        border: conBorde ? "1px solid var(--boton-secundario-borde)" : "none",
        borderRadius: "var(--radio-pill)",
        background: conBorde ? "var(--boton-secundario-fondo)" : "transparent",
        cursor: "pointer",
      }}
    >
      <Icono nombre={icono} size={conBorde ? 20 : 22} color="var(--texto-secundario)" />
    </motion.button>
  );
}
