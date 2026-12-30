import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeAxsCierre } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { direccionDelAlta } from "@/lib/alta/direccion";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import { CONTENEDOR, ENTRADA, REVELAR } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";

/**
 * El cierre, variante `llamado` (sección 8.7, D38): el llamado final sobre `--superficie`, nunca sobre el acento, con el botón lleno de
 * siempre al plan genérico y, debajo, el enlace al alta del a medida.
 */
export function AxsCierre({ seccion, textoDelGenerico }: PropiedadesDeSeccion<SeccionDeAxsCierre> & { textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} className="bg-[var(--superficie)] py-[clamp(80px,9vw,128px)]">
      <Reveal className={`${REVELAR} ${CONTENEDOR} grid grid-cols-[minmax(0,7fr)_minmax(0,4fr)] items-end gap-8 max-[1080px]:grid-cols-1`} {...ENTRADA}>
        <div>
          <h2
            id={`${ancla}-titulo`}
            className="m-0 max-w-[16ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2.25rem,4.2vw,3.75rem)] leading-none font-bold tracking-[-0.035em] text-balance text-[var(--texto)]"
          >
            {seccion.titulo}
          </h2>
          <p className="mt-5 mb-0 max-w-[46ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{seccion.texto}</p>
        </div>
        <div className="flex flex-col items-start gap-1.5">
          <BotonAlAlta texto={textoDelGenerico(seccion.textoDelBoton)} pedido={PEDIDOS_DE_LA_VIDRIERA.generico} />
          <EnlaceConFlecha texto={seccion.textoDelSecundario} href={direccionDelAlta(PEDIDOS_DE_LA_VIDRIERA.aMedida)} prefetch={false} />
        </div>
      </Reveal>
    </section>
  );
}
