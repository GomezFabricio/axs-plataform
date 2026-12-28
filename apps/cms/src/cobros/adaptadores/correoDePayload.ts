import type { Payload } from "payload";
import type { Correo, MensajeDeCorreo } from "../puertos";

/**
 * El `Correo` de verdad (diseño de suscripciones y cobros, sección 18, D26; L13 del preflight): manda cada correo con
 * `payload.sendEmail`, por el adaptador de correo que tenga Payload. El adaptador real (SMTP o un servicio) lo elige el proyecto 8.
 *
 * **Sin adaptador** Payload usa el de la consola, que escribe en el log el destinatario y el asunto de cada correo. El correo de quien
 * paga es un dato personal y ningún log lo lleva (D79), ni un monto (el asunto puede llevar `{monto}` o `{cliente}`), así que en ese caso
 * no se llama a Payload: queda una línea que dice que un correo no salió, sin nada del correo. Un error del envío sube tal cual: lo atrapa
 * `avisar`, que no anota su texto (puede nombrar al destinatario).
 */

/** El nombre que Payload 3.93 le da a su adaptador de la consola (payload/dist/email/consoleEmailAdapter.js). */
const ADAPTADOR_DE_LA_CONSOLA = "console";

/** Lo que este adaptador usa de Payload: su adaptador de correo, su envío y su log. */
export type PayloadParaCorreos = Pick<Payload, "email" | "sendEmail" | "logger">;

export class CorreoDePayload implements Correo {
  constructor(private readonly payload: PayloadParaCorreos) {}

  async enviar(mensaje: MensajeDeCorreo): Promise<void> {
    if (this.payload.email.name === ADAPTADOR_DE_LA_CONSOLA) {
      this.payload.logger.info("Un correo de cobros no salió: el CMS no tiene un adaptador de correo.");
      return;
    }
    await this.payload.sendEmail({ to: mensaje.para, subject: mensaje.asunto, text: mensaje.texto });
  }
}
