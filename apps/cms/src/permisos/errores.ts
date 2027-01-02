import { APIError, Forbidden } from "payload";

/**
 * Los errores de la puerta (DP6). Un tercero, el `ValidationError` de Payload, es para cuando el
 * dato no puede quedar así; estos dos son para quien opera y para las reglas que cuidan a los dueños.
 */

/** Quien opera no puede hacer esto: 403. Hereda de `Forbidden`, así que lo trata igual Payload. */
export class PermisoDenegado extends Forbidden {
  constructor(mensaje: string) {
    super();
    this.message = mensaje;
    this.name = "PermisoDenegado";
  }
}

/** El cambio rompería una regla del motor (por ejemplo, borrar al último dueño): 400, con el mensaje visible. */
export class ReglaIncumplida extends APIError {
  constructor(mensaje: string) {
    super(mensaje, 400, null, true);
    this.name = "ReglaIncumplida";
  }
}
