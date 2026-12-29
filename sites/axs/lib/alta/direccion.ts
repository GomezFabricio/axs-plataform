import { direccionDelAlta, type ParametrosDelAlta } from "@axs/cms-client/claves";

/**
 * Las direcciones del alta. `direccionDelAlta` es la del contrato de `/alta` (diseño, sección 4), reexportada para el proyecto 7, que arma
 * así los enlaces a las preguntas: tipada con las mismas claves, así un enlace a un rubro que no existe no compila.
 */
export { direccionDelAlta };
export type { ParametrosDelAlta };

/**
 * El enlace que abre una vista previa recién creada: `/alta/abrir/<clave>` guarda la clave en la cookie y redirige con 303 a
 * `/alta/<clave>`, conservando la periodicidad y el cupón que la persona traía (la tarea 16 lo escribe). Nada más viaja: ni el plan ni el
 * rubro, que ya son de la vista previa.
 */
export function direccionDeAbrir(clave: string, parametros: ParametrosDelAlta): string {
  const consulta = new URLSearchParams();
  if (parametros.periodicidad !== undefined) consulta.set("periodicidad", parametros.periodicidad);
  if (parametros.cupon !== undefined) consulta.set("cupon", parametros.cupon);
  const texto = consulta.toString();
  return texto === "" ? `/alta/abrir/${clave}` : `/alta/abrir/${clave}?${texto}`;
}
