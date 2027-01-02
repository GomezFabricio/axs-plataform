import { randomBytes } from "node:crypto";
import { sql } from "@payloadcms/db-postgres";
import { describe, expect, it, vi } from "vitest";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import { diaArgentino, sumarDias } from "@/cobros/dominio/periodos";
import { HORAS_DE_CLAVE_PROVISORIA_INICIAL } from "@/globals/Parametros";
import type { Clienta } from "@/payload-types";
import { CATALOGO } from "@/permisos/catalogo";
import type { ClavePermiso } from "@/permisos/catalogo";
import { completarPermisos } from "@/permisos/motor";
import type { TipoDePersona } from "@/permisos/tipos";
import {
  crearAvisoDePago,
  crearClienta,
  crearCobro,
  crearFilaDeAlta,
  crearPerfil,
  crearPersona,
  crearProducto,
  crearSitio,
  imagenDePrueba,
  obtenerPayloadDeTest,
  publicadoDe,
  subirMedio,
  subirVideo,
  ultimaVersionDe,
  videoDePrueba,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

// Las rutas de las transferencias entregan los sucesos con `after` de `next/server`, que solo existe dentro de una petición de Next; acá
// se llaman directo y se reemplaza por uno que no hace nada.
vi.mock("next/server", async (importOriginal) => {
  const original = await importOriginal<typeof import("next/server")>();
  return { ...original, after: vi.fn() };
});

/**
 * Un par de tests por cada permiso del catálogo (DP14): sin el permiso la acción se rechaza, con
 * el permiso se permite. "Sin el permiso" es un perfil con todas las claves del tipo salvo esa y
 * las que la requieren; "con el permiso", un perfil con solo esa clave. Un permiso nuevo sin su
 * caso hace fallar la suite.
 */

interface CasoDePermiso {
  tipo: TipoDePersona; // axs con alcance todas; clienta con alcance asignadas
  maximoDePersonas?: number; // el tope de la clienta del caso, si no vale el inicial
  /** Intenta la acción sobre datos propios del caso. true: se hizo; false: se rechazó. Lanza si la respuesta y el efecto no coinciden. */
  intentar(persona: UsuarioDeTest, clienta: Clienta): Promise<boolean>;
}

/** Lanza si la respuesta no es ni el éxito esperado con su efecto ni un rechazo sin efecto. */
function resultadoDe(accion: string, estado: number, exito: number, seHizo: boolean): boolean {
  if (estado === exito && seHizo) return true;
  if (estado === 403 && !seHizo) return false;
  throw new Error(`${accion} respondió ${estado} y ${seHizo ? "sí" : "no"} tuvo efecto`);
}

async function clientaGuardada(id: number): Promise<Clienta | undefined> {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: "clientas",
    where: { id: { equals: id } },
    overrideAccess: true,
  });
  return docs[0];
}

const CASOS_DE_CLIENTAS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "clientas.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const respuesta = await pedir("GET", "/api/clientas", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Clienta[] }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/clientas", respuesta.status, 200, ids.includes(clienta.id));
    },
  },
  "clientas.crear": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const slug = `${clienta.slug}-nueva`;
      const respuesta = await pedir("POST", "/api/clientas", {
        como: persona,
        json: { nombre: "Clienta nueva", slug, maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
      });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({
        collection: "clientas",
        where: { slug: { equals: slug } },
        overrideAccess: true,
      });
      return resultadoDe("POST /api/clientas", respuesta.status, 201, totalDocs === 1);
    },
  },
  "clientas.editar": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const nombre = `${clienta.nombre} editada`;
      const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: persona, json: { nombre } });
      const guardada = await clientaGuardada(clienta.id);
      return resultadoDe("PATCH /api/clientas/:id", respuesta.status, 200, guardada?.nombre === nombre);
    },
  },
  "clientas.borrar": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const respuesta = await pedir("DELETE", `/api/clientas/${clienta.id}`, { como: persona });
      const guardada = await clientaGuardada(clienta.id);
      return resultadoDe("DELETE /api/clientas/:id", respuesta.status, 200, guardada === undefined);
    },
  },
};

