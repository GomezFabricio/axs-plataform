"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { PreciosPublicos, ResumenDelAlta } from "@axs/cms-client";
import type { PaletaDelAlta, Periodicidad } from "@axs/cms-client/claves";
import { ETIQUETAS_DE_PALETA } from "@axs/cms-client/claves";
import { EnlaceVencido } from "@/components/alta/EnlaceVencido";
import { MarcoDeLaVista } from "@/components/alta/MarcoDeLaVista";
import { Pago, type EstadoDelPagoQueYaEmpezo } from "@/components/alta/Pago";
import { Paletas } from "@/components/alta/Paletas";
import { CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { dependenciasDelPagoReales, type DependenciasDelPago } from "@/lib/alta/dependencias";
import { interpretarFallo } from "@/lib/alta/fallos";
import { enPesos, fechaYHora } from "@/lib/alta/formato";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

export interface PropiedadesDeVistaYPago {
  clave: string;
  resumen: ResumenDelAlta;
  condiciones: { version: string };
  transferenciaDisponible: boolean;
  plan: PreciosPublicos["planes"][number];
  /** Lo que traía la dirección: la periodicidad y el cupón, ya validados. */
  inicial: { periodicidad: Periodicidad; codigoDeCupon: string };
  estadoDelPago: EstadoDelPagoQueYaEmpezo | null;
  /** Solo para los tests: la página es de servidor y no pasa funciones, y sin esto se usan las reales. */
  dependencias?: DependenciasDelPago;
}

const T = TEXTOS_DEL_SITIO.alta;

/** Desde acá la pantalla es de computadora: el pago va al costado, fijo. Es el `lg` de Tailwind (64rem). */
const CONSULTA_DE_COMPUTADORA = "(min-width: 64rem)";

/**
 * `/alta/<clave>` (diseño, secciones 8 y 9). En la computadora, la vista ocupa la mayor parte y el pago va al costado, fijo; en el
 * celular la vista ocupa la pantalla y abajo queda una franja con el total y «Pagar», que abre el pago encima como un diálogo modal.
 *
 * El pago es un solo `<dialog>`: en la computadora está abierto como panel (`show()`, sin bloquear la página) y en el celular se abre con
 * `showModal()`, que le da la capa de arriba, el foco contenido, `Esc` y el regreso del foco a la franja sin código nuestro. Cruzar el
 * ancho de pantalla con el pago abierto lo cierra y lo vuelve a abrir como corresponde. El total y «Pagar» van fijos al pie del diálogo
 * (`Pago`): `scroll-pb-64` deja desplazar lo que tiene el foco por encima de ese pie, que en el celular lo taparía.
 *
 * Cambiar de paleta pide un resumen nuevo (con su token de 30 minutos) y recarga el marco con él: una pantalla abierta más de media hora no
 * cae en «no disponible» (D59). Si el CMS contesta 404 en cualquier llamada, el enlace dejó de valer y la pantalla entera pasa a
 * «Este enlace venció o no existe.».
 */
export function VistaYPago({ clave, resumen, condiciones, transferenciaDisponible, plan, inicial, estadoDelPago, dependencias }: PropiedadesDeVistaYPago) {
  const deps = dependencias ?? dependenciasDelPagoReales();
  const idDelTitulo = useId();
  const [vencida, setVencida] = useState(false);
  const [paleta, setPaleta] = useState<PaletaDelAlta>(resumen.paleta);
  const [direccionDeLaVista, setDireccionDeLaVista] = useState(resumen.direccionDeLaVista);
  const [cambiandoLaPaleta, setCambiandoLaPaleta] = useState(false);
  const [anuncioDeLaPaleta, setAnuncioDeLaPaleta] = useState<string | null>(null);
  const [errorDeLaPaleta, setErrorDeLaPaleta] = useState<string | null>(null);
  const [total, setTotal] = useState<number | null>(null);
  const [venceEl, setVenceEl] = useState(resumen.venceEl);
  const reabriendo = useRef(false);
  const panel = useRef<HTMLDialogElement>(null);
  const comoModal = useRef(false);

  useEffect(() => {
    const dialogo = panel.current;
    if (dialogo === null || typeof window.matchMedia !== "function") return;
    const consulta = window.matchMedia(CONSULTA_DE_COMPUTADORA);
    const alCerrar = (): void => {
      comoModal.current = false;
    };
    const acomodar = (): void => {
      if (consulta.matches) {
        if (comoModal.current) dialogo.close();
        // Abierto como panel, sin `show()`: sus pasos de foco llevarían el foco a la primera paleta al cargar, y una flecha cambiaría el sitio.
        // Poner el atributo lo abre sin mover el foco de la página.
        if (!dialogo.open) dialogo.setAttribute("open", "");
      } else if (dialogo.open && !comoModal.current) {
        dialogo.close();
      }
    };
    dialogo.addEventListener("close", alCerrar);
    consulta.addEventListener("change", acomodar);
    acomodar();
    return () => {
      dialogo.removeEventListener("close", alCerrar);
      consulta.removeEventListener("change", acomodar);
    };
  }, [vencida]);

  // Volver a mirar la vista previa la reabre (D46, D60): si el CMS dice que se puede (pasaron 10 minutos desde que se creó y no se reabrió), se pide
  // un desafío, se resuelve en el worker, y el resumen se pide con esa prueba, todo en segundo plano. Un solo intento por carga: lo que falle
  // (el límite, la red, el worker) deja la pantalla como estaba y no avisa nada. El marco no se toca: su token sigue valiendo.
  useEffect(() => {
    if (!resumen.reabrible || reabriendo.current) return;
    reabriendo.current = true;
    void (async () => {
      try {
        const { desafio, dificultad } = await deps.pedirDesafio();
        // El CMS rechaza una solución que llegue antes de lo que pide: se cuenta desde que llegó el desafío.
        const espera = new Promise<void>((seguir) => setTimeout(seguir, deps.esperaMinimaMs));
        const [solucion] = await Promise.all([deps.resolver(desafio, dificultad, new AbortController().signal), espera]);
        const reabierta = await deps.obtenerResumen(clave, { prueba: { desafio, solucion } });
        setVenceEl(reabierta.venceEl);
      } catch {
        // Nada que decirle a quien solo estaba mirando.
      }
    })();
    // Una sola vez al montarse: lo que cambie después en el resumen no vuelve a pedir una prueba.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirElPago = useCallback((): void => {
    const dialogo = panel.current;
    if (dialogo === null || dialogo.open) return;
    comoModal.current = true;
    dialogo.showModal();
  }, []);

  async function elegirPaleta(nueva: PaletaDelAlta): Promise<void> {
    if (cambiandoLaPaleta || nueva === paleta) return;
    setCambiandoLaPaleta(true);
    setErrorDeLaPaleta(null);
    setAnuncioDeLaPaleta(null);
    try {
      await deps.cambiarPaleta(clave, nueva);
      // Un resumen nuevo trae un token nuevo: el marco se recarga con él y una pantalla abierta hace rato no cae en «no disponible».
      const nuevoResumen = await deps.obtenerResumen(clave);
      setPaleta(nuevoResumen.paleta);
      setVenceEl(nuevoResumen.venceEl);
      setDireccionDeLaVista(nuevoResumen.direccionDeLaVista);
      setAnuncioDeLaPaleta(T.vista.paletaCambiada.replace("{nombre}", ETIQUETAS_DE_PALETA[nuevoResumen.paleta]));
    } catch (fallo: unknown) {
      const que = interpretarFallo(fallo, T.vista.paletaNoSePudo);
      if (que.tipo === "vencida") setVencida(true);
      else setErrorDeLaPaleta(que.mensaje);
    } finally {
      setCambiandoLaPaleta(false);
    }
  }

  if (vencida) return <EnlaceVencido />;

  const sitio = resumen.direccionDelSitio === null ? null : resumen.direccionDelSitio.replace(/^https?:\/\//, "");

  return (
    <div className="mx-auto w-full max-w-[100rem] px-[clamp(12px,3vw,32px)] pb-28 lg:grid lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-start lg:gap-6 lg:pb-8">
      <h1 className="sr-only">{T.vista.titulo}</h1>
      <div className="h-[calc(100svh-11.5rem)] min-h-[26rem] overflow-hidden rounded-[var(--radio-lg)] border border-[var(--borde)] lg:sticky lg:top-4 lg:h-[calc(100svh-7rem)]">
        {direccionDeLaVista === null ? (
          <p className="m-0 grid h-full place-items-center p-8 text-center text-base text-[var(--texto-secundario)]">{T.vista.sinVista}</p>
        ) : (
          <MarcoDeLaVista key={direccionDeLaVista} direccion={direccionDeLaVista} />
        )}
      </div>

      <dialog
        ref={panel}
        data-panel-de-pago
        aria-labelledby={idDelTitulo}
        className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92svh] w-full max-w-none overflow-y-auto overscroll-contain scroll-pb-64 rounded-t-[var(--radio-lg)] border-0 border-t border-[var(--borde)] bg-[var(--superficie)] p-0 text-[var(--texto)] [--relleno-del-pago:clamp(20px,5vw,28px)] backdrop:overflow-hidden backdrop:bg-[var(--texto)]/40 backdrop:overscroll-contain lg:sticky lg:inset-x-auto lg:bottom-auto lg:top-4 lg:max-h-[calc(100svh-2rem)] lg:w-auto lg:rounded-[var(--radio-lg)] lg:border"
      >
        <div className="grid gap-5 p-[var(--relleno-del-pago)]">
          <div className="flex items-start justify-between gap-4">
            <h2 id={idDelTitulo} className="m-0 font-[family-name:var(--fuente-titulos)] text-2xl font-semibold tracking-tight text-[var(--texto)]">
              {T.pago.titulo}
            </h2>
            <button type="button" data-cerrar-el-pago className={`${CLASE_DEL_BOTON_SECUNDARIO} lg:hidden`} onClick={() => panel.current?.close()}>
              {T.pago.cerrar}
            </button>
          </div>
          <div className="grid gap-1 text-sm text-[var(--texto-secundario)]">
            {sitio === null ? null : <p className="m-0 break-words font-medium text-[var(--texto)]">{T.vista.direccion.replace("{direccion}", sitio)}</p>}
            <p className="m-0">{T.pasos.colores.fotosYLogo}</p>
            {venceEl === null ? null : <p className="m-0">{T.vista.vence.replace("{fecha}", fechaYHora(venceEl))}</p>}
          </div>
          <Paletas rubro={resumen.rubro} paleta={paleta} ocupada={cambiandoLaPaleta} anuncio={anuncioDeLaPaleta} error={errorDeLaPaleta} alElegir={(nueva) => void elegirPaleta(nueva)} />
          <Pago
            clave={clave}
            resumen={resumen}
            condiciones={condiciones}
            transferenciaDisponible={transferenciaDisponible}
            plan={plan}
            inicial={inicial}
            estadoDelPago={estadoDelPago}
            alCambiarElTotal={setTotal}
            alVencer={() => setVencida(true)}
            dependencias={dependencias}
          />
        </div>
      </dialog>

      <div
        data-franja
        className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t border-[var(--borde)] bg-[var(--superficie)] px-[clamp(16px,4vw,32px)] py-3 lg:hidden"
      >
        <p className="m-0 grid">
          <span className="text-xs font-medium text-[var(--texto-secundario)]">{T.pago.total.hoy}</span>
          <span className="font-[family-name:var(--fuente-titulos)] text-xl font-semibold tracking-tight text-[var(--texto)]">{total === null ? T.pago.total.calculandoEnLaFranja : enPesos(total)}</span>
        </p>
        <button type="button" data-abrir-el-pago aria-haspopup="dialog" className={CLASE_DEL_BOTON_PRINCIPAL} onClick={abrirElPago}>
          {T.pago.pagar}
        </button>
      </div>
    </div>
  );
}
