"use client";

import Link from "next/link";
import React from "react";
import type { EspacioDelMenu } from "../datos/menu";
import type { Espacio } from "../eleccionDelEspacio";
import { TEXTOS_DEL_PANEL } from "../textos";
import { Desplegable } from "./Desplegable";

const TEXTOS = TEXTOS_DEL_PANEL.axs.menu;

function Logo({ espacio }: { espacio: EspacioDelMenu }): React.ReactElement {
  return (
    <span className={`axs-menu__logo${espacio.espacio.tipo === "axs" ? " axs-menu__logo--axs" : ""}`} aria-hidden="true">
      {espacio.inicial}
    </span>
  );
}

function NombreDelEspacio({ espacio }: { espacio: EspacioDelMenu }): React.ReactElement {
  return (
    <span className="axs-menu__texto">
      <span className="axs-menu__nombre">{espacio.nombre}</span>
      {espacio.detalle === null ? null : <span className="axs-menu__detalle">{espacio.detalle}</span>}
    </span>
  );
}

function Opcion({
  opcion,
  etiqueta,
  alElegir,
}: {
  opcion: EspacioDelMenu & { actual: boolean };
  etiqueta: string;
  alElegir: () => void;
}): React.ReactElement {
  return (
    <button type="button" role="menuitemradio" aria-checked={opcion.actual} tabIndex={-1} className="axs-desplegable__opcion" onClick={alElegir}>
      <Logo espacio={opcion} />
      <span className="axs-desplegable__crece">{etiqueta}</span>
      {opcion.actual ? <i className="ph ph-check" aria-hidden="true" /> : null}
    </button>
  );
}

/**
 * El espacio en que está la persona, arriba del menú: logo, nombre y «Plataforma» o «Sitio a medida». Con
 * más de un espacio es un botón que abre «Cambiar de espacio» (Axs y «Clientas», y «Nueva clienta» si la
 * puede crear). Elegir otro lo hace `alElegir`, que guarda la preferencia y va al inicio. Con uno solo, el
 * espacio se ve y no se elige.
 */
export function SelectorDeEspacio({
  actual,
  opciones,
  rutaDeNuevaClienta,
  alElegir,
}: {
  actual: EspacioDelMenu | null;
  opciones: readonly (EspacioDelMenu & { actual: boolean })[];
  rutaDeNuevaClienta: string | null;
  alElegir: (espacio: Espacio) => void;
}): React.ReactElement | null {
  if (actual === null) return null;
  const contenido = (
    <>
      <Logo espacio={actual} />
      <NombreDelEspacio espacio={actual} />
    </>
  );
  // Sin opciones no hay selector: el servidor (`datosDelMenu`) solo las manda si hay más de un espacio.
  if (opciones.length === 0) {
    return (
      <div className="axs-menu__espacio" title={actual.nombre}>
        {contenido}
      </div>
    );
  }

  const axs = opciones.filter((opcion) => opcion.espacio.tipo === "axs");
  const clientas = opciones.filter((opcion) => opcion.espacio.tipo === "clienta");
  const elegir = (opcion: EspacioDelMenu & { actual: boolean }) => () => {
    if (!opcion.actual) alElegir(opcion.espacio);
  };
  const etiqueta = TEXTOS.espacioActual.replace("{{espacio}}", actual.nombre);

  return (
    <Desplegable
      etiqueta={TEXTOS.cambiarDeEspacio}
      claseDelBoton="axs-menu__espacio axs-menu__espacio--boton"
      etiquetaDelBoton={etiqueta}
      tituloDelBoton={etiqueta}
      contenidoDelBoton={
        <>
          {contenido}
          <i className="ph ph-caret-up-down axs-menu__flecha" aria-hidden="true" />
        </>
      }
    >
      <p className="axs-desplegable__titulo" aria-hidden="true">
        {TEXTOS.cambiarDeEspacio}
      </p>
      {axs.map((opcion) => (
        <Opcion key="axs" opcion={opcion} etiqueta={TEXTOS.opcionAxs} alElegir={elegir(opcion)} />
      ))}
      {clientas.length > 0 ? (
        <>
          {axs.length > 0 ? (
            <p className="axs-desplegable__titulo" aria-hidden="true">
              {TEXTOS.clientas}
            </p>
          ) : null}
          <ul role="group" aria-label={TEXTOS.clientas} className="axs-desplegable__grupo">
            {clientas.map((opcion) => (
              <li key={opcion.espacio.tipo === "clienta" ? opcion.espacio.clienta : 0} role="none">
                <Opcion opcion={opcion} etiqueta={opcion.nombre} alElegir={elegir(opcion)} />
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {rutaDeNuevaClienta !== null ? (
        <>
          <hr className="axs-desplegable__linea" />
          <Link href={rutaDeNuevaClienta} role="menuitem" tabIndex={-1} className="axs-desplegable__opcion">
            <i className="ph ph-plus" aria-hidden="true" />
            {TEXTOS.nuevaClienta}
          </Link>
        </>
      ) : null}
    </Desplegable>
  );
}
