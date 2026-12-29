import { verificarSolucion } from "../dominio/desafio";

/**
 * Las barreras anti-bots que comparten el alta y las consultas (diseño del alta con vista previa, sección 7, barreras 1 a 4): la trampa y
 * la prueba de trabajo con su ventana de tiempo. Las dos rutas las pasan **antes** de mirar los campos del formulario, y un pedido que
 * no las pasa recibe siempre el mismo rechazo, sin decir cuál falló. Que el desafío valga una sola vez lo decide quien lo gasta
 * (`crearAlta` y `guardarConsulta`, con índice único); el diario de la dirección y el tope total, también.
 */

export type ResultadoDeLasBarreras = { ok: true; desafio: string } | { ok: false };

/**
 * ¿Pasa el pedido la trampa y la prueba de trabajo? `datos` es el cuerpo recién leído, sin validar: cualquier cosa que no sea lo
 * esperado no pasa. La trampa (`sitioWeb`) tiene que faltar o estar vacía (un campo oculto a la vista y a los lectores de pantalla:
 * quien lo llena es un programa), y el desafío tiene que estar firmado con el secreto, haber sido emitido hace entre 3 segundos y 2
 * horas y estar resuelto con los bits que dice.
 */
export function superaLasBarreras(datos: Record<string, unknown>, secreto: string, ahora: Date): ResultadoDeLasBarreras {
  const trampa = datos["sitioWeb"];
  if (trampa !== undefined && trampa !== "") return { ok: false };
  const { desafio, solucion } = datos;
  if (typeof desafio !== "string" || typeof solucion !== "string") return { ok: false };
  return verificarSolucion(desafio, solucion, secreto, ahora).ok ? { ok: true, desafio } : { ok: false };
}
