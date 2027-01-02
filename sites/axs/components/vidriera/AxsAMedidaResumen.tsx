import { anclaDe } from "@axs/cms-client/claves";
import type { Ejemplo, SeccionDeAxsAMedida } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { PEDIDOS_DE_LA_VIDRIERA, RUTAS } from "@/lib/paginas";
import { BotonAlAlta } from "./BotonAlAlta";
import {
  AIRE_DE_SECCION,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  CONTENEDOR,
  ENTRADA,
  GRILLA,
  INTRO_DE_SECCION,
  REVELAR,
  TITULO_DE_SECCION,
} from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";

/**
 * El a medida en el inicio, variante `encargo` (sección 8.5, D63): una fila con el texto en la angosta de la izquierda (de la 1 a la 4) y los
 * ejemplos en la ancha de la derecha (de la 5 a la 12), el espejo de la grilla de 12 (D102, D120). El texto dice qué es, el plazo, y lleva al
 * alta del a medida y a su página. Los ejemplos van uno grande y otro chico, del mismo alto, sobre las columnas de la grilla: el grande en 6
 * y el chico en 2 (9 y 3 hasta 1080 px), separados por el hueco del sitio y no por uno propio de 20 px (D121); cada uno con su nombre debajo
 * y, si es inventado, su aclaración (sección 14: debajo de la captura, nunca encima).
 */
export function AxsAMedidaResumen({ seccion }: PropiedadesDeSeccion<SeccionDeAxsAMedida>) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={`${CONTENEDOR} ${GRILLA} items-start`}>
        <Reveal className={`${REVELAR} ${COLUMNA_ANGOSTA_A_LA_IZQUIERDA}`} {...ENTRADA}>
          <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
            {seccion.titulo}
          </h2>
          <p className={INTRO_DE_SECCION}>{seccion.texto}</p>
          <p className="mt-6 mb-0 font-semibold text-[var(--texto)]">{seccion.plazo}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <BotonAlAlta texto={seccion.textoDelBoton} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} />
            <EnlaceConFlecha texto={seccion.textoDelEnlace} href={RUTAS.aMedida} />
          </div>
        </Reveal>
        {/* Los ejemplos, sobre las columnas de la grilla (`subgrid`): el hueco entre los dos es el del sitio, como en las otras filas (D121). */}
        <Reveal
          className={`${REVELAR} ${COLUMNA_ANCHA_A_LA_DERECHA} grid grid-cols-subgrid grid-rows-[auto_auto] gap-y-3 max-[760px]:flex max-[760px]:flex-col max-[760px]:gap-8`}
          {...ENTRADA}
        >
          {seccion.ejemplos.map((ejemplo, indice) => (
            <EjemploDelResumen key={indice} ejemplo={ejemplo} lugar={seccion.ejemplos.length === 1 ? "solo" : indice === 0 ? "grande" : "chico"} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/** Las columnas de cada ejemplo dentro de las 8 de los ejemplos (12 hasta 1080 px): uno solo, todas. */
const LUGAR_DEL_EJEMPLO = { grande: "col-span-6 max-[1080px]:col-span-9", chico: "col-span-2 max-[1080px]:col-span-3", solo: "col-span-full" } as const;

/** El ancho de cada uno en la página, para que el navegador pida la foto de su tamaño. */
const TAMANOS_DEL_EJEMPLO = {
  grande: "(max-width: 760px) 100vw, (max-width: 1080px) 72vw, 45vw",
  chico: "(max-width: 760px) 100vw, (max-width: 1080px) 24vw, 14vw",
  solo: "(max-width: 760px) 100vw, (max-width: 1080px) 92vw, 60vw",
} as const;

/**
 * Un ejemplo del resumen. Las dos figuras comparten las dos filas de la grilla (`subgrid`), la de las capturas y la de las leyendas (D98):
 * la grande da el alto con su proporción y la chica lo llena, recortada desde arriba (se ve la cabecera y la foto del sitio en el celular),
 * así las dos capturas terminan juntas y las leyendas quedan en una línea. Hasta 760 px van una debajo de la otra, las dos al ancho entero
 * y con la misma proporción apaisada.
 */
function EjemploDelResumen({ ejemplo, lugar }: { ejemplo: Ejemplo; lugar: keyof typeof LUGAR_DEL_EJEMPLO }) {
  const chico = lugar === "chico";
  return (
    <figure className={`${LUGAR_DEL_EJEMPLO[lugar]} row-span-2 m-0 grid grid-rows-subgrid max-[760px]:block`}>
      <FotoDeLaVidriera
        medio={ejemplo.imagen}
        sizes={TAMANOS_DEL_EJEMPLO[lugar]}
        forma={chico ? "vertical" : "paisaje"}
        redondeo={chico ? "rounded-[var(--radio-sm)]" : "rounded-[var(--radio-lg)]"}
        {...(chico ? { recorte: { marco: "max-[760px]:aspect-[16/10]", foco: "object-top" } } : {})}
      />
      <figcaption className="text-[0.9375rem] leading-[1.45] text-[var(--texto-tenue)] max-[760px]:mt-3">
        <span className="block font-semibold text-[var(--texto)]">{ejemplo.nombre}</span>
        {ejemplo.inventado && ejemplo.aclaracion ? <span className="mt-0.5 block">{ejemplo.aclaracion}</span> : null}
      </figcaption>
    </figure>
  );
}
