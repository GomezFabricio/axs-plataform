import { anclaDe } from "@axs/cms-client/claves";
import type { RubroDeAxs, SeccionDeAxsRubros } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { completarMarcas } from "@/lib/marcas";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { rubrosDelInicio, rutaDelRubro } from "@/lib/rubros";
import { BotonAlAlta } from "./BotonAlAlta";
import {
  AIRE_DE_SECCION,
  COLUMNA_ANCHA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  CONTENEDOR,
  DEBAJO_DE_LA_INTRO,
  ENTRADA,
  GRILLA,
  INTRO_DE_SECCION,
  REVELAR,
  TITULO_DE_SECCION,
} from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { MuestrarioDePaletas } from "./MuestrarioDePaletas";

/**
 * Los rubros en el inicio, variante `filas` (secciones 8.2 y 5, D63): una fila por rubro, que alterna la captura a 7 columnas de la grilla
 * de 12 y el texto a 4 (D102). La captura es el muestrario de paletas del rubro; el texto, su nombre, su frase, cuántas secciones trae (`{lugares}`, el parámetro
 * del armado), lo que trae, el botón al alta con ese rubro y el enlace a su página. Va sobre `--fondo-alterno`, nunca sobre el acento
 * (D38).
 *
 * Qué rubros y con qué botones lo decide `rubrosDelInicio`, que parte de `rubrosQueSeOfrecen` (D21, D45): sin ningún rubro abierto se
 * muestran todos sin botón ni enlace, porque la sección sigue diciendo qué hace Axs. Un rubro que es un caso de otro que se ofrece con página no
 * va acá: se muestra dentro de la página de ese rubro (molde de comercios, 5.7).
 */
export function AxsRubrosResumen({
  seccion,
  opciones,
  textoDelGenerico,
}: PropiedadesDeSeccion<SeccionDeAxsRubros> & { opciones: OpcionesDeLaVidriera | null; textoDelGenerico: TextoDelGenerico }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="alterno" className={`bg-[var(--fondo-alterno)] ${AIRE_DE_SECCION}`}>
      <div className={CONTENEDOR}>
        <h2 id={`${ancla}-titulo`} className={TITULO_DE_SECCION}>
          {seccion.titulo}
        </h2>
        <p className={INTRO_DE_SECCION}>{seccion.texto}</p>
        {rubrosDelInicio({ secciones: [seccion] }, opciones).map(({ rubro, conPagina }, indice) => (
          <Reveal key={rubro.rubro} className={`${REVELAR} ${indice === 0 ? DEBAJO_DE_LA_INTRO : "mt-[clamp(80px,9vw,128px)]"}`} {...ENTRADA}>
            <FilaDeUnRubro
              rubro={rubro}
              alReves={indice % 2 === 1}
              leyenda={seccion.textoDeLasPaletas}
              boton={conPagina ? textoDelGenerico(rubro.textoDelBoton) : null}
            />
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function FilaDeUnRubro({ rubro, alReves, leyenda, boton }: { rubro: RubroDeAxs; alReves: boolean; leyenda: string; boton: string | null }) {
  const titulo = `rubro-${rubro.rubro}`;
  const aclaraciones = rubro.ejemplos.flatMap((ejemplo) => (ejemplo.inventado && ejemplo.aclaracion ? [ejemplo.aclaracion] : []));
  return (
    <article aria-labelledby={titulo} className={`${GRILLA} items-start`}>
      <div className={alReves ? COLUMNA_ANCHA_A_LA_DERECHA : COLUMNA_ANCHA}>
        <MuestrarioDePaletas nombre={`muestra-${rubro.rubro}`} leyenda={leyenda} muestras={rubro.muestras} aclaraciones={aclaraciones} tamano="(max-width: 1080px) 100vw, 56vw" />
      </div>
      <div className={alReves ? COLUMNA_ANGOSTA_A_LA_IZQUIERDA : COLUMNA_ANGOSTA}>
        <h3 id={titulo} className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.75rem,2.4vw,2.25rem)] leading-[1.05] font-bold tracking-[-0.025em] text-[var(--texto)]">
          {rubro.nombre}
        </h3>
        <p className="mt-3.5 mb-0 text-[1.1875rem] leading-relaxed text-pretty text-[var(--texto-secundario)]">{rubro.frase}</p>
        <p className="mt-[22px] mb-0 border-y border-[var(--borde)] py-3.5 font-semibold text-[var(--texto)]">
          {completarMarcas(rubro.textoDeLugares, { lugares: String(rubro.lugares) })}
        </p>
        <ul className="m-0 mt-5 grid list-none gap-2.5 p-0">
          {rubro.loQueTrae.map((cosa) => (
            <li key={cosa} className="grid grid-cols-[22px_1fr] items-baseline gap-2 text-[var(--texto-secundario)]">
              <i aria-hidden="true" className="ph-light ph-check translate-y-0.5 text-base text-[var(--texto-tenue)]" />
              <span>{cosa}</span>
            </li>
          ))}
        </ul>
        {boton === null ? null : (
          <div className="mt-[30px] flex flex-wrap items-center gap-x-5 gap-y-1.5">
            <BotonAlAlta texto={boton} pedido={PEDIDOS_DE_LA_VIDRIERA.porRubro[rubro.rubro]} />
            <EnlaceConFlecha texto={rubro.textoDelEnlace} href={rutaDelRubro(rubro.rubro)} />
          </div>
        )}
      </div>
    </article>
  );
}