/** Una foto o un video de la clienta, por su texto: cuántos hay. */
async function contarArchivos(coleccion: "medios" | "videos", campo: string, texto: string): Promise<number> {
  const payload = await obtenerPayloadDeTest();
  const { totalDocs } = await payload.count({
    collection: coleccion,
    where: { [campo]: { equals: texto } },
    overrideAccess: true,
  });
  return totalDocs;
}

async function archivoGuardado(coleccion: "medios" | "videos", id: number) {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: coleccion,
    where: { id: { equals: id } },
    depth: 0,
    overrideAccess: true,
  });
  return docs[0];
}

/** Los casos de `fotos.*` y de `videos.*`: la misma acción sobre cada biblioteca. */
function casosDeArchivos(
  coleccion: "medios" | "videos",
  recurso: "fotos" | "videos",
  campoTexto: "textoAlternativo" | "nombre",
): Partial<Record<ClavePermiso, CasoDePermiso>> {
  const archivo = () => (coleccion === "medios" ? imagenDePrueba() : videoDePrueba());
  const subirDelCaso = (clienta: Clienta, texto: string) =>
    coleccion === "medios" ? subirMedio(clienta, texto) : subirVideo(clienta, texto);
  const ruta = `/api/${coleccion}`;
  const ver = `${recurso}.ver` as ClavePermiso;
  const subir = `${recurso}.subir` as ClavePermiso;
  const editar = `${recurso}.editar` as ClavePermiso;
  const borrar = `${recurso}.borrar` as ClavePermiso;
  /** Tipa cada caso: una clave calculada no le da contexto a sus métodos. */
  const caso = (definicion: CasoDePermiso): CasoDePermiso => definicion;
  return {
    [ver]: caso({
      tipo: "clienta",
      async intentar(persona, clienta) {
        const archivoDelCaso = await subirDelCaso(clienta, "Para ver");
        const respuesta = await pedir("GET", ruta, { como: persona });
        const ids =
          respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((d) => d.id) : [];
        return resultadoDe(`GET ${ruta}`, respuesta.status, 200, ids.includes(archivoDelCaso.id));
      },
    }),
    [subir]: caso({
      tipo: "clienta",
      async intentar(persona, clienta) {
        const texto = `Subido ${Date.now()} ${Math.random()}`;
        const respuesta = await pedir("POST", ruta, {
          como: persona,
          archivo: archivo(),
          campos: { [campoTexto]: texto, clienta: clienta.id },
        });
        const cantidad = await contarArchivos(coleccion, campoTexto, texto);
        return resultadoDe(`POST ${ruta}`, respuesta.status, 201, cantidad === 1);
      },
    }),
    [editar]: caso({
      tipo: "clienta",
      async intentar(persona, clienta) {
        const propio = await subirDelCaso(clienta, "Para editar");
        const texto = `Editado ${Date.now()} ${Math.random()}`;
        const respuesta = await pedir("PATCH", `${ruta}/${propio.id}`, { como: persona, json: { [campoTexto]: texto } });
        const actual = (await archivoGuardado(coleccion, propio.id)) as unknown as Record<string, unknown> | undefined;
        return resultadoDe(`PATCH ${ruta}/:id`, respuesta.status, 200, actual?.[campoTexto] === texto);
      },
    }),
    [borrar]: caso({
      tipo: "clienta",
      async intentar(persona, clienta) {
        // Un archivo que el sitio no usa: el borrado protegido no interviene.
        const propio = await subirDelCaso(clienta, "Para borrar");
        const respuesta = await pedir("DELETE", `${ruta}/${propio.id}`, { como: persona });
        const actual = await archivoGuardado(coleccion, propio.id);
        return resultadoDe(`DELETE ${ruta}/:id`, respuesta.status, 200, actual === undefined);
      },
    }),
  };
}

