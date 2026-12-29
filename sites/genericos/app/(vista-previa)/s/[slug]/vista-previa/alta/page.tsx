import type { Metadata } from "next";
import { ErrorCms, obtenerVistaPreviaDelAlta, type ContenidoDeSitio } from "@axs/cms-client";
import { esMoldeGenerico } from "@axs/cms-client/moldes";
import { SinSalir } from "@/components/SinSalir";
import { VistaDelBorrador } from "@/components/VistaDelBorrador";
import { VistaNoDisponible } from "@/components/VistaNoDisponible";
import { TEXTOS_DE_LA_APLICACION } from "@/lib/textosDeLaAplicacion";

// La vista del alta (proyecto 6, tarea 15): el borrador de un alta sin pagar, que el sitio de Axs enmarca dentro de `/alta/<clave>`. El
// proxy reescribe `/vista-previa/alta` según el host y le pone los encabezados (solo la enmarca el sitio de Axs, `no-store`, `noindex`).

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

/** El largo máximo de un token que vale la pena preguntarle al CMS: el de un token firmado de verdad mide unos 120. */
const LARGO_MAXIMO_DEL_TOKEN = 1024;

/** Lo mismo que la del panel, con los textos del alta: quien está acá no tiene un panel al cual volver. */
function NoDisponibleDelAlta() {
  return <VistaNoDisponible titulo={TEXTOS_DE_LA_APLICACION.tituloDeLaVistaDelAlta} explicacion={TEXTOS_DE_LA_APLICACION.explicacionDeLaVistaDelAlta} />;
}

/**
 * GET /vista-previa/alta?token=<token del alta, de 30 minutos>
 *
 * Le pide al CMS el borrador con el token (cabecera `X-Token-Del-Alta`) y el slug del host (el de la ruta interna, que el proxy arma desde
 * el `Host`: nunca uno que venga en la dirección), y lo dibuja con `VistaDelBorrador`, la misma vista que el panel muestra al costado del
 * editor: con las fuentes y la paleta del molde del borrador, porque el layout de la vista previa pone las de marca personal. El CMS
 * decide todo (firma, vencimiento, que el alta siga viva, que el sitio sea del cliente del alta y que ese cliente sea el del host): todo lo
 * que no vale es el mismo 404, y también un token que falta, vacío, enorme o repetido, o un sitio que la aplicación no dibuja (uno a
 * medida): la página de «no disponible» con los textos del alta, sin una parte del borrador. No lleva a otra dirección: la de
 * `/vista-previa/no-disponible` no la puede enmarcar nadie. Sin cookie ni modo borrador: no hay sesión, solo el token de la dirección, que no sale de esta página.
 *
 * Un CMS que falla por otra razón (500, sin respuesta) no se disfraza de enlace vencido: lanza.
 */
export default async function PaginaDelAlta({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { token } = await searchParams;
  if (typeof token !== "string" || token === "" || token.length > LARGO_MAXIMO_DEL_TOKEN) return <NoDisponibleDelAlta />;

  const { slug } = await params;
  let borrador: ContenidoDeSitio;
  try {
    borrador = await obtenerVistaPreviaDelAlta(slug, token);
  } catch (error) {
    if (error instanceof ErrorCms && (error.estado === 404 || error.estado === 429)) return <NoDisponibleDelAlta />;
    throw error;
  }
  if (!esMoldeGenerico(borrador.ajustes.molde)) return <NoDisponibleDelAlta />;
  return (
    <>
      <SinSalir />
      <VistaDelBorrador contenido={borrador} />
    </>
  );
}
