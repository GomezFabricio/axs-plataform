import type { Metadata } from "next";
import { consultarEstadoDelAlta, type OpcionesCliente, type OpcionesDelAlta, type PreciosPublicos, type ResumenDelAlta } from "@axs/cms-client";
import { leerParametrosDelAlta, type Periodicidad } from "@axs/cms-client/claves";
import { EnlaceVencido } from "@/components/alta/EnlaceVencido";
import { NoDisponible } from "@/components/alta/NoDisponible";
import type { EstadoDelPagoQueYaEmpezo } from "@/components/alta/Pago";
import { VistaYPago } from "@/components/alta/VistaYPago";
import { leerLasOpcionesDelAlta } from "@/lib/alta/opciones";
import { leerLosPrecios } from "@/lib/alta/precios";
import { leerElAlta } from "@/lib/alta/vistaViva";
import { opcionesDelCms } from "@/lib/cms";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

// Cada carga pide un resumen nuevo al CMS (con su token de la vista de 30 minutos): recargar recupera un token vencido. Nada de esto se guarda.
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: `${TEXTOS_DEL_SITIO.alta.vista.titulo} | ${TEXTOS_DEL_SITIO.marca}` };

type ConsultaDeLaDireccion = Record<string, string | string[] | undefined>;

function consultaDe(parametros: ConsultaDeLaDireccion): URLSearchParams {
  const consulta = new URLSearchParams();
  for (const [nombre, valor] of Object.entries(parametros)) {
    for (const uno of Array.isArray(valor) ? valor : valor === undefined ? [] : [valor]) consulta.append(nombre, uno);
  }
  return consulta;
}

/** Lo que el CMS dice del pago, si ya empezó una suscripción. Nunca frena la pantalla: sin esto se dibuja igual, sin el aviso. */
async function estadoDelPagoQueYaEmpezo(resumen: ResumenDelAlta, cms: OpcionesCliente): Promise<EstadoDelPagoQueYaEmpezo | null> {
  if (resumen.estado !== "pagando") return null;
  try {
    const { estado } = await consultarEstadoDelAlta(resumen.referencia, cms);
    return estado === "esperandoPago" || estado === "esperandoTransferencia" || estado === "rechazado" ? estado : null;
  } catch {
    return null;
  }
}

/**
 * `GET /alta/<clave>` (diseño, secciones 8 y 9): la vista previa en un marco y, al costado, el pago. La clave se le manda al CMS solo en la
 * cabecera `X-Clave-Del-Alta`, nunca en una dirección que no sea esta. Una clave con otra forma, o que el CMS no reconoce (vencida, pagada,
 * descartada, de otra o inventada), da siempre la misma pantalla: «Este enlace venció o no existe.». Si el CMS no responde, o faltan los
 * precios o las opciones (sin ellos no se puede pagar), se dibuja el aviso de siempre con la misma dirección para probar de nuevo.
 *
 * La periodicidad y el cupón vienen de la dirección (`/alta/abrir/<clave>` los conserva); lo que no vale se ignora, sin redirigir: la clave
 * ya es la dirección de la persona.
 */
export default async function PaginaDeLaVistaPrevia({ params, searchParams }: { params: Promise<{ clave: string }>; searchParams: Promise<ConsultaDeLaDireccion> }) {
  const { clave } = await params;
  const direccion = consultaDe(await searchParams);
  const cms = opcionesDelCms();
  const lectura = await leerElAlta(clave, cms);
  if (lectura.tipo === "noVale") return <EnlaceVencido />;
  const noDisponible = (
    <div className="mx-auto w-full max-w-[40rem] px-[clamp(20px,5vw,56px)] py-16">
      <NoDisponible direccion={`/alta/${encodeURIComponent(clave)}`} />
    </div>
  );
  if (lectura.tipo === "noSePudo") return noDisponible;
  const resumen = lectura.resumen;

  let opciones: OpcionesDelAlta;
  let precios: PreciosPublicos;
  try {
    [opciones, precios] = await Promise.all([leerLasOpcionesDelAlta(cms), leerLosPrecios(cms)]);
  } catch {
    return noDisponible;
  }
  const plan = precios.planes.find(({ clave: delPlan }) => delPlan === "generico");
  if (plan === undefined) return noDisponible;

  // Solo la periodicidad y el cupón: lo demás de la dirección no es de esta pantalla. `rubros` vacío: ninguno es válido acá.
  const { parametros } = leerParametrosDelAlta(direccion, []);
  const periodicidad: Periodicidad = parametros.periodicidad ?? "mensual";

  return (
    <VistaYPago
      clave={clave}
      resumen={resumen}
      condiciones={{ version: opciones.condiciones.version }}
      transferenciaDisponible={opciones.transferenciaDisponible}
      plan={plan}
      inicial={{ periodicidad, codigoDeCupon: parametros.cupon ?? "" }}
      estadoDelPago={await estadoDelPagoQueYaEmpezo(resumen, cms)}
    />
  );
}