const CASOS_DEL_SITIO: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "sitio.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const sitio = await crearSitio(clienta);
      const respuesta = await pedir("GET", "/api/sitios", { como: persona });
      const ids = respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/sitios", respuesta.status, 200, ids.includes(sitio.id));
    },
  },
  "sitio.editar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const sitio = await crearSitio(clienta);
      // El nombre del sitio admite hasta 30 caracteres.
      const nombre = `Sitio ${Math.random().toString(36).slice(2, 12)}`;
      // Con `draft=true` guarda un borrador: lo que ve el público no cambia, así que no pide `sitio.publicar`.
      const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: persona, json: { nombre } });
      return resultadoDe(`PATCH /api/sitios/${sitio.id}?draft=true`, respuesta.status, 200, (await ultimaVersionDe(sitio)).nombre === nombre);
    },
  },
  "sitio.publicar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const sitio = await crearSitio(clienta);
      // El nombre del sitio admite hasta 30 caracteres.
      const nombre = `Sitio ${Math.random().toString(36).slice(2, 12)}`;
      // Un `PATCH` sin modo borrador escribe lo que ve el público: solo lo distingue de un borrador el hook.
      const respuesta = await pedir("PATCH", `/api/sitios/${sitio.id}`, { como: persona, json: { nombre } });
      return resultadoDe(`PATCH /api/sitios/${sitio.id}`, respuesta.status, 200, (await publicadoDe(sitio))?.nombre === nombre);
    },
  },
};

/** El producto tal como está guardado, leído como sistema. */
async function productoGuardado(id: number) {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({ collection: "productos", where: { id: { equals: id } }, depth: 0, overrideAccess: true });
  return docs[0];
}

const CASOS_DE_PRODUCTOS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "productos.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const producto = await crearProducto(clienta);
      const respuesta = await pedir("GET", "/api/productos", { como: persona });
      const ids = respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/productos", respuesta.status, 200, ids.includes(producto.id));
    },
  },
  "productos.editar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const producto = await crearProducto(clienta);
      const nombre = `Editado ${Math.random().toString(36).slice(2, 10)}`;
      const respuesta = await pedir("PATCH", `/api/productos/${producto.id}`, { como: persona, json: { nombre } });
      return resultadoDe("PATCH /api/productos/:id", respuesta.status, 200, (await productoGuardado(producto.id))?.nombre === nombre);
    },
  },
};

/** Una persona de la clienta del caso, sin perfiles: alguien a quien cualquiera con el permiso administra. */
async function companieraDe(clienta: Clienta): Promise<UsuarioDeTest> {
  return crearPersona({ tipo: "clienta", alcance: "asignadas", clientas: [clienta] });
}

async function personaGuardada(id: number) {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: "usuarios",
    where: { id: { equals: id } },
    depth: 0,
    overrideAccess: true,
  });
  return docs[0];
}

