import type { Metadata } from "next";
import { cookies } from "next/headers";
import { FORMA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { EnlaceVencido } from "@/components/alta/EnlaceVencido";
import { Esperando } from "@/components/alta/Esperando";
import { NOMBRE_DE_LA_COOKIE_DEL_ALTA } from "@/lib/alta/cookie";
import { FORMA_DE_LA_REFERENCIA } from "@/lib/alta/espera";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// Se arma en cada pedido: lee la cookie de la persona y nada de esto se guarda.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `${TEXTOS_DEL_SITIO.alta.vuelta.titulo} | ${TEXTOS_DEL_SITIO.marca}` };

/**
 * `GET /alta/listo/<referencia>` (diseño, sección 9, «La vuelta»): adonde vuelve Mercado Pago, o la persona tras avisar su transferencia.
 *
 * **La página no le pregunta nada al CMS.** Todas las visitas comparten la dirección del servidor de Axs y el CMS limita por dirección:
 * preguntar acá le restaría su cupo a todas. Pregunta el navegador de cada persona (`Esperando`), con la suya. Por lo mismo, esta página
 * se dibuja igual con el CMS caído y no mira nada de lo que traiga la dirección (lo que Mercado Pago le agrega): `status=approved` no
 * prueba nada, solo lo guardado en el CMS.
 *
 * - Una referencia que no tiene la forma de una (24 letras y dígitos del 2 al 7) da el enlace vencido de siempre, sin preguntar.
 * - De la cookie `axs_alta` solo sale, si tiene la forma de una clave, a dónde volver si el pago fue rechazado: es una pista que no se
 *   confirma acá (la pantalla de destino lo hace con el CMS, y dice «venció o no existe» si no vale). Se la pasa a la pantalla como
 *   propiedad: el HTML de la espera no la repite, y quien tiene solo la referencia, sin la cookie, no la recibe.
 */
export default async function PaginaDeLaVuelta({ params }: { params: Promise<{ referencia: string }> }) {
  const { referencia } = await params;
  if (!FORMA_DE_LA_REFERENCIA.test(referencia)) return <EnlaceVencido />;
  const guardada = (await cookies()).get(NOMBRE_DE_LA_COOKIE_DEL_ALTA)?.value;
  const direccionDeLaVista = guardada !== undefined && FORMA_DE_LA_CLAVE_DEL_ALTA.test(guardada) ? `/alta/${encodeURIComponent(guardada)}` : null;
  return <Esperando referencia={referencia} direccionDeLaVista={direccionDeLaVista} />;
}
