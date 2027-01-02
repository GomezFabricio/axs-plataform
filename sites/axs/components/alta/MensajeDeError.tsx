import { CLASE_DEL_ERROR } from "@/components/alta/estilos";

/**
 * El lugar donde se lee un error en voz alta. Está siempre dibujado, vacío cuando no hay error: una región `aria-live` que aparece ya con el
 * texto no siempre se anuncia, una que existe y cambia, sí. `id` es el que los campos nombran en `aria-describedby`.
 */
export function MensajeDeError({ id, mensaje }: { id: string; mensaje: string | null }) {
  return (
    <p id={id} aria-live="polite" className={CLASE_DEL_ERROR}>
      {mensaje}
    </p>
  );
}
