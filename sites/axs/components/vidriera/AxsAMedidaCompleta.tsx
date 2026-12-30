import { anclaDe } from "@axs/cms-client/claves";
import type { Ejemplo, PreciosPublicos, PuntoDeAMedida, SeccionDeAxsAMedida, SeccionDeAxsPlanes } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { Reveal } from "@axs/secciones/basicos";
import { PEDIDOS_DE_LA_VIDRIERA } from "@/lib/paginas";
import { textosDePrecioDelPlan } from "@/lib/textosDePrecio";
import { BotonAlAlta } from "./BotonAlAlta";
import { AIRE_DE_SECCION, AIRE_DE_SECCION_ABAJO, CABEZA_DE_PAGINA, COLUMNA_ANCHA, COLUMNA_ANGOSTA, COLUMNAS_DE_LA_GRILLA, CONTENEDOR, DEBAJO_DE_LA_INTRO, ENTRADA, GRILLA, REVELAR, TITULO_DE_PAGINA } from "./clases";
import { EnlaceConFlecha } from "./EnlaceConFlecha";
import { FotoDeLaVidriera } from "./FotoDeLaVidriera";
import { PrecioDelPlan } from "./PrecioDelPlan";

/** Hasta cuántos puntos van en columnas parejas. Con más, cada punto es una fila (D107, como los pasos de D104). */
const MAXIMO_EN_COLUMNAS = 4;

/** El ancho de cada punto en columnas: tres en una fila de tres; dos y cuatro, de a dos por fila (escritos enteros, para Tailwind). */
const ANCHO_DEL_PUNTO: Record<number, string> = { 1: "col-span-full", 2: "col-span-6", 3: "col-span-4", 4: "col-span-6" };

const TITULO_DEL_PUNTO = "m-0 text-[1.1875rem] leading-snug font-[650] tracking-[-0.01em] text-balance text-[var(--texto)]";

const TEXTO_DEL_PUNTO = "m-0 max-w-[48ch] text-pretty text-[var(--texto-secundario)]";

/**
 * El a medida entero, la página `/a-medida` (variante `encargo`, secciones 5, 6, 8.5 y 10 del diseño, la maqueta aprobada de D63): el
 * título de la sección es el `h1` de la página, con su texto; la imagen de la sección, la principal de la página (se pide primero, como la
 * captura grande de un rubro); los ejemplos; los puntos del encargo; y, sobre un filete, el precio con el pago del diseño, el plazo y el
 * botón al alta con `plan=aMedida`, sin rubro.
 *
 * El precio sale de la lista con los textos de `axsPlanes.textos` (`textosDePrecioDelPlan`, D39): «Desde», el mensual y el pago del diseño
 * (`pagoInicialDeContado` con una cuota, `conPagoInicial` con dos o más). Sin precios, o sin el plan en la lista, `textos.sinPrecios` en su
 * lugar y ningún monto; el botón sigue (el alta cotiza con la lista vigente, D7).
 *
 * Todo va sobre la grilla de 12 columnas (D102) y cada fila se arma según la cantidad que deja el panel (D107): dos ejemplos a la misma
 * altura, el grande en la ancha y el chico en la angosta, y uno solo al ancho entero; de 1 a 4 puntos en columnas parejas y con 5, filas
 * completas. La maqueta cierra la página con «Contanos qué vendés.», que no tiene campo (D87 a): no se dibuja, y la página termina con
 * el botón del precio (D107) o, con el lujo a la vista, con `LlamadoDelEncargo` (D108, D114).
 */
