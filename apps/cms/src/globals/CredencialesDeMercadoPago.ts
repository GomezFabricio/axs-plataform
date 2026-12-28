import type { Field, GlobalBeforeChangeHook, GlobalBeforeOperationHook, GlobalConfig } from "payload";
import { esActorDeSistema } from "../permisos/actorDeSistema";
import { PermisoDenegado } from "../permisos/errores";

/**
 * Las credenciales de la cuenta de Mercado Pago **de Axs** (D92): el token de acceso y la clave secreta de los avisos, cargados desde el
 * panel de Axs («Cobros · Mercado Pago») y guardados cifrados (`cobros/credenciales/cifrado.ts`). Sin ellas, el CMS usa las del
 * entorno como antes (diseño de suscripciones y cobros, sección 4).
 *
 * De solo escritura para las personas: **ninguna respuesta devuelve el valor ni el cifrado** (regla 2).
 * - `read` y `update` cerrados para todo pedido: REST, la API local con acceso normal y el panel de Payload (el global no aparece en el
 *   menú). GraphQL está apagado en todo el CMS. Solo el código de `cobros/credenciales/` lo lee y lo escribe, como actor de sistema y con
 *   `overrideAccess`.
 * - Segunda barrera: los cifrados son campos `hidden`, que Payload saca de toda lectura aunque sea con `overrideAccess`; solo los ve quien
 *   pide `showHiddenFields`, y eso lo hace únicamente la lectura del servicio.
 * - Tercera: los hooks rechazan todo cambio que no sea del actor de sistema y todo cambio sin transacción (la entrada del registro va en la
 *   misma, `cobros/credenciales/credenciales.ts`).
 *
 * Al lado de cada cifrado van, en claro, lo que el panel muestra: los últimos cuatro caracteres, si el token es de prueba, el correo de
 * quien lo cambió y cuándo; y del token, el id de su cuenta de Mercado Pago, que no es un secreto.
 */

export const SLUG_DE_LAS_CREDENCIALES = "credenciales-de-mercado-pago";

export const MENSAJE_SOLO_EL_SISTEMA_GUARDA_CREDENCIALES = "Las credenciales de Mercado Pago las guarda solo el sistema.";

/** Un cambio de las credenciales sin transacción no se hace: la entrada del registro no tendría con qué deshacerse. */
const rechazarSinTransaccion: GlobalBeforeOperationHook = ({ args, operation }) => {
  if (operation === "update" && (args as { disableTransaction?: unknown } | undefined)?.disableTransaction === true) {
    throw new PermisoDenegado("Un cambio de las credenciales de Mercado Pago no se hace sin transacción.");
  }
};

/** Ni con `overrideAccess`: solo el actor de sistema escribe (el servicio, después de exigir el permiso de la persona). */
const soloElSistemaGuarda: GlobalBeforeChangeHook = ({ data, req }) => {
  if (!esActorDeSistema(req.user)) throw new PermisoDenegado(MENSAJE_SOLO_EL_SISTEMA_GUARDA_CREDENCIALES);
  return data;
};

function camposDeUnaCredencial(conPrueba: boolean): Field[] {
  return [
    { name: "cifrado", type: "text", hidden: true },
    { name: "terminacion", label: "Termina en", type: "text", maxLength: 4 },
    ...(conPrueba
      ? [
          { name: "esDePrueba", label: "Es de prueba", type: "checkbox" } satisfies Field,
          // El id de la cuenta de Mercado Pago del token, que da `GET /users/me` (no es un secreto): avisa antes de cambiar de cuenta (D95).
          { name: "cuenta", label: "Cuenta de Mercado Pago", type: "text" } satisfies Field,
        ]
      : []),
    { name: "cambiadoPor", label: "Cambiado por", type: "text" },
    { name: "cambiadoEn", label: "Cambiado el", type: "date" },
  ];
}

export const CredencialesDeMercadoPago: GlobalConfig = {
  slug: SLUG_DE_LAS_CREDENCIALES,
  label: "Credenciales de Mercado Pago",
  typescript: { interface: "CredencialesDeMercadoPago" },
  // Sin bloqueo de documentos en ninguna colección ni global (lo fija reglas-de-aislamiento.test.ts).
  lockDocuments: false,
  admin: { hidden: true },
  access: {
    read: () => false,
    update: () => false,
    readVersions: () => false,
  },
  hooks: {
    beforeOperation: [rechazarSinTransaccion],
    beforeChange: [soloElSistemaGuarda],
  },
  fields: [
    { name: "accessToken", label: "Token de acceso", type: "group", fields: camposDeUnaCredencial(true) },
    { name: "secretoDeAvisos", label: "Clave secreta de los avisos", type: "group", fields: camposDeUnaCredencial(false) },
  ],
};
