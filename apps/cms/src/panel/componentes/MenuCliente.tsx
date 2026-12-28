"use client";

import { toast } from "@payloadcms/ui";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Comando } from "../buscador";
import type { DatosDelMenu } from "../datos/menu";
import type { Espacio } from "../eleccionDelEspacio";
import {
  altoDeLaBarraDelMenu,
  altoDeLosDatosDelDocumento,
  idDelItemActual,
  VARIABLE_DEL_ALTO_DE_LA_BARRA,
  VARIABLE_DEL_ALTO_DE_LOS_DATOS,
  type ItemDelMenu,
} from "../menu";
import { cambiarDeEspacio, CLAVE_DE_PREFERENCIA_DEL_MENU, guardarPreferencia } from "../preferencias";
import { esMac } from "../teclado";
import { TEXTOS_DEL_PANEL } from "../textos";
import { Buscador, plataformaDelNavegador } from "./Buscador";
import { CuentaDelMenu } from "./CuentaDelMenu";
import { SelectorDeEspacio } from "./SelectorDeEspacio";

const TEXTOS = TEXTOS_DEL_PANEL.axs.menu;

/** Cuánto se espera, tras cambiar de ruta, a que Payload dibuje la fila de datos de la barra de guardar (ms). */
const ESPERA_DE_LA_FILA_DE_DATOS = 3000;

/** La plataforma del navegador no cambia mientras la página está abierta: no hay nada a qué suscribirse. */
function sinSuscripcion(): () => void {
  return () => undefined;
}

/** Los ítems seguidos que comparten grupo van juntos («Accesos»); los que no tienen grupo, sueltos. */
function enGrupos(items: readonly ItemDelMenu[]): { grupo: string | null; items: ItemDelMenu[] }[] {
  const grupos: { grupo: string | null; items: ItemDelMenu[] }[] = [];
  for (const item of items) {
    const ultimo = grupos.at(-1);
    if (ultimo && item.grupo !== null && ultimo.grupo === item.grupo) ultimo.items.push(item);
    else grupos.push({ grupo: item.grupo, items: [item] });
  }
  return grupos;
}

/** Un ítem del menú. El actual lleva `aria-current` y el ícono relleno: se distingue por la forma, no solo por el color. */
function Item({ item, actual }: { item: ItemDelMenu; actual: boolean }): React.ReactElement {
  const icono = <i className={`ph ${actual ? "ph-fill " : ""}ph-${item.icono}`} aria-hidden="true" />;
  if (item.externo) {
    return (
      <a className="axs-menu__item axs-menu__item--externo" href={item.ruta} target="_blank" rel="noopener noreferrer" title={item.etiqueta}>
        {icono}
        <span className="axs-menu__etiqueta">
          {item.etiqueta}
          <span className="axs-solo-lectores"> {TEXTOS.otraPestana}</span>
        </span>
        <i className="ph ph-arrow-up-right axs-menu__salida" aria-hidden="true" />
      </a>
    );
  }
  return (
    <Link className="axs-menu__item" href={item.ruta} aria-current={actual ? "page" : undefined} title={item.etiqueta}>
      {icono}
      <span className="axs-menu__etiqueta">{item.etiqueta}</span>
      {item.contador === undefined ? null : (
        <span className="axs-menu__contador">
          <span aria-hidden="true">{item.contador}</span>
          <span className="axs-solo-lectores">{TEXTOS.abiertas.replace("{{cantidad}}", String(item.contador))}</span>
        </span>
      )}
    </Link>
  );
}

/**
 * El menú lateral del panel (reemplaza al `Nav` de Payload): el espacio y su selector, achicar el menú,
 * el buscador, los ítems con el actual marcado, el aviso del espacio de una clienta y la cuenta. Hasta
 * 700 px de ancho, los ítems pasan a una barra abajo y el espacio, la lupa y la cuenta a una barra arriba.
 * Todo lo que muestra ya lo decidió el servidor (`datosDelMenu`); acá solo se navega y se guardan las
 * preferencias. No decide nada de seguridad.
 */