export function AxsAMedidaCompleta({
  seccion,
  precios,
  textosDePrecio,
}: PropiedadesDeSeccion<SeccionDeAxsAMedida> & { precios: PreciosPublicos | null; textosDePrecio: SeccionDeAxsPlanes["textos"] }) {
  const ancla = anclaDe(seccion.tipo);
  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={AIRE_DE_SECCION_ABAJO}>
      <div className={`${CONTENEDOR} ${CABEZA_DE_PAGINA} pb-[clamp(28px,3.5vw,48px)]`}>
        <h1 id={`${ancla}-titulo`} className={TITULO_DE_PAGINA}>
          {seccion.titulo}
        </h1>
        <p className="mt-5 mb-0 max-w-[54ch] text-[clamp(1.125rem,1.4vw,1.3rem)] leading-relaxed text-pretty text-[var(--texto-secundario)]">{seccion.texto}</p>
      </div>
      <div className={CONTENEDOR}>
        {/* La imagen principal: en el HTML y sin entrada, porque una entrada atrasaría el LCP (como la portada del inicio, D36). */}
        <FotoDeLaVidriera medio={seccion.imagen} sizes="(max-width: 1440px) 92vw, 1328px" forma="paisaje" principal />
        {seccion.ejemplos.length === 0 ? null : (
          <Reveal className={`${REVELAR} mt-[clamp(48px,5vw,80px)]`} {...ENTRADA}>
            <EjemplosDelEncargo ejemplos={seccion.ejemplos} />
          </Reveal>
        )}
        {seccion.puntos.length === 0 ? null : (
          <Reveal className={`${REVELAR} ${DEBAJO_DE_LA_INTRO}`} {...ENTRADA}>
            <PuntosDelEncargo puntos={seccion.puntos} />
          </Reveal>
        )}
        <div data-precio-del-encargo="" className={`mt-8 border-t border-[var(--texto)] ${GRILLA} items-end`}>
          <div className={COLUMNA_ANCHA}>
            <PrecioDelEncargo precios={precios} textos={textosDePrecio} />
            <p className="mt-6 mb-0 font-semibold text-pretty text-[var(--texto)]">{seccion.plazo}</p>
          </div>
          <div className={COLUMNA_ANGOSTA}>
            <BotonAlAlta texto={seccion.textoDelBoton} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * El llamado que cierra la página cuando el lujo se ve (D108): el botón al alta del a medida otra vez, con el mismo texto del CMS, como en la
 * maqueta aprobada, que lo repite después del lujo. Sin él, lo último que se podía tocar era el enlace a la demo, en otro dominio, y el
 * botón quedaba a mitad de página. Sin el lujo no se dibuja: el botón del precio ya es lo último de la página y no se repite dos veces
 * seguidas.
 *
 * El cierre de la maqueta («Contanos qué vendés.») no tiene campo (D87 a, D107 b), y un botón solo en una franja de 300 px se leía como algo
 * que se cayó (D114). Se arma como el cierre del inicio, sobre la grilla: a la izquierda, en la columna ancha, el plazo del a medida (la
 * promesa con que cierra el encargo, del CMS), y el botón en la columna angosta de la derecha, la misma línea del botón del precio. Ningún
 * texto escrito.
 */
export function LlamadoDelEncargo({ seccion }: { seccion: Pick<SeccionDeAxsAMedida, "plazo" | "textoDelBoton"> }) {
  return (
    <div data-llamado-del-encargo="" data-fondo="base" className={AIRE_DE_SECCION}>
      <div className={`${CONTENEDOR} ${GRILLA} items-center`}>
        <p
          data-frase-del-llamado=""
          className={`${COLUMNA_ANCHA} m-0 max-w-[30ch] font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,2.4vw,2.125rem)] leading-[1.15] font-bold tracking-[-0.025em] text-balance text-[var(--texto)]`}
        >
          {seccion.plazo}
        </p>
        <div className={COLUMNA_ANGOSTA}>
          <BotonAlAlta texto={seccion.textoDelBoton} pedido={PEDIDOS_DE_LA_VIDRIERA.aMedida} />
        </div>
      </div>
    </div>
  );
}

/** El precio del plan a medida de la lista, sin su anual (en esta página va más callado, como en la maqueta), o `sinPrecios`. */
function PrecioDelEncargo({ precios, textos }: { precios: PreciosPublicos | null; textos: SeccionDeAxsPlanes["textos"] }) {
  const plan = precios?.planes.find(({ clave }) => clave === PEDIDOS_DE_LA_VIDRIERA.aMedida.plan);
  if (precios === null || plan === undefined) return <p className="mt-7 mb-0 max-w-[56ch] text-pretty text-[var(--texto)]">{textos.sinPrecios}</p>;
  return <PrecioDelPlan textos={textosDePrecioDelPlan(plan, textos, precios.descuentoAnual)} porMes={textos.porMes} destacado conAnual={false} />;
}

/**
 * Los ejemplos del encargo (sección 14, D98): con dos, las figuras comparten las dos filas de la grilla (`subgrid`), la de las capturas y
 * la de las leyendas: el grande da el alto con una proporción apaisada y el chico lo llena, recortado desde arriba (se ve la cabecera y la foto del
 * sitio en el celular), así las dos capturas terminan juntas y las leyendas quedan en una línea. Uno solo ocupa el ancho entero, recortado
 * a una proporción apaisada. Hasta 760 px, uno debajo del otro, con la misma proporción apaisada.
 */
function EjemplosDelEncargo({ ejemplos }: { ejemplos: readonly Ejemplo[] }) {
  const solo = ejemplos.length === 1;
  return (
    <div data-ejemplos-del-encargo="" className={`${COLUMNAS_DE_LA_GRILLA} grid-rows-[auto_auto] gap-y-3 max-[760px]:gap-y-8`}>
      {ejemplos.map((ejemplo, indice) => (
        <EjemploDelEncargo key={indice} ejemplo={ejemplo} lugar={solo ? "solo" : indice === 0 ? "grande" : "chico"} />
      ))}
    </div>
  );
}

/** Dónde va cada ejemplo en la grilla: la ancha y la angosta de la fila (las dos van juntas hasta 760 px), o el ancho entero. */
const LUGAR_DEL_EJEMPLO = {
  grande: "col-span-7 max-[760px]:col-span-full",
  chico: "col-start-9 col-span-4 max-[760px]:col-span-full max-[760px]:col-start-1",
  solo: "col-span-full",
} as const;

function EjemploDelEncargo({ ejemplo, lugar }: { ejemplo: Ejemplo; lugar: keyof typeof LUGAR_DEL_EJEMPLO }) {
  // El grande (o el único) da el alto con una proporción apaisada fija, la de las capturas de 1440; el chico lo llena (D98).
  const recorte = lugar === "chico" ? { marco: "h-full max-[760px]:h-auto max-[760px]:aspect-[16/10]", foco: "object-top" } : { marco: "aspect-[16/10]", foco: "object-left-top" };
  return (
    <figure className={`${LUGAR_DEL_EJEMPLO[lugar]} row-span-2 m-0 grid grid-rows-subgrid max-[760px]:block`}>
      <FotoDeLaVidriera
        medio={ejemplo.imagen}
        sizes={lugar === "chico" ? "(max-width: 760px) 100vw, 30vw" : lugar === "grande" ? "(max-width: 760px) 100vw, 56vw" : "(max-width: 1440px) 92vw, 1328px"}
        forma={lugar === "chico" ? "vertical" : "paisaje"}
        redondeo={lugar === "chico" ? "rounded-[var(--radio-sm)]" : "rounded-[var(--radio-lg)]"}
        recorte={recorte}
      />
      <figcaption className="text-[0.9375rem] leading-[1.45] text-pretty text-[var(--texto-tenue)] max-[760px]:mt-3">
        <span className="block font-semibold text-[var(--texto)]">{ejemplo.nombre}</span>
        {ejemplo.inventado && ejemplo.aclaracion ? <span className="mt-0.5 block">{ejemplo.aclaracion}</span> : null}
        {ejemplo.enlace === null ? null : (
          <span className="mt-1 block">
            <EnlaceConFlecha texto={ejemplo.enlace.texto} href={ejemplo.enlace.url} prefetch={false} />
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/**
 * Los puntos del encargo: una lista con un filete arriba de todo y uno debajo de cada punto, como en la maqueta. De 1 a 4, columnas
 * parejas (tres en una fila de tres; dos y cuatro, de a dos), así ninguna fila queda a medias; con 5, cada punto es una fila completa con
 * el título en la ancha y el texto en la angosta, como los pasos de D104. Hasta 760 px, uno debajo del otro.
 */
function PuntosDelEncargo({ puntos }: { puntos: readonly PuntoDeAMedida[] }) {
  const enColumnas = puntos.length <= MAXIMO_EN_COLUMNAS;
  return (
    <ul data-puntos="" data-disposicion={enColumnas ? "columnas" : "filas"} className={`${COLUMNAS_DE_LA_GRILLA} m-0 list-none border-t border-[var(--borde)] p-0`}>
      {puntos.map((punto, indice) =>
        enColumnas ? (
          <li key={indice} className={`${ANCHO_DEL_PUNTO[puntos.length]} border-b border-[var(--borde)] py-6 max-[760px]:col-span-full`}>
            <h2 className={TITULO_DEL_PUNTO}>{punto.titulo}</h2>
            <p className={`${TEXTO_DEL_PUNTO} mt-1.5`}>{punto.texto}</p>
          </li>
        ) : (
          <li key={indice} className="col-span-full grid grid-cols-subgrid border-b border-[var(--borde)] py-6">
            <h2 className={`${TITULO_DEL_PUNTO} ${COLUMNA_ANCHA}`}>{punto.titulo}</h2>
            <p className={`${TEXTO_DEL_PUNTO} ${COLUMNA_ANGOSTA} max-[1080px]:mt-1.5`}>{punto.texto}</p>
          </li>
        ),
      )}
    </ul>
  );
}
