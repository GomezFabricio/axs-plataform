import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeAxsCierre } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { Llamado } from "./Llamado";

/**
 * El cierre, variante `llamado` (sección 8.7, D38): el llamado final sobre `--superficie`, nunca sobre el acento, con el botón lleno de
 * siempre al plan genérico y, debajo, el enlace al alta del a medida, en la columna angosta de la grilla (D102): la misma línea que el texto
 * de los rubros y las capturas chicas del panel. La composición es la de `Llamado`, que repiten los cierres de `/planes` y `/a-medida`.
 */
export function AxsCierre({ seccion, textoDelGenerico }: PropiedadesDeSeccion<SeccionDeAxsCierre> & { textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <Llamado idDeLaSeccion={ancla} idDelTitulo={`${ancla}-titulo`} titulo={seccion.titulo} texto={seccion.texto}>
      <BotonAlAlta texto={textoDelGenerico(seccion.textoDelBoton)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
      <EnlaceConFlecha texto={seccion.textoDelSecundario} href={direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)} prefetch={false} />
    </Llamado>
  );
}