const CASOS_DE_PERSONAS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "personas.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const companiera = await companieraDe(clienta);
      const respuesta = await pedir("GET", "/api/usuarios", { como: persona });
      // Sin el permiso la lista no se rechaza: trae solo a la propia persona (regla 8).
      if (respuesta.status !== 200) throw new Error(`GET /api/usuarios respondió ${respuesta.status}`);
      const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
      return docs.some((doc) => doc.id === companiera.id);
    },
  },
  "personas.crear": {
    tipo: "clienta",
    maximoDePersonas: 5,
    async intentar(persona, clienta) {
      const email = `alta-${Date.now()}-${Math.random()}@prueba.test`;
      const respuesta = await pedir("POST", "/api/usuarios", {
        como: persona,
        json: { email, password: "clave-de-prueba-2026", tipo: "clienta", alcance: "asignadas", clientas: [clienta.id] },
      });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({
        collection: "usuarios",
        where: { email: { equals: email } },
        overrideAccess: true,
      });
      return resultadoDe("POST /api/usuarios", respuesta.status, 201, totalDocs === 1);
    },
  },
  "personas.editar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const companiera = await companieraDe(clienta);
      const email = `editada-${Date.now()}-${Math.random()}@prueba.test`;
      const respuesta = await pedir("PATCH", `/api/usuarios/${companiera.id}`, { como: persona, json: { email } });
      const actual = await personaGuardada(companiera.id);
      return resultadoDe("PATCH /api/usuarios/:id", respuesta.status, 200, actual?.email === email);
    },
  },
  "personas.borrar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const companiera = await companieraDe(clienta);
      const respuesta = await pedir("DELETE", `/api/usuarios/${companiera.id}`, { como: persona });
      const actual = await personaGuardada(companiera.id);
      return resultadoDe("DELETE /api/usuarios/:id", respuesta.status, 200, actual === undefined);
    },
  },
  "personas.asignarPerfiles": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const companiera = await companieraDe(clienta);
      const delCaso = await crearPerfil({ tipo: "clienta", permisos: ["personas.ver"] });
      const respuesta = await pedir("PATCH", `/api/usuarios/${companiera.id}`, {
        como: persona,
        json: { perfiles: [delCaso.id] },
      });
      const perfiles = (await personaGuardada(companiera.id))?.perfiles ?? [];
      const seHizo = perfiles.length === 1 && perfiles[0] === delCaso.id;
      // Sin el permiso, Payload descarta el campo sin acceso y responde 200: los perfiles no
      // cambian y eso cuenta como rechazo. Un 403 no: querría decir que el acceso de campo dejó
      // pasar el valor y lo frenó el hook (la otra barrera, que aísla asignaciones.test.ts).
      if (respuesta.status === 200 && !seHizo && perfiles.length === 0) return false;
      if (respuesta.status === 200 && seHizo) return true;
      throw new Error(`PATCH /api/usuarios/:id (perfiles) respondió ${respuesta.status} y ${seHizo ? "sí" : "no"} tuvo efecto`);
    },
  },
};

async function perfilGuardado(id: number) {
  const payload = await obtenerPayloadDeTest();
  const { docs } = await payload.find({
    collection: "perfiles",
    where: { id: { equals: id } },
    depth: 0,
    overrideAccess: true,
  });
  return docs[0];
}

/**
 * Los casos de perfiles. El perfil que se edita o se borra es normal y no es de la persona del
 * caso: la persona puede tener permisos reservados (el perfil "sin el permiso" los incluye), y
 * tenerlos no es repartirlos.
 */
const CASOS_DE_PERFILES: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "perfiles.ver": {
    tipo: "clienta",
    async intentar(persona) {
      const delCaso = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const respuesta = await pedir("GET", "/api/perfiles?limit=1000", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((d) => d.id) : [];
      return resultadoDe("GET /api/perfiles", respuesta.status, 200, ids.includes(delCaso.id));
    },
  },
  "perfiles.crear": {
    tipo: "axs",
    async intentar(persona) {
      const nombre = `Perfil creado ${Date.now()} ${Math.random()}`;
      const respuesta = await pedir("POST", "/api/perfiles", {
        como: persona,
        json: { nombre, tipo: "clienta", permisos: ["perfiles.ver"] },
      });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({
        collection: "perfiles",
        where: { nombre: { equals: nombre } },
        overrideAccess: true,
      });
      return resultadoDe("POST /api/perfiles", respuesta.status, 201, totalDocs === 1);
    },
  },
  "perfiles.editar": {
    tipo: "axs",
    async intentar(persona) {
      const delCaso = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const nombre = `Perfil editado ${Date.now()} ${Math.random()}`;
      const respuesta = await pedir("PATCH", `/api/perfiles/${delCaso.id}`, { como: persona, json: { nombre } });
      const actual = await perfilGuardado(delCaso.id);
      return resultadoDe("PATCH /api/perfiles/:id", respuesta.status, 200, actual?.nombre === nombre);
    },
  },
  "perfiles.borrar": {
    tipo: "axs",
    async intentar(persona) {
      const delCaso = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const respuesta = await pedir("DELETE", `/api/perfiles/${delCaso.id}`, { como: persona });
      const actual = await perfilGuardado(delCaso.id);
      return resultadoDe("DELETE /api/perfiles/:id", respuesta.status, 200, actual === undefined);
    },
  },
};

