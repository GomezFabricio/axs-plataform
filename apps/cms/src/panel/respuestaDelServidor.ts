/**
 * El mensaje que trae una respuesta de error de Payload (`{ errors: [{ message }] }`), o ninguno si la
 * respuesta no trae uno que se pueda leer. Lo usan los formularios y diálogos del panel para mostrar lo
 * que decidió el servidor. No importa `payload`: corre en el navegador.
 */
export async function mensajeDelServidor(respuesta: Response): Promise<string | null> {
  try {
    const cuerpo: unknown = await respuesta.json();
    const errores = (cuerpo as { errors?: { message?: unknown }[] }).errors;
    const mensaje = errores?.[0]?.message;
    return typeof mensaje === "string" && mensaje !== "" ? mensaje : null;
  } catch {
    return null;
  }
}
