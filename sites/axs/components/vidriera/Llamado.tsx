import type { ReactNode } from "react";
import type { CierreDePaginaDeAxs } from "@axs/cms-client";
import { Reveal } from "@axs/secciones/basicos";
import { RUTAS } from "@/lib/paginas";
import type { ParametrosDelAlta } from "@/lib/alta/direccion";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, COLUMNA_ANCHA, COLUMNA_ANGOSTA, CONTENEDOR, ENTRADA, GRILLA, REVELAR } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";

/**
 * El llamado del final (sección 8.7, D38, D102): la composición del cierre del inicio, que repiten los cierres de `/planes` y de
 * `/a-medida` (D3 del cierre). Sobre `--superficie`, nunca sobre el acento; el título y el texto en la columna ancha de la grilla y los
 * botones, uno debajo del otro, en la angosta. Sin textos propios: los que dibuja llegan del CMS.
 */
export function Llamado({
  idDeLaSeccion,
  idDelTitulo,
  deUnaPagina = false,
  titulo,
  texto,
  children,
}: {
  /** El ancla de la sección del inicio; el cierre de una página no lleva. */
  idDeLaSeccion?: string;
  /** El `id` del título, que nombra la sección. */
  idDelTitulo: string;
  /** El cierre de una página (`data-cierre-de-la-pagina`), no la sección del inicio. */
  deUnaPagina?: boolean;
  titulo: string;
  texto: string;
  children: ReactNode;
}) {
  return (
    <section
      id={idDeLaSeccion}
      aria-labelledby={idDelTitulo}
      data-fondo="superficie"
      data-cierre-de-la-pagina={deUnaPagina ? "" : undefined}
      className={`bg-[var(--superficie)] ${AIRE_DE_SECCION}`}
    >
      <Reveal className={`${REVELAR} ${CONTENEDOR} ${GRILLA} items-end`} {...ENTRADA}>
        <div className={COLUMNA_ANCHA}>
          <h2
            id={idDelTitulo}
            className="m-0 max-w-[16ch] font-[family-name:var(--fuente-titulos)] text-[clamp(2.25rem,4.2vw,3.75rem)] leading-none font-bold tracking-[-0.035em] text-balance text-[var(--texto)]"
          >
            {titulo}
          </h2>
          {texto === "" ? null : <p className="mt-5 mb-0 max-w-[46ch] text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{texto}</p>}
        </div>
        <div className={`${COLUMNA_ANGOSTA} flex flex-col items-start gap-1.5`}>{children}</div>
      </Reveal>
    </section>
  );
}

/**
 * El cierre de una página de la vidriera (D3 del cierre): el de `/planes` o el de `/a-medida`, con el botón lleno al alta con el plan de
 * la página y, debajo, el enlace al contacto, como en la maqueta aprobada. Sin cierre (una vidriera cargada antes del campo, o con el
 * título vacío) no dibuja nada y la página termina como antes. Cada pieza sin texto no se dibuja; el enlace al contacto, tampoco si la
 * vidriera no tiene la página del contacto, que daría 404.
 */
export function CierreDeLaPagina({
  cierre,
  ancla,
  pedido,
  textoDelBoton,
  conContacto,
}: {
  cierre: CierreDePaginaDeAxs | null;
  /** El ancla de la sección dueña de la página: el título del cierre se nombra con ella. */
  ancla: string;
  pedido: ParametrosDelAlta;
  /** El texto del botón tal como se dibuja (el del genérico pasa por el del alta cerrada, D37). */
  textoDelBoton: string;
  conContacto: boolean;
}) {
  if (cierre === null) return null;
  return (
    <Llamado idDelTitulo={`${ancla}-cierre-titulo`} deUnaPagina titulo={cierre.titulo} texto={cierre.texto}>
      {textoDelBoton === "" ? null : <BotonAlAlta texto={textoDelBoton} pedido={pedido} />}
      {!conContacto || cierre.textoDelSecundario === "" ? null : <EnlaceConFlecha texto={cierre.textoDelSecundario} href={RUTAS.contacto} />}
    </Llamado>
  );
}
