import { esMiniaturaValida } from "../miniaturas";

/**
 * Guarda la miniatura de un video ya subido con un `PATCH` de la API REST que solo lleva `{ miniatura }`, con la sesión
 * de la persona (la cookie del panel): pasa por el acceso de `videos.editar`, los hooks y el `validate` del campo, igual
 * que si ella guardara la ficha. `ruta` es la del video en la API (`/api/videos/7`). Da true si el servidor la aceptó; si
 * no (sin permiso, sin red, un valor que el servidor no acepta) da false y no lanza: el campo cae a dejarla lista para
 * que la persona guarde. No manda nada que no sea una miniatura válida.
 */
export async function guardarMiniaturaEnElVideo(ruta: string, cuadro: string, pedir: typeof fetch = fetch): Promise<boolean> {
  if (cuadro === "" || !esMiniaturaValida(cuadro)) return false;
  try {
    const respuesta = await pedir(ruta, {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ miniatura: cuadro }),
    });
    return respuesta.ok;
  } catch {
    return false;
  }
}
