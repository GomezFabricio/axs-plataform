import { DefaultTemplate } from "@payloadcms/next/templates";
import type { InitPageResult } from "payload";
import React from "react";

/**
 * La plantilla de Payload (menú, barra superior) para una vista propia. Una vista nueva que no
 * reemplaza a una de Payload sale sin plantilla (`@payloadcms/next/dist/views/Root/getRouteData.js:113-127`),
 * así que cada una se envuelve acá. En 3.93.0 `DefaultTemplate` está en `@payloadcms/next/templates`, no en
 * `@payloadcms/ui/rsc`. Pasa lo que la plantilla necesita de lo que Payload le dio a la vista.
 *
 * El contenido va dentro de `.axs-vista`: Payload fija 13px en `html`, y las vistas del panel de Axs
 * leen a 16px, como la maqueta, y miden en `em` desde ahí.
 */
export function PlantillaDelPanel({
  children,
  initPageResult,
  params,
  searchParams,
}: {
  children: React.ReactNode;
  initPageResult: InitPageResult;
  params?: { [clave: string]: string | string[] | undefined };
  searchParams?: { [clave: string]: string | string[] | undefined };
}): React.ReactElement {
  const { locale, permissions, req, visibleEntities } = initPageResult;
  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      req={req}
      searchParams={searchParams}
      user={req.user ?? undefined}
      visibleEntities={{
        // Una copia: pasar `initPageResult.visibleEntities` tal cual da "Cannot assign to read only
        // property" en React 19 (lo hace igual el `Root` de Payload).
        collections: visibleEntities?.collections,
        globals: visibleEntities?.globals,
      }}
    >
      <div className="axs-vista">{children}</div>
    </DefaultTemplate>
  );
}
