/* THIS FILE WAS GENERATED AUTOMATICALLY BY PAYLOAD. */
/* DO NOT MODIFY IT BECAUSE IT COULD BE REWRITTEN AT ANY TIME. */
"use server";
import configPromise from "@payload-config";
import { handleServerFunctions, RootLayout } from "@payloadcms/next/layouts";
import { importMap } from "./admin/importMap.js";
import type { ServerFunctionClient } from "payload";
import React from "react";
// Hoja de estilos completa del panel, igual que en la plantilla oficial de Payload 3.93.0
// (templates/blank). Reemplaza a `@payloadcms/ui/scss/app.scss`, que traía solo la base (variables,
// colores, avisos) y dejaba el panel sin diseño. Comprobado en el navegador con un build de
// producción: ver docs/auditoria/cambios/2026-11-chore-actualizar-dependencias (D14).
import "@payloadcms/next/css";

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
    >
      {children}
    </RootLayout>
  );
}

export default Layout;
