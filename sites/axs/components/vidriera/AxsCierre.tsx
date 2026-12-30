import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeAxsCierre } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, COLUMNA_ANCHA, COLUMNA_ANGOSTA, CONTENEDOR, ENTRADA, GRILLA, REVELAR } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";

/**
 * El cierre, variante `llamado` (sección 8.7, D38): el llamado final sobre `--superficie`, nunca sobre el acento, con el botón lleno de
 * siempre al plan genérico y, debajo, el enlace al alta del a medida, en la columna angosta de la grilla (D102): la misma línea que el texto
 * de los rubros y las capturas chicas del panel.
 */
export function AxsCierre({ seccion, textoDelGenerico }: PropiedadesDeSeccion<SeccionDeAxsCierre> & { textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="superficie" className={`bg-[var(--superficie)] ${AIRE_DE_SECCION}`}>
      <Reveal className={`${REVELAR} ${CONTENEDOR} ${GRILLA} items-end`} {...ENTRADA}>
        <div className={COLUMNA_ANCHA}>
          <h2
            id={`${ancla}-titulo`}
            className="m-0 max-w-[16ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2.25rem,4.2vw,3.75rem)] leading-none font-bold tracking-[-0.035em] text-balance text-[var(--texto)]"
          >
            {seccion.titulo}
          </h2>
          <p className="mt-5 mb-0 max-w-[46ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{seccion.texto}</p>
        </div>
        <div className={`${COLUMNA_ANGOSTA} flex flex-col items-start gap-1.5`}>
          <BotonAlAlta texto={textoDelGenerico(seccion.textoDelBoton)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
          <EnlaceConFlecha texto={seccion.textoDelSecundario} href={direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)} prefetch={false} />
        </div>
      </Reveal>
    </section>
  );
}
