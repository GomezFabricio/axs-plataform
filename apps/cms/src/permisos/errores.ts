import { APIError, Forbidden } from "payload";

/**
 * Los errores de la puerta (DP6). Un tercero, el `ValidationError` de Payload, es para cuando el
 * dato no puede quedar así; estos dos son para quien opera y para las reglas que cuidan a los dueños.
 */

/**
 * Las marcas de los dos errores, las mismas en todas las copias de este módulo (D86): en un servidor de Next un hook lanza el error de la
 * copia que cargó la configuración y la ruta que lo clasifica es de otra, así que `instanceof` no sirve para clasificarlos. Una clave de
 * `Symbol.for` no viaja en un JSON ni en una petición.
 */
const MARCA_DEL_PERMISO_DENEGADO = Symbol.for("axs.permisos.permisoDenegado");
const MARCA_DE_LA_REGLA_INCUMPLIDA = Symbol.for("axs.permisos.reglaIncumplida");

function tieneLaMarca(error: unknown, marca: symbol): boolean {
  return typeof error === "object" && error !== null && (error as Record<symbol, unknown>)[marca] === true;
}

/** Quien opera no puede hacer esto: 403. Hereda de `Forbidden`, así que lo trata igual Payload. */
export class PermisoDenegado extends Forbidden {
  readonly [MARCA_DEL_PERMISO_DENEGADO] = true as const;

  constructor(mensaje: string) {
    super();
    this.message = mensaje;
    this.name = "PermisoDenegado";
  }
}

/** El cambio rompería una regla del motor (por ejemplo, borrar al último dueño): 400, con el mensaje visible. */
export class ReglaIncumplida extends APIError {
  readonly [MARCA_DE_LA_REGLA_INCUMPLIDA] = true as const;

  constructor(mensaje: string) {
    super(mensaje, 400, null, true);
    this.name = "ReglaIncumplida";
  }
}

/** Es un `PermisoDenegado` de cualquier copia de este módulo. Lo que clasifica un error que pudo lanzar un hook usa esto, no `instanceof`. */
export function esPermisoDenegado(error: unknown): error is PermisoDenegado {
  return tieneLaMarca(error, MARCA_DEL_PERMISO_DENEGADO);
}

/** Es una `ReglaIncumplida` de cualquier copia de este módulo. */
export function esReglaIncumplida(error: unknown): error is ReglaIncumplida {
  return tieneLaMarca(error, MARCA_DE_LA_REGLA_INCUMPLIDA);
}
