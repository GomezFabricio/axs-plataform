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
 * El a medida en el inicio, variante `encargo` (sección 8.5, D63): una fila de texto a 4 columnas y ejemplos a 7, en el espejo de la
 * grilla de 12 (D102). El texto dice qué es,
 * el plazo, y lleva al alta del a medida y a su página. Los ejemplos van uno grande y otro chico, cada uno con su nombre debajo y, si es
 * inventado, su aclaración (sección 14: debajo de la captura, nunca encima).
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
        <Reveal className={`${REVELAR} ${COLUMNA_ANCHA_A_LA_DERECHA} grid grid-cols-[minmax(0,5fr)_minmax(0,2fr)] items-start gap-5 max-[760px]:grid-cols-1`} {...ENTRADA}>
          {seccion.ejemplos.map((ejemplo, indice) => (
            <EjemploDelResumen key={indice} ejemplo={ejemplo} chico={indice > 0} />
          ))}
        </Reveal>
      </div>
    </section>
  );
}

function EjemploDelResumen({ ejemplo, chico }: { ejemplo: Ejemplo; chico: boolean }) {
  return (
    <figure className={`m-0 ${chico ? "max-[760px]:w-[62%]" : ""}`}>
      <FotoDeLaVidriera
        medio={ejemplo.imagen}
        sizes={chico ? "(max-width: 760px) 62vw, (max-width: 1080px) 28vw, 17vw" : "(max-width: 760px) 100vw, (max-width: 1080px) 70vw, 43vw"}
        forma={chico ? "vertical" : "paisaje"}
        redondeo={chico ? "rounded-[var(--radio-sm)]" : "rounded-[var(--radio-lg)]"}
      />
      <figcaption className="mt-3 text-[0.9375rem] leading-[1.45] text-[var(--texto-tenue)]">
        <span className="block font-semibold text-[var(--texto)]">{ejemplo.nombre}</span>
        {ejemplo.inventado && ejemplo.aclaracion ? <span className="mt-0.5 block">{ejemplo.aclaracion}</span> : null}
      </figcaption>
    </figure>
  );
}
