import { mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { afterAll, inject } from "vitest";
import { SECRETO_DE_AVISOS_DE_PRUEBA, SECRETO_PAYLOAD_TEST, ejecutarEnServidor, urlDeBase } from "./entorno";

/**
 * Corre antes de cargar cada archivo de test: le da una base propia, clonada de la plantilla
 * migrada, y una carpeta de medios temporal fuera del repo. Al terminar el archivo cierra su
 * Payload y borra la carpeta. Todo se fija antes de que el test importe la configuración de
 * Payload, que lee las variables al cargarse.
 *
 * La base no se borra acá: la borra el cierre de la corrida (preparacionGlobal.ts), que encuentra
 * todas las de la corrida por su prefijo. Cada `DROP DATABASE` le pide a Postgres un checkpoint
 * inmediato y espera a que termine, y ese checkpoint escribe y sincroniza todo lo que los otros
 * archivos tienen sin escribir en ese momento. Con la suite corriendo, en el Postgres de Docker de
 * una Mac, uno tardó hasta 19 s, y un `afterAll` que borraba doce bases pasó los 30 s del hook.
 * Al final de la corrida no hay nadie escribiendo y cada uno tarda milisegundos (D74).
 */

const contador = globalThis as { archivosDeTest?: number };
contador.archivosDeTest = (contador.archivosDeTest ?? 0) + 1;
const baseDelArchivo = `${inject("prefijoBasesCorrida")}${process.pid}_${contador.archivosDeTest}`;

await ejecutarEnServidor(`CREATE DATABASE ${baseDelArchivo} TEMPLATE ${inject("basePlantilla")}`);
const carpetaMedios = await mkdtemp(path.join(inject("carpetaMediosCorrida"), "archivo-"));

process.env["DATABASE_URI"] = urlDeBase(baseDelArchivo);
process.env["PAYLOAD_SECRET"] = SECRETO_PAYLOAD_TEST;
process.env["MEDIA_DIR"] = carpetaMedios;
Object.assign(process.env, { NODE_ENV: "test" });
// Las direcciones de los sitios genéricos las dicen estas dos variables del despliegue: lo que haya exportado en la
// máquina de quien corre los tests no cuenta. Cada test que las necesita las pone con `vi.stubEnv`.
process.env["DOMINIO_DE_SITIOS"] = "";
process.env["URL_BASE_DE_VISTA_PREVIA_GENERICOS"] = "";
// Ningún cobro real (restricción global del proyecto de cobros): la suite usa siempre el proveedor falso, con su clave de avisos de
// prueba, y nunca ve el token de acceso de Mercado Pago aunque esté exportado en la máquina de quien corre los tests.
process.env["PROVEEDOR_DE_PAGOS"] = "falso";
// Los límites de las rutas públicas toman la dirección de confianza (D54): la corrida hace como si hubiera un proxy propio delante, así
// cada test que manda su `x-forwarded-for` tiene su propio contador. Lo que pasa sin la variable se prueba con `vi.stubEnv`.
process.env["PROXIES_DE_CONFIANZA"] = "1";
// Todo correo de cobros a la clienta lleva el enlace al botón de arrepentimiento del sitio de Axs (D55): la corrida usa una dirección
// que no existe. Lo que pasa sin la variable se prueba con `vi.stubEnv`.
process.env["URL_DEL_SITIO_DE_AXS"] = "https://axs.ejemplo.invalid";
process.env["MP_SECRETO_DE_AVISOS"] = SECRETO_DE_AVISOS_DE_PRUEBA;
delete process.env["MP_ACCESS_TOKEN"];
// Las credenciales de Mercado Pago también se cargan desde el panel (D92) y la clave de cifrado sale del entorno: la de la máquina no cuenta.
// Cada test que la necesita la pone con `vi.stubEnv`.
delete process.env["CLAVE_DE_CIFRADO_DE_CREDENCIALES"];
// Con credenciales guardadas en la base, el proveedor del proceso sería el de Mercado Pago con el `fetch` del proceso: ningún test llega a
// Mercado Pago por ahí. Un test que lo necesite pone su `fetch` falso con `vi.stubGlobal`, que vuelve a este al terminar.
const fetchDelProceso = globalThis.fetch;
globalThis.fetch = ((entrada: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
  const url = typeof entrada === "string" ? entrada : entrada instanceof URL ? entrada.href : entrada.url;
  if (/^https?:\/\/([^/]*\.)?mercadopago\.com(\/|:|$)/i.test(url)) return Promise.reject(new Error(`Un test intentó llamar a Mercado Pago: ${new URL(url).pathname}`));
  return fetchDelProceso(entrada, init);
}) as typeof fetch;

afterAll(async () => {
  // El test ya cargó las fábricas: este import devuelve el mismo módulo, con su instancia.
  // La carpeta se borra aunque falle el cierre de Payload.
  try {
    const { cerrarPayloadDeTest } = await import("./fabricas");
    await cerrarPayloadDeTest();
  } finally {
    await rm(carpetaMedios, { recursive: true, force: true });
  }
});