const CASOS_DEL_REGISTRO: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "registro.ver": {
    tipo: "axs",
    async intentar(persona) {
      // Un perfil nuevo deja su entrada: es lo que la persona tendría que poder leer.
      const delCaso = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver"] });
      const respuesta = await pedir("GET", `/api/cambios-de-acceso?where[perfil][equals]=${delCaso.id}`, { como: persona });
      const entradas =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs : [];
      return resultadoDe("GET /api/cambios-de-acceso", respuesta.status, 200, entradas.length === 1);
    },
  },
};

/** Lo guardado en el global de parámetros, leído como sistema. */
async function horasGuardadas(): Promise<number> {
  const payload = await obtenerPayloadDeTest();
  return (await payload.findGlobal({ slug: "parametros", overrideAccess: true })).horasDeClaveProvisoria;
}

const CASOS_DE_PARAMETROS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "parametros.ver": {
    tipo: "axs",
    async intentar(persona) {
      const respuesta = await pedir("GET", "/api/globals/parametros", { como: persona });
      const horas =
        respuesta.status === 200
          ? ((await respuesta.json()) as { horasDeClaveProvisoria?: unknown }).horasDeClaveProvisoria
          : undefined;
      return resultadoDe("GET /api/globals/parametros", respuesta.status, 200, typeof horas === "number");
    },
  },
  "parametros.editar": {
    tipo: "axs",
    async intentar(persona) {
      // El global es uno solo: el caso parte del valor inicial, así el 12 lo dejó este pedido.
      const payload = await obtenerPayloadDeTest();
      await payload.updateGlobal({
        slug: "parametros",
        data: { horasDeClaveProvisoria: HORAS_DE_CLAVE_PROVISORIA_INICIAL },
        overrideAccess: true,
      });
      const respuesta = await pedir("POST", "/api/globals/parametros", {
        como: persona,
        json: { horasDeClaveProvisoria: 12 },
      });
      return resultadoDe("POST /api/globals/parametros", respuesta.status, 200, (await horasGuardadas()) === 12);
    },
  },
};

/** Un día de Argentina `dias` días adelante, `AAAA-MM-DD`: una lista nueva tiene que empezar con tiempo para avisar. */
function diaDentroDe(dias: number): string {
  return diaArgentino(sumarDias(new Date(), dias));
}

/** Los datos de una lista de precios para crearla por la API, con una fecha que da tiempo de avisar. */
function listaParaCrear(): Record<string, unknown> {
  const extra = (nombre: string, monto: number) => ({ nombre, descripcion: `${nombre} de prueba`, monto, desde: false });
  return {
    vigenteDesde: `${diaDentroDe(60)}T12:00:00.000Z`,
    generico: { nombre: "Plan genérico", descripcion: "El plan genérico.", mensual: 31900 },
    aMedida: { nombre: "Plan a medida", descripcion: "El plan a medida.", mensual: 52900, diseno: 300000, cuotasDelDiseno: 3 },
    descuentoAnual: 20,
    extras: {
      seccionAdicional: extra("Sección adicional", 25000),
      seccionNueva: extra("Sección nueva a medida", 80000),
      cargaDeContenido: extra("Carga del contenido", 40000),
      dominio: extra("Configuración del dominio", 15000),
      productoDeLujo: extra("Producto nuevo en una sección de lujo", 40000),
    },
  };
}

