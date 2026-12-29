import { z } from "zod";
import { CABECERA_DE_LA_CLAVE_DEL_ALTA } from "@axs/cms-client/claves";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import type { PayloadRequest } from "payload";
import { cambiarCorreo, descartar, enlaceNuevo, extender, mandarEnlace, marcarConsulta, reenviarAccesos } from "@/altas/servicios/panel";
import { MENSAJE_DE_UN_ALTA_QUE_NO_EXISTE } from "@/altas/textos";
import type { DependenciasDeCobros } from "@/cobros/puertos";
import { atenderPedidoDelPanel } from "../../../../cobros/panel/atender";
import { PREFIJO_DE_LAS_ALTAS_DEL_PANEL } from "../../../comun";

/**
 * POST /api/altas/panel/<id>/<acción>
 *
 * Las acciones de la ficha de un alta en el panel de Axs (diseño del alta con vista previa, sección 12): `enlace-nuevo`, `extender`,
 * `descartar`, `cambiar-correo` (`{ correo }`), `mandar-enlace` (sin cuerpo; con la clave que se acaba de ver en «Nueva alta» en `X-Clave-Del-Alta`, D54), `reenviar-accesos` y
 * `marcar-consulta`. El alta es la del `id` de la dirección: ningún cuerpo trae un cliente, un sitio ni una persona. Cada una pide
 * `altas.administrar` y lo que su acción agrega (`clientas.borrar`, `personas.editar`): lo juzga el servicio, no la ruta. Un `id` que no es un
 * número, una acción que no existe y un alta que no existe responden 404. Lo demás (límite por dirección, JSON obligatorio, 401, 403, 400),
 * en `atender.ts` del 5.
 */

type Ejecutar = (req: PayloadRequest, altaId: number, datos: never, deps: DependenciasDeCobros, cabeceras: Headers) => Promise<void | Record<string, unknown>>;

const SinDatos = z.object({});

/** Cada acción con el esquema de su cuerpo y el servicio que la hace. */
const ACCIONES: Readonly<Record<string, { esquema: z.ZodType; ejecutar: Ejecutar }>> = {
  "enlace-nuevo": { esquema: SinDatos, ejecutar: async (req, id, _datos, deps) => ({ ...(await enlaceNuevo(req, id, undefined, deps)) }) },
  extender: { esquema: SinDatos, ejecutar: async (req, id, _datos, deps) => ({ ...(await extender(req, id, undefined, deps)) }) },
  descartar: { esquema: SinDatos, ejecutar: async (req, id, _datos, deps) => ({ ...(await descartar(req, id, undefined, deps)) }) },
  "cambiar-correo": { esquema: z.object({ correo: z.string().max(300) }), ejecutar: (req, id, datos, deps) => cambiarCorreo(req, id, datos, deps) },
  // La clave del enlace que se acaba de ver va solo en `X-Clave-Del-Alta` (D54): un cuerpo que la traiga se rechaza, así no queda en ningún cuerpo.
  "mandar-enlace": {
    esquema: z.strictObject({}),
    ejecutar: (req, id, _datos, deps, cabeceras) => mandarEnlace(req, id, { clave: cabeceras.get(CABECERA_DE_LA_CLAVE_DEL_ALTA) ?? undefined }, deps),
  },
  "reenviar-accesos": { esquema: SinDatos, ejecutar: (req, id, _datos, deps) => reenviarAccesos(req, id, undefined, deps) },
  "marcar-consulta": { esquema: SinDatos, ejecutar: (req, id, _datos, deps) => marcarConsulta(req, id, undefined, deps) },
};

/** El id más grande que cabe en `altas.id`, un `integer` de Postgres. */
const MAXIMO_ID = 2_147_483_647;

function idDeLaDireccion(valor: string): number | null {
  if (!/^[1-9]\d{0,9}$/.test(valor)) return null;
  const id = Number(valor);
  return id <= MAXIMO_ID ? id : null;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; accion: string }> }): Promise<NextResponse> {
  const { id: texto, accion } = await params;
  const id = idDeLaDireccion(texto);
  const definida = Object.hasOwn(ACCIONES, accion) ? ACCIONES[accion] : undefined;
  if (id === null || definida === undefined) {
    return NextResponse.json({ error: MENSAJE_DE_UN_ALTA_QUE_NO_EXISTE }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  return atenderPedidoDelPanel(
    req,
    `POST /api/altas/panel/<id>/${accion}`,
    definida.esquema,
    async (pedido, peticion, deps) => definida.ejecutar(peticion, id, pedido as never, deps, req.headers),
    PREFIJO_DE_LAS_ALTAS_DEL_PANEL,
    MENSAJE_DE_UN_ALTA_QUE_NO_EXISTE,
  );
}