export function MenuCliente({ datos }: { datos: DatosDelMenu }): React.ReactElement {
  const router = useRouter();
  const ruta = usePathname();
  const [achicado, setAchicado] = useState(datos.achicado);
  const [buscando, setBuscando] = useState(false);
  // El atajo que se muestra depende del sistema, que el servidor no conoce: dibuja el de Mac y el navegador lo ajusta.
  const atajo = useSyncExternalStore(
    sinSuscripcion,
    () => (esMac(plataformaDelNavegador()) ? TEXTOS.atajoMac : TEXTOS.atajoOtros),
    () => TEXTOS.atajoMac,
  );
  const actual = idDelItemActual(datos.items, ruta ?? "");

  // En el celular, la barra de guardar de Payload se pega debajo de esta barra con su fila de datos corrida bajo
  // ella: solo queda a la vista la fila de guardar. Las dos alturas cambian con el texto agrandado (y la fila de
  // datos, de una vista a otra), así que se miden: la de esta barra en `--axs-alto-de-la-barra` y la de la fila
  // de datos en `--axs-alto-de-los-datos`. En la computadora la barra está oculta y no tiene valor, y la regla que
  // usa las dos variables vale solo hasta 700px.
  const barra = useRef<HTMLDivElement>(null);
  // Busca la fila de datos de la vista actual y la mide; dice si hay una. La arma el primer efecto, la usa el segundo.
  const buscarLosDatos = useRef<(() => boolean) | null>(null);
  useEffect(() => {
    const elemento = barra.current;
    if (!elemento || typeof ResizeObserver === "undefined") return undefined;
    const raiz = document.documentElement;
    const escribir = (variable: string, valor: string | null): void => {
      if (valor === null) raiz.style.removeProperty(variable);
      else raiz.style.setProperty(variable, valor);
    };
    let filaDeDatos: Element | null = null;
    const medir = (): void => {
      escribir(VARIABLE_DEL_ALTO_DE_LA_BARRA, altoDeLaBarraDelMenu(elemento.getBoundingClientRect().height));
      escribir(VARIABLE_DEL_ALTO_DE_LOS_DATOS, filaDeDatos ? altoDeLosDatosDelDocumento(filaDeDatos.getBoundingClientRect().height) : null);
    };
    const tamanos = new ResizeObserver(medir);
    tamanos.observe(elemento);
    buscarLosDatos.current = (): boolean => {
      const encontrada = document.querySelector(".doc-controls__content");
      if (encontrada !== filaDeDatos) {
        if (filaDeDatos) tamanos.unobserve(filaDeDatos);
        filaDeDatos = encontrada;
        if (filaDeDatos) tamanos.observe(filaDeDatos);
        medir();
      }
      return encontrada !== null;
    };
    return () => {
      buscarLosDatos.current = null;
      tamanos.disconnect();
      escribir(VARIABLE_DEL_ALTO_DE_LA_BARRA, null);
      escribir(VARIABLE_DEL_ALTO_DE_LOS_DATOS, null);
    };
  }, []);
  // La barra de guardar es de cada vista de Payload: al cambiar de ruta se busca la fila de datos de nuevo. Si
  // Payload todavía no la dibujó, se vigila el documento hasta que aparezca (o unos segundos), no toda la sesión.
  useEffect(() => {
    const buscar = buscarLosDatos.current;
    if (!buscar || buscar() || typeof MutationObserver === "undefined") return undefined;
    const esperando = new MutationObserver(() => {
      if (buscar()) esperando.disconnect();
    });
    esperando.observe(document.body, { childList: true, subtree: true });
    const abandono = window.setTimeout(() => esperando.disconnect(), ESPERA_DE_LA_FILA_DE_DATOS);
    return () => {
      window.clearTimeout(abandono);
      esperando.disconnect();
    };
  }, [ruta]);

  const abrirBuscador = useCallback(() => setBuscando(true), []);
  const cerrarBuscador = useCallback(() => setBuscando(false), []);

  /**
   * Cambia de espacio. Si el servidor no lo acepta (o no hay red), no navega y lo dice: con un aviso, o
   * dentro del buscador cuando el pedido salió de ahí (el diálogo modal taparía el aviso).
   */
  async function cambiar(espacio: Espacio, avisar = true): Promise<boolean> {
    const cambio = await cambiarDeEspacio(
      {
        rutaDeLaApi: datos.rutaDeLaApi,
        rutaDelAdmin: datos.rutaDelAdmin,
        // El inicio ya se arma en el espacio nuevo; refrescar trae el menú y la página de nuevo del servidor.
        ir: (destino) => {
          router.push(destino);
          router.refresh();
        },
      },
      espacio,
    );
    if (!cambio && avisar) toast.error(TEXTOS.errorAlCambiar);
    return cambio;
  }

  async function elegirComando(comando: Comando): Promise<boolean> {
    if ("ruta" in comando.destino) {
      setBuscando(false);
      router.push(comando.destino.ruta);
      return true;
    }
    const cambio = await cambiar(comando.destino.espacio, false);
    if (cambio) setBuscando(false);
    return cambio;
  }

  function alternarMenu(): void {
    const nuevo = !achicado;
    setAchicado(nuevo);
    // Si no se guarda, el menú queda así hasta recargar: no vale un aviso.
    void guardarPreferencia({ rutaDeLaApi: datos.rutaDeLaApi }, CLAVE_DE_PREFERENCIA_DEL_MENU, nuevo);
  }

  const selector = (
    <SelectorDeEspacio
      actual={datos.actual}
      opciones={datos.opciones}
      rutaDeNuevaClienta={datos.rutaDeNuevaClienta}
      alElegir={(espacio) => void cambiar(espacio)}
    />
  );

  return (
    <div className={`axs-menu${achicado ? " axs-menu--achicado" : ""}`}>
      <div className="axs-menu__barra" ref={barra}>
        {selector}
        <button type="button" className="axs-menu__icono axs-menu__lupa" aria-label={TEXTOS.buscar} title={TEXTOS.buscar} onClick={abrirBuscador}>
          <i className="ph ph-magnifying-glass" aria-hidden="true" />
        </button>
        {datos.cuenta ? <CuentaDelMenu cuenta={datos.cuenta} enLaBarra /> : null}
      </div>
      <nav className="axs-menu__lateral" aria-label={TEXTOS.etiqueta}>
        <div className="axs-menu__fila">
          {selector}
          <button
            type="button"
            className="axs-menu__plegar"
            aria-label={achicado ? TEXTOS.mostrar : TEXTOS.achicar}
            aria-expanded={!achicado}
            title={achicado ? TEXTOS.mostrar : TEXTOS.achicar}
            onClick={alternarMenu}
          >
            <i className="ph ph-sidebar-simple" aria-hidden="true" />
          </button>
        </div>
        <button type="button" className="axs-menu__buscar" title={TEXTOS.buscar} aria-keyshortcuts="Meta+K Control+K" onClick={abrirBuscador}>
          <i className="ph ph-magnifying-glass" aria-hidden="true" />
          <span className="axs-menu__etiqueta">{TEXTOS.buscar}</span>
          <kbd aria-hidden="true">{atajo}</kbd>
        </button>
        <ul className="axs-menu__items">
          {enGrupos(datos.items).map(({ grupo, items }) =>
            grupo === null ? (
              items.map((item) => (
                <li key={item.id} className={item.externo ? "axs-menu__externo" : undefined}>
                  <Item item={item} actual={item.id === actual} />
                </li>
              ))
            ) : (
              <li key={`grupo-${grupo}`} className="axs-menu__grupo">
                <span id={`axs-menu-grupo-${items[0]?.id ?? ""}`} className="axs-menu__titulo-del-grupo">
                  {grupo}
                </span>
                <ul aria-labelledby={`axs-menu-grupo-${items[0]?.id ?? ""}`}>
                  {items.map((item) => (
                    <li key={item.id}>
                      <Item item={item} actual={item.id === actual} />
                    </li>
                  ))}
                </ul>
              </li>
            ),
          )}
        </ul>
        {datos.clientaVisitada !== null ? (
          <p className="axs-menu__contexto">
            <i className="ph ph-eye" aria-hidden="true" />
            <span>{TEXTOS.estasEn.replace("{{clienta}}", datos.clientaVisitada)}</span>
            <button
              type="button"
              aria-label={TEXTOS.salirDelEspacioEtiqueta.replace("{{clienta}}", datos.clientaVisitada)}
              onClick={() => void cambiar({ tipo: "axs" })}
            >
              {TEXTOS.salirDelEspacio}
            </button>
          </p>
        ) : null}
        {datos.cuenta ? <CuentaDelMenu cuenta={datos.cuenta} /> : null}
      </nav>
      <Buscador comandos={datos.comandos} abierto={buscando} alAbrir={abrirBuscador} alCerrar={cerrarBuscador} alElegir={elegirComando} />
    </div>
  );
}