const CASOS_DE_PRECIOS_Y_CUPONES: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  "precios.editar": {
    tipo: "axs",
    async intentar(persona) {
      const datos = listaParaCrear();
      const respuesta = await pedir("POST", "/api/listas-de-precios", { como: persona, json: datos });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({
        collection: "listas-de-precios",
        where: { vigenteDesde: { equals: datos["vigenteDesde"] as string } },
        overrideAccess: true,
      });
      // La lista de prueba se quita directo de la base: no se borra por la API hasta que empieza, pero tampoco queda para los demás.
      await payload.db.deleteMany({ collection: "listas-de-precios", where: { vigenteDesde: { equals: datos["vigenteDesde"] as string } } });
      return resultadoDe("POST /api/listas-de-precios", respuesta.status, 201, totalDocs === 1);
    },
  },
  "cupones.editar": {
    tipo: "axs",
    async intentar(persona) {
      const codigo = `CASO${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
      const respuesta = await pedir("POST", "/api/cupones", {
        como: persona,
        json: { codigo, tipo: "porcentaje", valor: 10, planes: ["generico"], periodicidades: ["mensual"], duracion: "unPeriodo" },
      });
      const payload = await obtenerPayloadDeTest();
      const { totalDocs } = await payload.count({ collection: "cupones", where: { codigo: { equals: codigo } }, overrideAccess: true });
      return resultadoDe("POST /api/cupones", respuesta.status, 201, totalDocs === 1);
    },
  },
};

/**
 * Los casos de `cobros.ver` y `cobros.administrar` (tarea 6): el primero lee la suscripción de su cliente; el segundo, un aviso de
 * pago, que ni quien tiene `cobros.ver` y todas las clientas lee. Los de `cobros.pagar` y `cobros.confirmarTransferencias` (tarea 16):
 * informar y confirmar una transferencia por sus rutas del panel. El de `cobros.darDeBaja` (tarea 21): pedir la baja por la del panel.
 */
const CASOS_DE_COBROS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  /**
   * Tarea 25 (D92): guardar la clave de los avisos de la cuenta de Mercado Pago de Axs por la ruta del panel. Es la que no se prueba
   * contra Mercado Pago, así que el caso no necesita ningún `fetch`. La clave de cifrado es una al azar, solo para el caso.
   */
  "cobros.configurarCredenciales": {
    tipo: "axs",
    async intentar(persona) {
      const payload = await obtenerPayloadDeTest();
      const variable = "CLAVE_DE_CIFRADO_DE_CREDENCIALES";
      const antes = process.env[variable];
      await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
      process.env[variable] = randomBytes(32).toString("base64");
      try {
        const respuesta = await pedir("POST", "/api/cobros/panel/axs/mercado-pago", {
          como: persona,
          json: { credencial: "secretoDeAvisos", valor: "secreto-de-avisos-del-caso-0001" },
        });
        const { secretoDeAvisos } = await payload.findGlobal({ slug: "credenciales-de-mercado-pago", overrideAccess: true });
        return resultadoDe("POST /api/cobros/panel/axs/mercado-pago", respuesta.status, 200, secretoDeAvisos?.terminacion === "0001");
      } finally {
        if (antes === undefined) delete process.env[variable];
        else process.env[variable] = antes;
        await payload.db.drizzle.execute(sql`DELETE FROM "credenciales_de_mercado_pago"`);
      }
    },
  },
  "cobros.ver": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      // La que lee es la cortesía que `crearClienta` le da a cada clienta: una clienta tiene a lo sumo una suscripción viva.
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, limit: 1, depth: 0, overrideAccess: true });
      const suscripcion = docs[0];
      if (!suscripcion) throw new Error("La clienta del caso no tiene suscripción: la fábrica tendría que haberle dado una cortesía.");
      const respuesta = await pedir("GET", "/api/suscripciones", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/suscripciones", respuesta.status, 200, ids.includes(suscripcion.id));
    },
  },
  "cobros.administrar": {
    tipo: "axs",
    async intentar(persona) {
      const aviso = await crearAvisoDePago();
      const respuesta = await pedir("GET", "/api/avisos-de-pago", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/avisos-de-pago", respuesta.status, 200, ids.includes(aviso.id));
    },
  },
  /** Tarea 16: informar la transferencia de un cobro de su cliente (sección 8.3, paso 2). */
  "cobros.pagar": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const cobro = await crearCobro(clienta, { concepto: "mitadDelDiseno", medio: "transferencia", monto: 150000 });
      const respuesta = await pedir("POST", "/api/cobros/panel/transferencias/informar", {
        como: persona,
        json: { cobroId: cobro.id, datos: "Transferí desde el Banco de Formosa." },
      });
      const payload = await obtenerPayloadDeTest();
      const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
      return resultadoDe("POST /api/cobros/panel/transferencias/informar", respuesta.status, 200, guardado.transferencia?.informadaEn != null);
    },
  },
  /** Tarea 21: dar de baja el sitio de su cliente por la ruta del panel (sección 14). La cortesía de la fábrica termina en el momento. */
  "cobros.darDeBaja": {
    tipo: "clienta",
    async intentar(persona, clienta) {
      const respuesta = await pedir("POST", "/api/cobros/panel/baja", { como: persona, json: { nombreDelSitio: clienta.nombre } });
      const payload = await obtenerPayloadDeTest();
      const { docs } = await payload.find({ collection: "suscripciones", where: { clienta: { equals: clienta.id } }, limit: 1, depth: 0, overrideAccess: true });
      return resultadoDe("POST /api/cobros/panel/baja", respuesta.status, 200, docs[0]?.bajaPedidaEn != null);
    },
  },
  /** Tarea 16: confirmar una transferencia informada (sección 8.3, paso 3). */
  "cobros.confirmarTransferencias": {
    tipo: "axs",
    async intentar(persona, clienta) {
      const cobro = await crearCobro(clienta, {
        concepto: "mitadDelDiseno",
        medio: "transferencia",
        monto: 150000,
        transferencia: { informadaEn: new Date().toISOString(), datosQueInformo: "Transferí desde el Banco de Formosa." },
      });
      const respuesta = await pedir("POST", "/api/cobros/panel/transferencias/confirmar", { como: persona, json: { cobroId: cobro.id } });
      const payload = await obtenerPayloadDeTest();
      const guardado = await payload.findByID({ collection: "cobros", id: cobro.id, depth: 0, overrideAccess: true });
      return resultadoDe("POST /api/cobros/panel/transferencias/confirmar", respuesta.status, 200, guardado.estado === "aprobado");
    },
  },
};

const CASOS_DE_ALTAS: Partial<Record<ClavePermiso, CasoDePermiso>> = {
  /** Tarea 5: leer las altas (sección 6 del diseño del alta con vista previa): la colección es de plataforma. */
  "altas.ver": {
    tipo: "axs",
    async intentar(persona) {
      const alta = await crearFilaDeAlta();
      const respuesta = await pedir("GET", "/api/altas?limit=100", { como: persona });
      const ids =
        respuesta.status === 200 ? ((await respuesta.json()) as { docs: Array<{ id: number }> }).docs.map((doc) => doc.id) : [];
      return resultadoDe("GET /api/altas", respuesta.status, 200, ids.includes(alta.id));
    },
  },
  /** Tarea 18: una acción de la ficha del alta en el panel de Axs (sección 12): extender el plazo de una vista previa. */
  "altas.administrar": {
    tipo: "axs",
    async intentar(persona) {
      const venceEl = new Date("2027-03-10T12:00:00-03:00").toISOString();
      const alta = await crearFilaDeAlta({ venceEl });
      const respuesta = await pedir("POST", `/api/altas/panel/${alta.id}/extender`, { como: persona, json: {} });
      const payload = await obtenerPayloadDeTest();
      const guardada = await payload.findByID({ collection: "altas", id: alta.id, depth: 0, overrideAccess: true });
      return resultadoDe("POST /api/altas/panel/:id/extender", respuesta.status, 200, guardada.venceEl !== venceEl);
    },
  },
};

/**
 * Todos los casos. Los grupos de arriba son parciales; que juntos cubran el catálogo entero lo
 * comprueba el primer test.
 */
const CASOS = {
  ...CASOS_DE_CLIENTAS,
  ...CASOS_DE_PERSONAS,
  ...CASOS_DE_PERFILES,
  ...casosDeArchivos("medios", "fotos", "textoAlternativo"),
  ...casosDeArchivos("videos", "videos", "nombre"),
  ...CASOS_DEL_SITIO,
  ...CASOS_DE_PRODUCTOS,
  ...CASOS_DEL_REGISTRO,
  ...CASOS_DE_PARAMETROS,
  ...CASOS_DE_PRECIOS_Y_CUPONES,
  ...CASOS_DE_COBROS,
  ...CASOS_DE_ALTAS,
} as Record<ClavePermiso, CasoDePermiso>;

/**
 * Los permisos que todavía no tienen su par de tests, cada uno con la tarea que lo agrega: el permiso entra al catálogo antes que su
 * regla, que aparece con la colección o el endpoint que lo usa. Cuando una tarea suma el caso, saca la clave de acá; la última tarea
 * del proyecto comprueba que esta lista quedó vacía (el patrón de `PENDIENTES` en `reglas-de-aislamiento.test.ts`). Hoy no
 * espera ninguno (la tarea 3 trajo `altas.ver` y `altas.administrar`; la 5 dio su regla a `altas.ver` y la 18, a `altas.administrar`).
 */
const CASOS_PENDIENTES: Readonly<Record<string, string>> = {};

/** Las claves que puede tener un perfil de ese tipo, sin `permiso` ni las que lo requieren. */
function todasSalvo(permiso: ClavePermiso, tipo: TipoDePersona): ClavePermiso[] {
  const delTipo = tipo === "axs" ? CATALOGO.claves() : CATALOGO.delNivel("clienta");
  return delTipo.filter((clave) => !completarPermisos([clave]).includes(permiso)) as ClavePermiso[];
}

async function clientaDelCaso(caso: CasoDePermiso): Promise<Clienta> {
  return crearClienta(caso.maximoDePersonas ? { maximoDePersonas: caso.maximoDePersonas } : {});
}

async function personaDelCaso(caso: CasoDePermiso, clienta: Clienta, permisos: ClavePermiso[]): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: caso.tipo, permisos });
  return caso.tipo === "axs"
    ? crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] })
    : crearPersona({ tipo: "clienta", alcance: "asignadas", clientas: [clienta], perfiles: [perfil] });
}

describe("permisos por clave", () => {
  it("cada permiso del catálogo tiene su par de tests, o está en la lista de los que esperan el suyo", () => {
    expect([...Object.keys(CASOS), ...Object.keys(CASOS_PENDIENTES)].sort()).toEqual(CATALOGO.claves().sort());
  });

  it("un permiso no está a la vez con su par de tests y en la lista de los pendientes", () => {
    expect(Object.keys(CASOS_PENDIENTES).filter((clave) => clave in CASOS)).toEqual([]);
  });

  for (const [clave, caso] of Object.entries(CASOS) as Array<[ClavePermiso, CasoDePermiso]>) {
    it(`${clave}: sin el permiso se rechaza`, async () => {
      const clienta = await clientaDelCaso(caso);
      const persona = await personaDelCaso(caso, clienta, todasSalvo(clave, caso.tipo));
      expect(await caso.intentar(persona, clienta)).toBe(false);
    });

    it(`${clave}: con el permiso se permite`, async () => {
      const clienta = await clientaDelCaso(caso);
      const persona = await personaDelCaso(caso, clienta, [clave]);
      expect(await caso.intentar(persona, clienta)).toBe(true);
    });
  }
});
