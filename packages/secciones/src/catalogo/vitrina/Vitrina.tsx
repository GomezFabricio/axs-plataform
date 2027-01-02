"use client";

import { anclaDe, MARCADOR_DE_LA_CANTIDAD, type GrupoDeFiltro } from "@axs/cms-client/claves";
import type { Ajustes, Producto, SeccionDeCatalogo } from "@axs/cms-client";
import { useContext, useEffect, useId, useMemo, useRef, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { Icono } from "../../basicos/Icono";
import { ContextoDeMovimiento } from "../../movimiento/seMueve";
import { seMueveSegun } from "../../movimiento/seMueveSegun";
import { etiquetaDelGrupo } from "../catalogo/Filtros";
import { PieDelCatalogo, filtrosDe, useCatalogo, type Filtro, type GrupoConOpciones } from "../catalogo/partes";
import { EstiloDelCatalogo } from "../catalogo/piezas";
import { usarFichaPorDireccion } from "./direccion";
import { FichaDeVitrina } from "./FichaDeVitrina";
import { ESTILO_DE_LA_FICHA_DE_LA_VITRINA } from "./ficha.css";
import { TarjetaDeVitrina } from "./TarjetaDeVitrina";
import { ESTILO_DE_LA_VITRINA } from "./vitrina.css";

/**
 * El catálogo en la variante «vitrina» (DP1 y tarea 10 del rediseño de los sitios, la sección «Los perfumes» de la maqueta aprobada
 * `direccion-a-v5.html`, familia `productos`). Sirve a cualquier perfumería a medida; hoy la ofrece el molde de decants.
 *
 * - **El encabezado**: el título y la bajada. El número de botella no se dibuja en ningún lugar de la vitrina (D29 del rediseño de los
 *   sitios): no prueba nada, porque un decant podría llevar la etiqueta sin que fuera cierto.
 * - **Los filtros**, como fichas: «Todos» y un grupo por fila con su nombre a la vista, que es también el que lo nombra para el lector
 *   (`etiquetasDeLosFiltros` de la sección, como en la grilla: «Marca» en un comercio). Los grupos y sus valores son los de
 *   `filtrosDe`; se combinan como en la grilla
 *   (`useCatalogo`): un valor por grupo, tocar el elegido lo suelta y «Todos» suelta todo. El contador dice cuántos se ven
 *   (`textoDelContador`) en una región viva que el lector anuncia al filtrar; sin resultados, dice el texto de «Sin resultados».
 * - **La grilla**, con una tarjeta por perfume (`TarjetaDeVitrina`): el servidor dibuja los primeros 12 con sus fotos, nombres, notas y
 *   precios, y «Ver más» suma de a 12, como la grilla. Cada tarjeta es el enlace a `<prefijo><ancla>`, a su ficha: el prefijo es el
 *   de la sección (`prefijoDeLaFicha`, `#perfume/` en perfumes y decants y `#producto/` en un comercio).
 * - **La celda de ayuda**, al final de la grilla, si la sección la trae: el título, el texto y el botón de la acción de la sección (el
 *   de WhatsApp lleva su logo, `soloWhatsApp`).
 *
 * - **La ficha de cada perfume** (`FichaDeVitrina`, tarea 11), con dirección (DP9): sin JavaScript, el servidor deja todas al final de
 *   la sección (`FichaSinJavaScript`, escondidas por la hoja) y `:target` muestra la de la dirección encima de la página, con un enlace
 *   de cerrar que vuelve a la sección. Con JavaScript, la sección se marca (`data-con-js`, así la regla de `:target` deja de valer) y la
 *   ficha es un `<dialog>` modal (`DialogoDeLaFicha`) que abren la tarjeta, la dirección al entrar y cada `hashchange` (el «Ver la ficha»
 *   de la pasarela de giros, DP15): `usarFichaPorDireccion` es dueño de cuál está abierta, de la dirección y del foco (L3).
 *
 * El contenido mide 1232 px, el contenedor de 1360 de la maqueta menos sus márgenes: así su borde cae donde caen la cabecera y las
 * secciones de lujo de la página (no en los 1160 de las demás secciones de catálogo). Nada de lo que se ve espera a JavaScript: la
 * entrada de las tarjetas es una línea de tiempo de scroll que solo corre con movimiento (`data-se-mueve`, que el servidor no pone con
 * `sin-animacion`).
 */
export function Vitrina({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeCatalogo>): ReactNode {
  const filtros = filtrosDe(seccion);
  const catalogo = useCatalogo(seccion.productos, filtros?.map(({ grupo }) => grupo) ?? []);
  const conEstiloQueSeMueve = seMueveSegun(useContext(ContextoDeMovimiento), false);
  const prefijo = useId();
  const anclas = useMemo(() => new Map(seccion.productos.map((producto) => [producto.id, producto.ancla])), [seccion.productos]);
  const ficha = usarFichaPorDireccion(anclas, seccion.prefijoDeLaFicha);
  const conJavaScript = useSyncExternalStore(sinSuscripcion, enElNavegador, enElServidor);
  if (seccion.productos.length === 0) return null;
  const abierto = ficha.abierta === null ? null : (seccion.productos.find((producto) => producto.id === ficha.abierta) ?? null);

  return (
    <section
      id={anclaDe(seccion.tipo)}
      className="vitrina"
      data-vitrina=""
      {...(conEstiloQueSeMueve ? { "data-se-mueve": "" } : {})}
      {...(conJavaScript ? { "data-con-js": "" } : {})}
      style={{ fontFamily: "var(--fuente-texto)" }}
    >
      <EstiloDelCatalogo />
      <style href="axs-vitrina" precedence="default">
        {ESTILO_DE_LA_VITRINA}
      </style>
      <style href="axs-vitrina-ficha" precedence="default">
        {ESTILO_DE_LA_FICHA_DE_LA_VITRINA}
      </style>
      <div style={{ maxWidth: 1232, margin: "0 auto" }}>
        <header className="vitrina-cabeza">
          <div>
            <h2 className="vitrina-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
              {seccion.titulo}
            </h2>
            {seccion.bajada === null ? null : <p className="vitrina-bajada">{seccion.bajada}</p>}
          </div>
        </header>
        {filtros === null ? null : (
          <FiltrosDeLaVitrina
            grupos={filtros}
            etiquetas={seccion.etiquetasDeLosFiltros}
            filtro={catalogo.filtro}
            todos={seccion.textos.todos}
            contador={textoDelContador(seccion.textos, catalogo.total)}
            prefijo={prefijo}
            alElegir={catalogo.elegir}
            alSoltar={catalogo.soltar}
          />
        )}
        <ul ref={catalogo.lista as RefObject<HTMLUListElement>} className="vitrina-grilla" data-grilla="">
          {catalogo.visibles.map((producto) => (
            <li key={producto.id} data-producto={producto.id}>
              <TarjetaDeVitrina
                producto={producto}
                prefijo={prefijo}
                prefijoDeLaFicha={seccion.prefijoDeLaFicha}
                verLaFicha={seccion.textos.verLaFicha}
                textosDePrecios={ajustes.textosDePrecios}
                textosDeFotos={ajustes.textosDeFotos}
                alAbrir={() => ficha.abrir(producto.id)}
              />
            </li>
          ))}
          {seccion.ayuda === null ? null : <CeldaDeAyuda ayuda={seccion.ayuda} accion={seccion.accion} ajustes={ajustes} />}
        </ul>
        {/* Sin resultados lo dice el contador; acá queda solo «Ver más». */}
        <PieDelCatalogo hayMas={catalogo.hayMas} sinResultados={false} textos={seccion.textos} alVerMas={catalogo.verMas} />
      </div>
      {seccion.productos.map((producto) => (
        <FichaSinJavaScript key={producto.id} producto={producto} seccion={seccion} ajustes={ajustes} prefijo={prefijo} />
      ))}
      <DialogoDeLaFicha producto={abierto} seccion={seccion} ajustes={ajustes} prefijo={prefijo} alCerrar={ficha.cerrar} />
    </section>
  );
}

/** Si la página tiene JavaScript: falso en el servidor y al hidratar, verdadero después (así la hidratación coincide). */
function sinSuscripcion(): () => void {
  return () => {};
}
function enElNavegador(): boolean {
  return true;
}
function enElServidor(): boolean {
  return false;
}

/**
 * La ficha de un perfume para quien no tiene JavaScript (DP9): un `<article>` con la dirección de la ficha como id
 * (`perfume/<ancla>`, o `producto/<ancla>` en un comercio: el prefijo de la sección sin el `#`), escondido por la hoja hasta que la
 * dirección lo nombra (`:target`), y entonces encima de la página con la caja
 * de la ficha y un enlace de cerrar a la sección. Sus fotos van en diferido: escondida, no se baja. Con JavaScript queda en la página
 * sin verse (la sección marca `data-con-js`) y la ficha es el `<dialog>`.
 */
function FichaSinJavaScript({ producto, seccion, ajustes, prefijo }: { producto: Producto; seccion: SeccionDeCatalogo; ajustes: Ajustes; prefijo: string }): ReactNode {
  const id = `${prefijo}-${producto.id}-ficha`;
  return (
    <article id={`${seccion.prefijoDeLaFicha.slice(1)}${producto.ancla}`} className="vitrina-ficha-sin-js" data-ficha-sin-js="" aria-labelledby={`${id}-nombre`}>
      <div className="vitrina-ficha-caja">
        <a className="vitrina-ficha-cerrar" data-cerrar="" href={`#${anclaDe(seccion.tipo)}`} aria-label={seccion.textos.cerrar}>
          <Icono nombre="x" peso="regular" size={20} color="currentColor" />
        </a>
        <div className="vitrina-ficha-panel">
          <FichaDeVitrina producto={producto} seccion={seccion} ajustes={ajustes} id={id} interactiva={false} carga="lazy" />
        </div>
      </div>
    </article>
  );
}

/** Cuánto espera la salida de la ficha a sus animaciones antes de cerrarla igual (dura 220 ms; el tope es por si una no termina). */
export const TOPE_DE_LA_SALIDA = 400;

/**
 * Las animaciones de salida de la ficha: las del `<dialog>` y de su fondo (`::backdrop`), no las de adentro (una foto que todavía está
 * entrando no hace esperar). Espera a que terminen, o hasta `TOPE_DE_LA_SALIDA`.
 */
async function terminarLaSalida(dialogo: HTMLDialogElement): Promise<void> {
  if (typeof dialogo.getAnimations !== "function") return;
  const salida = dialogo
    .getAnimations({ subtree: true })
    .filter((animacion) => animacion.playState === "running" && (animacion.effect as KeyframeEffect | null)?.target === dialogo);
  if (salida.length === 0) return;
  await Promise.race([Promise.allSettled(salida.map((animacion) => animacion.finished)), new Promise((listo) => setTimeout(listo, TOPE_DE_LA_SALIDA))]);
}

/**
 * La ficha con JavaScript (DP9 y la guía `dialog` de modern-web-guidance): un `<dialog>` nativo abierto con `showModal()`, nombrado por
 * el nombre del perfume, con el botón de cerrar primero (es lo que enfoca el navegador al abrirla) y quieto arriba mientras se recorre
 * el panel. Se abre cuando `producto` deja de ser nulo, y cada perfume que muestra empieza arriba del panel. Es fijo en la pantalla:
 * abrirlo no mueve la página de atrás.
 *
 * **Cerrar** con el botón, tocando el fondo o con Escape (el evento `cancel`, que se cancela para pasar por el mismo camino) marca
 * `data-cerrando`, espera la salida (`terminarLaSalida`, con su tope), cierra el `<dialog>` y avisa `alCerrar` (que limpia la dirección
 * y devuelve el foco). Si el `<dialog>` se cierra por su cuenta (un segundo Escape que el navegador no deja cancelar) también avisa.
 * Cuando `producto` vuelve a nulo sin pasar por acá (el botón de atrás), se cierra sin salida. La rueda mueve la ficha y no la página
 * (`data-lenis-prevent`).
 */
function DialogoDeLaFicha({
  producto,
  seccion,
  ajustes,
  prefijo,
  alCerrar,
}: {
  producto: Producto | null;
  seccion: SeccionDeCatalogo;
  ajustes: Ajustes;
  prefijo: string;
  alCerrar: () => void;
}): ReactNode {
  const dialogo = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cerrando = useRef(false);
  const id = `${prefijo}-dialogo`;

  const abiertoId = producto?.id ?? null;
  useEffect(() => {
    const elemento = dialogo.current;
    if (elemento === null) return;
    if (abiertoId !== null) {
      if (!elemento.open) elemento.showModal();
      // Cada perfume empieza arriba de su ficha, también al pasar de uno a otro con la ficha abierta (m2 de la revisión).
      if (panel.current !== null) panel.current.scrollTop = 0;
    } else if (elemento.open) {
      cerrando.current = false;
      elemento.removeAttribute("data-cerrando");
      elemento.close();
    }
  }, [abiertoId]);

  async function pedirElCierre() {
    const elemento = dialogo.current;
    if (elemento === null || !elemento.open || cerrando.current) return;
    cerrando.current = true;
    elemento.setAttribute("data-cerrando", "");
    await terminarLaSalida(elemento);
    if (!cerrando.current) return;
    cerrando.current = false;
    elemento.removeAttribute("data-cerrando");
    elemento.close();
    alCerrar();
  }

  return (
    <dialog
      ref={dialogo}
      className="vitrina-dialogo vitrina-ficha-caja"
      {...(producto === null ? {} : { "aria-labelledby": `${id}-nombre` })}
      data-lenis-prevent=""
      onCancel={(evento) => {
        evento.preventDefault();
        void pedirElCierre();
      }}
      onClose={() => {
        if (!cerrando.current) alCerrar();
      }}
      onClick={(evento) => {
        // El fondo es el mismo `<dialog>`: lo de adentro es su contenido, que lo llena entero.
        if (evento.target === evento.currentTarget) void pedirElCierre();
      }}
    >
      {producto === null ? null : (
        <>
          <button type="button" className="vitrina-ficha-cerrar" data-cerrar="" aria-label={seccion.textos.cerrar} onClick={() => void pedirElCierre()}>
            <Icono nombre="x" peso="regular" size={20} color="currentColor" />
          </button>
          <div ref={panel} className="vitrina-ficha-panel">
            <FichaDeVitrina key={producto.id} producto={producto} seccion={seccion} ajustes={ajustes} id={id} interactiva />
          </div>
        </>
      )}
    </dialog>
  );
}

/**
 * Lo que dice el contador: cuántos pasan el filtro, en el texto del CMS con la cantidad en `{n}` («Se ven 9 perfumes»); con uno solo, el
 * singular (`contadorDeUno`, que también puede llevar `{n}`); con ninguno, el texto de «Sin resultados». Ningún texto lo escribe el componente: solo la cifra.
 */
export function textoDelContador(textos: Pick<SeccionDeCatalogo["textos"], "contador" | "contadorDeUno" | "sinResultados">, total: number): string {
  if (total === 0) return textos.sinResultados;
  if (total === 1) return textos.contadorDeUno.replaceAll(MARCADOR_DE_LA_CANTIDAD, "1");
  return textos.contador.replaceAll(MARCADOR_DE_LA_CANTIDAD, String(total));
}

/**
 * Los filtros de la vitrina: «Todos» y, debajo uno del otro, los grupos que la sección ofrece, cada uno con su nombre y sus valores como
 * fichas, y abajo a la derecha el contador. La elegida lo dice `aria-pressed`. Se ven sin JavaScript (filtran recién al hidratar).
 *
 * El contador es una sola región viva (`role="status"`, `aria-live="polite"`), que está en el HTML del servidor con su texto y no se
 * vuelve a montar: al filtrar cambia su texto y el lector lo anuncia (WCAG 4.1.3, I2 de la revisión); al abrir la página no anuncia nada,
 * porque nada cambia al hidratar. Sin resultados dice el texto de «Sin resultados» en el mismo lugar. Sin filtros no hay contador: nada
 * puede cambiar lo que se ve.
 */
function FiltrosDeLaVitrina({
  grupos,
  etiquetas,
  filtro,
  todos,
  contador,
  prefijo,
  alElegir,
  alSoltar,
}: {
  grupos: readonly GrupoConOpciones[];
  etiquetas: SeccionDeCatalogo["etiquetasDeLosFiltros"];
  filtro: Filtro;
  todos: string;
  contador: string;
  prefijo: string;
  alElegir: (grupo: GrupoDeFiltro, clave: string) => void;
  alSoltar: () => void;
}): ReactNode {
  const sinFiltro = grupos.every(({ grupo }) => filtro[grupo] === undefined);
  return (
    <div className="vitrina-filtros" data-filtros="">
      <Ficha elegida={sinFiltro} alTocar={alSoltar}>
        {todos}
      </Ficha>
      <div className="vitrina-grupos">
        {grupos.map(({ grupo, opciones }) => {
          const nombre = `${prefijo}-filtro-${grupo}`;
          return (
            <div key={grupo} className="vitrina-grupo" role="group" aria-labelledby={nombre}>
              <span id={nombre} className="vitrina-grupo-nombre">
                {etiquetaDelGrupo(etiquetas, grupo)}
              </span>
              {opciones.map((opcion) => (
                <Ficha key={opcion.clave} elegida={filtro[grupo] === opcion.clave} alTocar={() => alElegir(grupo, opcion.clave)}>
                  {opcion.etiqueta}
                </Ficha>
              ))}
            </div>
          );
        })}
      </div>
      <p className="vitrina-contador" data-contador="" role="status" aria-live="polite">
        {contador}
      </p>
    </div>
  );
}

function Ficha({ elegida, alTocar, children }: { elegida: boolean; alTocar: () => void; children: ReactNode }): ReactNode {
  return (
    <button type="button" className="vitrina-ficha" aria-pressed={elegida} onClick={alTocar}>
      {children}
    </button>
  );
}

/** «¿No sabés por cuál empezar?»: la última celda de la grilla, con el botón de la acción de la sección. */
function CeldaDeAyuda({ ayuda, accion, ajustes }: { ayuda: NonNullable<SeccionDeCatalogo["ayuda"]>; accion: SeccionDeCatalogo["accion"]; ajustes: Ajustes }): ReactNode {
  return (
    <li className="vitrina-ayuda" data-ayuda="">
      <p className="vitrina-ayuda-titulo" style={{ fontFamily: "var(--fuente-titulos)" }}>
        {ayuda.titulo}
      </p>
      <p className="vitrina-ayuda-texto">{ayuda.texto}</p>
      <div className="vitrina-ayuda-boton">
        <BotonDeAccion boton={{ texto: ayuda.boton, accion }} ajustes={ajustes} variante="secundario" icono="soloWhatsApp" />
      </div>
    </li>
  );
}
