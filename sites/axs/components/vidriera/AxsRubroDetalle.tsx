import { anclaDe } from "@axs/cms-client/claves";
import type { Ejemplo, RubroDeAxs, SeccionDeAxsRubros } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import type { OpcionesDeLaVidriera } from "@/lib/contenido";
import { completarMarcas } from "@/lib/marcas";
import { PEDIDOS_DE_LA_VIDRIERA, type TextoDelGenerico } from "@/lib/paginas";
import { losCasosDe, rubrosQueSeOfrecen, sinLosCasos } from "@/lib/rubros";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, CABEZA_DE_PAGINA, COLUMNA_ANCHA_A_LA_DERECHA, COLUMNA_ANGOSTA_A_LA_IZQUIERDA, CONTENEDOR, ENTRADA, GRILLA, GRUPO_DE_BOTONES, REVELAR, TITULO_DE_PAGINA } from "./clases";
import { CasosDeUnRubro } from "./CasosDeUnRubro";
import { Ejemplos } from "./Ejemplos";
import { MuestrarioDePaletas } from "./MuestrarioDePaletas";

/**
 * La sección de los rubros entera, variante `filas` (secciones 5, 6 y 8.2 del diseño, D63): el detalle de cada rubro que se ofrece, uno
 * debajo del otro. La página `/rubros/<ruta>` la dibuja con su rubro solo; la vista previa del panel (tarea 13), con todos.
 *
 * El detalle de un rubro: su nombre (el `h1` de la página) y su frase; la captura grande con el muestrario de paletas, que es la imagen
 * principal de la página (se pide primero y se ve sin entrada, como la portada del inicio); y, sobre `--fondo-alterno` (nunca el acento,
 * D38), cuántas secciones trae (`{lugares}`, el parámetro del armado, como título de la columna, D101), lo que trae, los botones al alta y
 * los ejemplos.
 *
 * Los botones: el genérico con ese rubro, con su texto o, con el alta sola cerrada, el de la portada (D37), y el secundario al a medida,
 * sin rubro (el alta del 6 usa el rubro solo con el genérico). Qué rubros y con qué botones lo decide `rubrosQueSeOfrecen` (D21, D45): sin
 * ningún rubro abierto la página da 404, y la vista previa los muestra sin el botón del genérico.
 *
 * Los casos (molde de comercios, 5.7): un rubro de la lista que es un caso de otro de la lista no se dibuja aparte; va como un renglón del
 * bloque de casos, debajo de los ejemplos de su rubro (`CasosDeUnRubro`). La página de un rubro recibe el suyo y sus casos.
 */
export function AxsRubroDetalle({
  seccion,
  opciones,
  textoDelGenerico,
}: PropiedadesDeSeccion<SeccionDeAxsRubros> & { opciones: OpcionesDeLaVidriera | null; textoDelGenerico: TextoDelGenerico }) {
  const ofrecidos = rubrosQueSeOfrecen({ secciones: [seccion] }, opciones);
  return (
    <section id={anclaDe(seccion.tipo)}>
      {sinLosCasos(ofrecidos).map(({ rubro, conPagina }) => (
        <DetalleDeUnRubro
          key={rubro.rubro}
          rubro={rubro}
          casos={losCasosDe(ofrecidos, rubro.rubro)}
          leyenda={seccion.textoDeLasPaletas}
          boton={conPagina ? textoDelGenerico(rubro.textoDelBoton) : null}
        />
      ))}
    </section>
  );
}

function DetalleDeUnRubro({ rubro, casos, leyenda, boton }: { rubro: RubroDeAxs; casos: readonly RubroDeAxs[]; leyenda: string; boton: string | null }) {
  const titulo = `rubro-${rubro.rubro}`;
  // Cada aclaración una sola vez, junto a la captura que explica (D101): la de un ejemplo que repite la captura de una muestra va debajo
  // del muestrario, donde se ve primero; la de un ejemplo que es otro sitio, debajo de su captura. Nada se esconde.
  const fotosDeLasMuestras = new Set(rubro.muestras.flatMap((muestra) => (muestra.imagen === null ? [] : [muestra.imagen.url])));
  const repiteUnaMuestra = (ejemplo: Ejemplo) => ejemplo.imagen !== null && fotosDeLasMuestras.has(ejemplo.imagen.url);
  const aclaraciones = rubro.ejemplos.flatMap((ejemplo) => (ejemplo.inventado && ejemplo.aclaracion && repiteUnaMuestra(ejemplo) ? [ejemplo.aclaracion] : []));
  return (
    <article aria-labelledby={titulo}>
      <div className={`${CONTENEDOR} ${CABEZA_DE_PAGINA} pb-[clamp(28px,3.5vw,48px)]`}>
        <h1 id={titulo} className={TITULO_DE_PAGINA}>
          {rubro.nombre}
        </h1>
        <p className="mt-5 mb-0 max-w-[54ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-relaxed text-pretty text-[var(--texto-secundario)]">{rubro.frase}</p>
      </div>
      <div className={`${CONTENEDOR} pb-[clamp(48px,5vw,80px)]`}>
        <MuestrarioDePaletas
          nombre={`muestra-${rubro.rubro}`}
          leyenda={leyenda}
          muestras={rubro.muestras}
          aclaraciones={aclaraciones}
          tamano="(max-width: 1440px) 92vw, 1328px"
          principal
        />
      </div>
      <div className={`bg-[var(--fondo-alterno)] ${AIRE_DE_SECCION}`}>
        <Reveal className={`${REVELAR} ${CONTENEDOR} ${GRILLA} items-start`} {...ENTRADA}>
          <div className={COLUMNA_ANGOSTA_A_LA_IZQUIERDA}>
            {/* El título de la columna es el texto de los lugares (D101): sin él, la lista arrancaba suelta, como caída de otra sección. */}
            <h2 className="m-0 max-w-[24ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,2.2vw,2rem)] leading-[1.15] font-bold tracking-[-0.02em] text-balance text-[var(--texto)]">
              {completarMarcas(rubro.textoDeLugares, { lugares: String(rubro.lugares) })}
            </h2>
            <ul className="m-0 mt-5 grid list-none gap-2.5 p-0">
              {rubro.loQueTrae.map((cosa) => (
                <li key={cosa} className="grid grid-cols-[22px_1fr] items-baseline gap-2 text-[var(--texto-secundario)]">
                  <i aria-hidden="true" className="ph-light ph-check translate-y-0.5 text-base text-[var(--texto-tenue)]" />
                  <span>{cosa}</span>
                </li>
              ))}
            </ul>
            <div className={`${GRUPO_DE_BOTONES} mt-[30px]`}>
              {boton === null ? null : <BotonAlAlta texto={boton} pedido={PEDIDOS_DE_LA_VIDRIERA.porRubro[rubro.rubro]} />}
              <BotonAlAlta texto={rubro.textoDelBotonAMedida} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} variante="secundario" />
            </div>
          </div>
          <div className={COLUMNA_ANCHA_A_LA_DERECHA}>
            <Ejemplos ejemplos={rubro.ejemplos} aclaracionAlLado={repiteUnaMuestra} />
          </div>
        </Reveal>
      </div>
      {casos.length === 0 ? null : <CasosDeUnRubro casos={casos} />}
    </article>
  );
}
