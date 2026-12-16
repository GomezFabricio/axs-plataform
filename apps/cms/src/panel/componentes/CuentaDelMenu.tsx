"use client";

import Link from "next/link";
import React from "react";
import type { CuentaDelMenu as Cuenta } from "../datos/menu";
import { TEXTOS_DEL_PANEL } from "../textos";
import { Desplegable } from "./Desplegable";

const TEXTOS = TEXTOS_DEL_PANEL.axs.menu;

/**
 * La cuenta de quien tiene la sesión, al pie del menú lateral (inicial, nombre y correo) o, en el celular,
 * en la barra de arriba (solo la inicial). Abre «Mi cuenta», «Cambiar contraseña» (las dos van a la cuenta
 * de Payload, que tiene el cambio de contraseña) y «Salir».
 */
export function CuentaDelMenu({ cuenta, enLaBarra = false }: { cuenta: Cuenta; enLaBarra?: boolean }): React.ReactElement {
  const etiqueta = TEXTOS.cuenta.replace("{{nombre}}", cuenta.nombre);
  const inicial = (
    <span className="axs-menu__inicial" aria-hidden="true">
      {cuenta.inicial}
    </span>
  );

  return (
    <Desplegable
      etiqueta={etiqueta}
      claseDelBoton={enLaBarra ? "axs-menu__icono" : "axs-menu__cuenta"}
      etiquetaDelBoton={enLaBarra ? etiqueta : undefined}
      tituloDelBoton={etiqueta}
      contenidoDelBoton={
        enLaBarra ? (
          inicial
        ) : (
          <>
          {inicial}
          <span className="axs-menu__texto">
            <span className="axs-menu__nombre">{cuenta.nombre}</span>
            <span className="axs-menu__detalle">{cuenta.correo}</span>
          </span>
          <i className="ph ph-dots-three axs-menu__flecha" aria-hidden="true" />
        </>
        )
      }
    >
      <Link href={cuenta.rutaDeLaCuenta} role="menuitem" tabIndex={-1} className="axs-desplegable__opcion">
        <i className="ph ph-user-circle" aria-hidden="true" />
        {TEXTOS.miCuenta}
      </Link>
      <Link href={cuenta.rutaDeLaCuenta} role="menuitem" tabIndex={-1} className="axs-desplegable__opcion">
        <i className="ph ph-key" aria-hidden="true" />
        {TEXTOS.cambiarClave}
      </Link>
      <hr className="axs-desplegable__linea" />
      {/* Un enlace común: salir pasa por la pantalla de Payload, que cierra la sesión en el servidor. */}
      <a href={cuenta.rutaDeSalida} role="menuitem" tabIndex={-1} className="axs-desplegable__opcion">
        <i className="ph ph-sign-out" aria-hidden="true" />
        {TEXTOS.salir}
      </a>
    </Desplegable>
  );
}
