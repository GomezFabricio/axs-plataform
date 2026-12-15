/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
"use server";
import configPromise from "@payload-config";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { importMap } from "./admin/importMap.js";
import type { ServerFunctionClient } from "payload";
import { Onest } from "next/font/google";
import React from "react";
// Hoja de estilos completa del panel, igual que en la plantilla oficial de Payload 3.93.0
// (templates/blank). Reemplaza a `@payloadcms/ui/scss/app.scss`, que traía solo la base (variables,
// colores, avisos) y dejaba el panel sin diseño. Comprobado en el navegador con un build de
// producción: ver docs/auditoria/cambios/2026-11-chore-actualizar-dependencias (D14).
import "@payloadcms/next/css";
// Íconos de Phosphor como fuente (CSS, sin SVG dibujados a mano): trazo regular y relleno.
import "@phosphor-icons/web/regular";
import "@phosphor-icons/web/fill";
// La marca de Axs: variables de color, tipografía y estilos del panel. Va después de la hoja de
// Payload, que vive en capas (`@layer payload-default, payload`): lo que no está en una capa gana.
import "../../panel/estilos/panel.css";

// Onest es la tipografía provisoria del panel (la misma que la maqueta aprobada). Se expone como
// variable CSS y `panel.css` la asigna a `--font-body` de Payload.
const onest = Onest({ subsets: ["latin"], variable: "--font-onest" });

type Args = {
  children: React.ReactNode;
};

const serverFunction: ServerFunctionClient = async (args) => {
  "use server";
  return handleServerFunctions({
    ...args,
    config: configPromise,
    importMap,
  });
};

async function Layout({ children }: Args) {
  return (
    <RootLayout
      config={configPromise}
      importMap={importMap}
      serverFunction={serverFunction}
      htmlProps={{ className: onest.variable }}
    >
      {children}
    </RootLayout>
  );
}

export default Layout;
