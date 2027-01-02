import type { PayloadRequest, ServerProps } from "payload";
import React from "react";
import { datosDelMenu } from "../datos/menu";
import { MenuCliente } from "./MenuCliente";

/**
 * El menú lateral del panel, en lugar del `Nav` de Payload (`admin.components.Nav`). `DefaultTemplate` le
 * pasa la petición (`@payloadcms/next/dist/templates/Default/index.js:46-58`): acá se calcula en el
 * servidor la persona, el espacio, las opciones, los ítems y los comandos, y el componente de cliente
 * solo los dibuja. Sin petición (no debería pasar dentro de la plantilla) no dibuja nada.
 */
export async function Menu({ req }: ServerProps & { req?: PayloadRequest }): Promise<React.ReactElement | null> {
  if (!req) return null;
  return <MenuCliente datos={await datosDelMenu(req)} />;
}
