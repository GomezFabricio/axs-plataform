/*
 * Esta ruta (`@axs/secciones/acciones`) es la que usan los componentes de cliente: no importa Zod ni el cliente del
 * CMS, solo las claves (`@axs/cms-client/claves`) y tipos que se borran al compilar. Todo lo que se exporta acá tiene
 * que seguir así: `clienteLiviano.test.ts` siembra esta entrada (y `basicos`) y sigue todo lo que importan.
 */
export * from "./enlaces";
export * from "./formulario";
export * from "./archivos";
