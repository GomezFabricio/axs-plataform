import type { Payload, PayloadRequest } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { Medios } from "@/collections/Medios";
import { Videos } from "@/collections/Videos";
import { SitioSabrina } from "@/globals/SitioSabrina";
import { CATALOGO } from "@/permisos/catalogo";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import type { ClavePermiso } from "@/permisos/catalogo";
import { completarPermisos } from "@/permisos/motor";
import {
  crearAdministradorAxs,
  crearClienta,
  crearPerfil,
  crearPersona,
  imagenDePrueba,
  obtenerPayloadDeTest,
  perfilEditora,
  subirMedio,
  subirVideo,
  videoDePrueba,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { elegirEspacioDe, pedir } from "../soporte/http";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta } from "@/payload-types";

/**
 * Regla 12 del diseño y la entrega de los archivos: de qué clienta es cada foto y cada video, quién
 * puede elegirla o cambiarla, y qué ve el público. Las dos bibliotecas comparten reglas, así que
 * las que valen para las dos corren sobre cada una. Cada rechazo comprueba que no quedó registro.
 */

const MENSAJE_FALTA_CLIENTA = "Hay que elegir de qué clienta es este archivo.";
const MENSAJE_FUERA_DEL_ALCANCE = "Esa clienta no está entre las asignadas.";
const MENSAJE_CLIENTA_INEXISTENTE = "Esa clienta no existe.";

let payload: Payload;
let secuencia = 0;

function textoUnico(prefijo: string): string {
  secuencia += 1;
  return `${prefijo} ${secuencia} ${Date.now()}`;
}

/** Todos los mensajes que trae un error de Payload, también los de cada campo. */
async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as {
    errors?: Array<{ message?: string; data?: { errors?: Array<{ message?: string }> } }>;
  };
  return (cuerpo.errors ?? []).flatMap((error) => [
    error.message ?? "",
    ...(error.data?.errors ?? []).map((delCampo) => delCampo.message ?? ""),
  ]);
}

function idDe(relacion: number | { id: number } | null | undefined): number | undefined {
  return typeof relacion === "object" && relacion !== null ? relacion.id : (relacion ?? undefined);
}

/** Cada biblioteca con lo que cambia entre una y otra. */
interface Biblioteca {
  coleccion: "medios" | "videos";
  /** El nombre de la biblioteca en los permisos (`fotos.editar`, `videos.editar`). */
  recurso: "fotos" | "videos";
  etiqueta: string;
  /** Lo que dice el rechazo cuando el texto obligatorio llega vacío. */
  mensajeTextoVacio: string;
  /** Los artículos de la etiqueta: "la foto", "una foto". */
  el: string;
  un: string;
  /** Campo de texto obligatorio de la biblioteca. */
  campoTexto: "textoAlternativo" | "nombre";
  config: typeof Medios | typeof Videos;
  archivo(): { nombre: string; tipo: string; contenido: Buffer };
  subir(clienta: Clienta, texto: string): Promise<{ id: number; filename?: string | null }>;
}

const BIBLIOTECAS: Biblioteca[] = [
  {
    coleccion: "medios",
    recurso: "fotos",
    etiqueta: "foto",
    mensajeTextoVacio: "El texto alternativo no puede quedar vacío.",
    el: "la",
    un: "una",
    campoTexto: "textoAlternativo",
    config: Medios,
    archivo: () => imagenDePrueba(),
    subir: (clienta, texto) => subirMedio(clienta, texto),
  },
  {
    coleccion: "videos",
    recurso: "videos",
    etiqueta: "video",
    mensajeTextoVacio: "El nombre no puede quedar vacío.",
    el: "el",
    un: "un",
    campoTexto: "nombre",
    config: Videos,
    archivo: () => videoDePrueba(),
    subir: (clienta, texto) => subirVideo(clienta, texto),
  },
];

async function contarConTexto(biblioteca: Biblioteca, texto: string): Promise<number> {
  const { totalDocs } = await payload.count({
    collection: biblioteca.coleccion,
    where: { [biblioteca.campoTexto]: { equals: texto } },
    overrideAccess: true,
  });
  return totalDocs;
}

/** Sube un archivo por HTTP, como lo hace la persona desde el panel. */
function subirPorHttp(
  biblioteca: Biblioteca,
  como: UsuarioDeTest,
  texto: string,
  clienta?: number,
): Promise<Response> {
  return pedir("POST", `/api/${biblioteca.coleccion}`, {
    como,
    archivo: biblioteca.archivo(),
    campos: { [biblioteca.campoTexto]: texto, ...(clienta === undefined ? {} : { clienta }) },
  });
}

async function guardado(biblioteca: Biblioteca, id: number) {
  return payload.findByID({ collection: biblioteca.coleccion, id, depth: 0, overrideAccess: true });
}

/** Los bytes que entrega el CMS para ese archivo. */
async function servido(biblioteca: Biblioteca, filename: string | null | undefined): Promise<Buffer> {
  const respuesta = await pedir("GET", `/api/${biblioteca.coleccion}/file/${filename}`);
  expect(respuesta.status).toBe(200);
  return Buffer.from(await respuesta.arrayBuffer());
}

/**
 * Reemplaza el archivo con una edición en lote (`where`), como `user` esa persona. Por la API las
 * ediciones en lote de las bibliotecas responden 403 (D14 del panel por espacios); el código del
 * servidor todavía puede hacerlas con `overrideAccess: true`, y ahí corren los mismos hooks.
 */
function reemplazarEnLote(biblioteca: Biblioteca, como: UsuarioDeTest, id: number, campos: Record<string, unknown>) {
  const nuevo = biblioteca.archivo();
  return payload.update({
    collection: biblioteca.coleccion as "medios",
    where: { id: { equals: id } },
    data: campos as never,
    file: { data: nuevo.contenido, mimetype: nuevo.tipo, name: nuevo.nombre, size: nuevo.contenido.length },
    overrideAccess: true,
    user: { ...como, collection: "usuarios" },
  });
}

/** Lo que tiene un error de campo de Payload con ese mensaje. */
function conElMensaje(mensaje: string) {
  return { data: { errors: expect.arrayContaining([expect.objectContaining({ message: mensaje })]) } };
}

/** Tras un rechazo: el documento, el nombre del archivo y sus bytes no cambiaron. */
async function verificarSigueIgual(
  biblioteca: Biblioteca,
  id: number,
  antes: { filename?: string | null },
  contenidoAntes: Buffer,
): Promise<void> {
  const despues = await guardado(biblioteca, id);
  expect(despues.filename).toBe(antes.filename);
  expect((await servido(biblioteca, antes.filename)).equals(contenidoAntes)).toBe(true);
}

/** Todas las claves de nivel clienta salvo `permiso` y las que lo requieren. */
function todasLasDeClientaSalvo(permiso: ClavePermiso): ClavePermiso[] {
  return CATALOGO.delNivel("clienta").filter(
    (clave) => !completarPermisos([clave]).includes(permiso),
  ) as ClavePermiso[];
}

describe("archivos por clienta", () => {
  let clientaA: Clienta;
  let clientaB: Clienta;
  let clientaC: Clienta;
  let conDosClientas: UsuarioDeTest;
  let conUnaClienta: UsuarioDeTest;
  let administradora: UsuarioDeTest;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    clientaA = await crearClienta();
    clientaB = await crearClienta();
    clientaC = await crearClienta();
    const editora = await perfilEditora();
    conDosClientas = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaB], perfiles: [editora] });
    conUnaClienta = await crearPersona({ tipo: "clienta", clientas: [clientaA], perfiles: [editora] });
    administradora = await crearAdministradorAxs();
  });

  describe.each(BIBLIOTECAS)("$coleccion", (biblioteca) => {
    it(`quien trabaja para dos clientas elige de cuál es ${biblioteca.el} ${biblioteca.etiqueta} que sube`, async () => {
      const texto = textoUnico("Elegida");

      const respuesta = await subirPorHttp(biblioteca, conDosClientas, texto, clientaB.id);

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: { id: number } };
      expect(idDe((await guardado(biblioteca, doc.id)).clienta)).toBe(clientaB.id);
    });

    // Quien trabaja para dos clientas siempre está en el espacio de una de ellas (DP13): sin decir
    // de cuál es, el archivo queda en la del espacio (DP15), y no en la de menor id.
    it(`quien trabaja para dos clientas y sube ${biblioteca.un} ${biblioteca.etiqueta} sin decir de cuál es lo deja en la de su espacio`, async () => {
      const conDos = await crearPersona({ tipo: "clienta", clientas: [clientaA, clientaB], perfiles: [await perfilEditora()] });
      await elegirEspacioDe(conDos, { tipo: "clienta", clienta: clientaB.id });

      const respuesta = await subirPorHttp(biblioteca, conDos, textoUnico("Sin clienta"));

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: { id: number } };
      expect(idDe((await guardado(biblioteca, doc.id)).clienta)).toBe(clientaB.id);
    });

    it(`quien trabaja para dos clientas no puede subir ${biblioteca.un} ${biblioteca.etiqueta} a una tercera`, async () => {
      const texto = textoUnico("Tercera");

      const respuesta = await subirPorHttp(biblioteca, conDosClientas, texto, clientaC.id);

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(MENSAJE_FUERA_DEL_ALCANCE);
      expect(await contarConTexto(biblioteca, texto)).toBe(0);
    });

    it(`quien administra todas las clientas tiene que decir de cuál es ${biblioteca.el} ${biblioteca.etiqueta}`, async () => {
      const sinClienta = textoUnico("Todas sin clienta");
      const conClienta = textoUnico("Todas con clienta");

      const rechazada = await subirPorHttp(biblioteca, administradora, sinClienta);
      const aceptada = await subirPorHttp(biblioteca, administradora, conClienta, clientaC.id);

      expect(rechazada.status).toBe(400);
      expect(await mensajesDe(rechazada)).toContain(MENSAJE_FALTA_CLIENTA);
      expect(await contarConTexto(biblioteca, sinClienta)).toBe(0);
      expect(aceptada.status).toBe(201);
      const { doc } = (await aceptada.json()) as { doc: { id: number } };
      expect(idDe((await guardado(biblioteca, doc.id)).clienta)).toBe(clientaC.id);
    });

    it(`quien trabaja para una sola clienta sube ${biblioteca.el} ${biblioteca.etiqueta} a la suya, pida lo que pida`, async () => {
      const texto = textoUnico("Una sola");

      const respuesta = await subirPorHttp(biblioteca, conUnaClienta, texto, clientaC.id);

      expect(respuesta.status).toBe(201);
      const { doc } = (await respuesta.json()) as { doc: { id: number } };
      expect(idDe((await guardado(biblioteca, doc.id)).clienta)).toBe(clientaA.id);
    });

    it(`quien trabaja para dos clientas o para todas edita ${biblioteca.el} ${biblioteca.etiqueta} sin tener que repetir la clienta`, async () => {
      for (const quien of [conDosClientas, administradora]) {
        const propio = await biblioteca.subir(clientaB, textoUnico("Edición de texto"));
        const texto = textoUnico("Texto nuevo");

        const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
          como: quien,
          json: { [biblioteca.campoTexto]: texto },
        });

        expect(respuesta.status).toBe(200);
        const actual = await guardado(biblioteca, propio.id);
        expect(idDe(actual.clienta)).toBe(clientaB.id);
        expect(await contarConTexto(biblioteca, texto)).toBe(1);
      }
    });

    it(`quien administra todas las clientas edita ${biblioteca.el} ${biblioteca.etiqueta} que quedó sin clienta`, async () => {
      // Un archivo anterior a las clientas: la regla de elegir clienta es solo para el alta.
      const archivo = biblioteca.archivo();
      const huerfano = await payload.create({
        collection: biblioteca.coleccion as "medios",
        data: { [biblioteca.campoTexto]: textoUnico("Huérfano") } as never,
        file: { data: archivo.contenido, mimetype: archivo.tipo, name: archivo.nombre, size: archivo.contenido.length },
        overrideAccess: true,
      });
      const texto = textoUnico("Huérfano editado");

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${huerfano.id}`, {
        como: administradora,
        json: { [biblioteca.campoTexto]: texto },
      });

      expect(respuesta.status).toBe(200);
      expect(await contarConTexto(biblioteca, texto)).toBe(1);
    });

    it(`quien no tiene clientas no sube ${biblioteca.un} ${biblioteca.etiqueta} ni con la API local sin reglas de acceso`, async () => {
      const sinClientas = await crearPersona({ tipo: "clienta", perfiles: [await perfilEditora()] });
      const texto = textoUnico("Sin clientas");
      const archivo = biblioteca.archivo();

      await expect(
        payload.create({
          collection: biblioteca.coleccion as "medios",
          data: { [biblioteca.campoTexto]: texto, clienta: clientaA.id } as never,
          file: { data: archivo.contenido, mimetype: archivo.tipo, name: archivo.nombre, size: archivo.contenido.length },
          overrideAccess: true,
          user: { ...sinClientas, collection: "usuarios" },
        }),
      ).rejects.toBeInstanceOf(PermisoDenegado);
      expect(await contarConTexto(biblioteca, texto)).toBe(0);
    });

    it(`quien trabaja para dos clientas no puede pasar ${biblioteca.un} ${biblioteca.etiqueta} a una clienta que no tiene`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Para pasar"));

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        json: { clienta: clientaC.id },
      });

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(MENSAJE_FUERA_DEL_ALCANCE);
      expect(idDe((await guardado(biblioteca, propio.id)).clienta)).toBe(clientaA.id);
    });

    it(`quien trabaja para dos clientas puede pasar ${biblioteca.un} ${biblioteca.etiqueta} a otra de las suyas`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Pasa a B"));

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        json: { clienta: clientaB.id },
      });

      expect(respuesta.status).toBe(200);
      expect(idDe((await guardado(biblioteca, propio.id)).clienta)).toBe(clientaB.id);
    });

    it(`la clienta de ${biblioteca.un} ${biblioteca.etiqueta} que llega poblada se juzga por su id, como la suelta`, async () => {
      // El panel y la API local pueden mandar la clienta como documento ({ id, ... }) y no como número.
      const aOtraSuya = await biblioteca.subir(clientaA, textoUnico("Pasa poblada a B"));
      const aUnaAjena = await biblioteca.subir(clientaA, textoUnico("Pasa poblada a C"));

      const permitida = await pedir("PATCH", `/api/${biblioteca.coleccion}/${aOtraSuya.id}`, {
        como: conDosClientas,
        json: { clienta: { id: clientaB.id, nombre: clientaB.nombre } },
      });
      const rechazada = await pedir("PATCH", `/api/${biblioteca.coleccion}/${aUnaAjena.id}`, {
        como: conDosClientas,
        json: { clienta: { id: clientaC.id, nombre: clientaC.nombre } },
      });

      expect(permitida.status).toBe(200);
      expect(idDe((await guardado(biblioteca, aOtraSuya.id)).clienta)).toBe(clientaB.id);
      expect(rechazada.status).toBe(400);
      expect(await mensajesDe(rechazada)).toContain(MENSAJE_FUERA_DEL_ALCANCE);
      expect(idDe((await guardado(biblioteca, aUnaAjena.id)).clienta)).toBe(clientaA.id);
    });

    it(`quien trabaja para dos clientas no puede dejar ${biblioteca.un} ${biblioteca.etiqueta} sin clienta`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Sin dueña"));

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        json: { clienta: null },
      });

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(MENSAJE_FALTA_CLIENTA);
      expect(idDe((await guardado(biblioteca, propio.id)).clienta)).toBe(clientaA.id);
    });

    it(`reemplazar el archivo de ${biblioteca.un} ${biblioteca.etiqueta} y cambiarle la clienta por una que no se tiene se rechaza sin perder el archivo publicado`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Con archivo"));
      const antes = await guardado(biblioteca, propio.id);
      const publicado = await pedir("GET", `/api/${biblioteca.coleccion}/file/${antes.filename}`);
      const contenidoAntes = Buffer.from(await publicado.arrayBuffer());

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        archivo: biblioteca.archivo(),
        campos: { clienta: clientaC.id },
      });

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(MENSAJE_FUERA_DEL_ALCANCE);
      const despues = await guardado(biblioteca, propio.id);
      expect(despues.filename).toBe(antes.filename);
      expect(idDe(despues.clienta)).toBe(clientaA.id);
      const sigue = await pedir("GET", `/api/${biblioteca.coleccion}/file/${antes.filename}`);
      expect(sigue.status).toBe(200);
      expect(Buffer.from(await sigue.arrayBuffer()).equals(contenidoAntes)).toBe(true);
    });

    it(`el mismo reemplazo hecho en lote desde el servidor se rechaza sin perder el archivo publicado`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Con archivo en lote"));
      const antes = await guardado(biblioteca, propio.id);

      await expect(reemplazarEnLote(biblioteca, conDosClientas, propio.id, { clienta: clientaC.id })).rejects.toMatchObject(
        conElMensaje(MENSAJE_FUERA_DEL_ALCANCE),
      );

      expect((await guardado(biblioteca, propio.id)).filename).toBe(antes.filename);
      expect(idDe((await guardado(biblioteca, propio.id)).clienta)).toBe(clientaA.id);
      const sigue = await pedir("GET", `/api/${biblioteca.coleccion}/file/${antes.filename}`);
      expect(sigue.status).toBe(200);
    });

    it(`quien administra todas las clientas no puede pasar ${biblioteca.un} ${biblioteca.etiqueta} a una clienta que no existe sin perder el archivo publicado`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Para la inexistente"));
      const antes = await guardado(biblioteca, propio.id);

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: administradora,
        archivo: biblioteca.archivo(),
        campos: { clienta: 999_999_999 },
      });

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).toContain(MENSAJE_CLIENTA_INEXISTENTE);
      const despues = await guardado(biblioteca, propio.id);
      expect(despues.filename).toBe(antes.filename);
      expect(idDe(despues.clienta)).toBe(clientaA.id);
      const sigue = await pedir("GET", `/api/${biblioteca.coleccion}/file/${antes.filename}`);
      expect(sigue.status).toBe(200);
    });

    it(`una edición interna que trae un archivo nuevo y una clienta que no existe se rechaza, con o sin actor de sistema, sin perder el archivo publicado`, async () => {
      for (const quien of [{ user: ACTOR_DE_SISTEMA }, {}]) {
        const propio = await biblioteca.subir(clientaA, textoUnico("Edición interna"));
        const antes = await guardado(biblioteca, propio.id);
        const nuevo = biblioteca.archivo();

        await expect(
          payload.update({
            collection: biblioteca.coleccion as "medios",
            id: propio.id,
            data: { clienta: 999_999_999 } as never,
            file: { data: nuevo.contenido, mimetype: nuevo.tipo, name: nuevo.nombre, size: nuevo.contenido.length },
            overrideAccess: true,
            ...quien,
          }),
        ).rejects.toMatchObject({ data: { errors: [{ message: MENSAJE_CLIENTA_INEXISTENTE }] } });

        const despues = await guardado(biblioteca, propio.id);
        expect(despues.filename).toBe(antes.filename);
        const sigue = await pedir("GET", `/api/${biblioteca.coleccion}/file/${antes.filename}`);
        expect(sigue.status).toBe(200);
      }
    });

    describe.each([
      { valor: "", descripcion: "vacío" },
      { valor: "   ", descripcion: "solo espacios" },
      { valor: null, descripcion: "nulo" },
    ])("con el texto obligatorio $descripcion", ({ valor }) => {
      it(`reemplazar el archivo de ${biblioteca.un} ${biblioteca.etiqueta} se rechaza sin perder el archivo publicado`, async () => {
        const propio = await biblioteca.subir(clientaA, textoUnico("Texto a vaciar"));
        const antes = await guardado(biblioteca, propio.id);
        const contenidoAntes = await servido(biblioteca, antes.filename);

        const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
          como: conDosClientas,
          archivo: biblioteca.archivo(),
          campos: { [biblioteca.campoTexto]: valor },
        });

        expect(respuesta.status).toBe(400);
        expect(await mensajesDe(respuesta)).toContain(biblioteca.mensajeTextoVacio);
        await verificarSigueIgual(biblioteca, propio.id, antes, contenidoAntes);
      });

      it(`el mismo reemplazo hecho en lote desde el servidor se rechaza sin perder el archivo publicado`, async () => {
        const propio = await biblioteca.subir(clientaA, textoUnico("Texto a vaciar en lote"));
        const antes = await guardado(biblioteca, propio.id);
        const contenidoAntes = await servido(biblioteca, antes.filename);

        await expect(
          reemplazarEnLote(biblioteca, conDosClientas, propio.id, { [biblioteca.campoTexto]: valor }),
        ).rejects.toMatchObject(conElMensaje(biblioteca.mensajeTextoVacio));
        await verificarSigueIgual(biblioteca, propio.id, antes, contenidoAntes);
      });
    });

    it(`vaciar el texto de ${biblioteca.un} ${biblioteca.etiqueta} sin reemplazar el archivo lo valida Payload, no este rechazo`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Texto sin archivo"));

      const respuesta = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        json: { [biblioteca.campoTexto]: "" },
      });

      expect(respuesta.status).toBe(400);
      expect(await mensajesDe(respuesta)).not.toContain(biblioteca.mensajeTextoVacio);
    });

    it(`reemplazar el archivo de ${biblioteca.un} ${biblioteca.etiqueta} con un texto válido, o sin tocar el texto, se permite`, async () => {
      const propio = await biblioteca.subir(clientaA, textoUnico("Texto válido"));
      const texto = textoUnico("Texto del reemplazo");

      const conTexto = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        archivo: biblioteca.archivo(),
        campos: { [biblioteca.campoTexto]: texto },
      });
      const sinTexto = await pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
        como: conDosClientas,
        archivo: biblioteca.archivo(),
        campos: {},
      });

      expect(conTexto.status).toBe(200);
      expect(sinTexto.status).toBe(200);
      expect(await contarConTexto(biblioteca, texto)).toBe(1);
    });

    describe("la existencia de una clienta no se revela a quien no puede elegirla", () => {
      /** El mismo reemplazo con una clienta que no existe y con una que sí: lo que contesta el CMS. */
      async function parDeRespuestas(como?: UsuarioDeTest, de: Clienta = clientaA) {
        const propio = await biblioteca.subir(de, textoUnico("Oráculo"));
        const intentar = (clienta: number) =>
          pedir("PATCH", `/api/${biblioteca.coleccion}/${propio.id}`, {
            ...(como ? { como } : {}),
            archivo: biblioteca.archivo(),
            campos: { clienta },
          });
        const inexistente = await intentar(999_999_999);
        const existente = await intentar(clientaC.id);
        return { propio, inexistente, existente };
      }

      it(`sin sesión, una clienta que no existe y una que sí reciben la misma respuesta`, async () => {
        const { inexistente, existente } = await parDeRespuestas();

        expect(inexistente.status).toBe(403);
        expect(existente.status).toBe(inexistente.status);
        const cuerpoInexistente = await inexistente.text();
        expect(cuerpoInexistente).toBe(await existente.text());
        expect(cuerpoInexistente).not.toContain(MENSAJE_CLIENTA_INEXISTENTE);
      });

      it(`quien trabaja para una sola clienta ve lo mismo con una clienta que no existe y con una que sí, y la clienta no cambia`, async () => {
        const { propio, inexistente, existente } = await parDeRespuestas(conUnaClienta);

        expect(inexistente.status).toBe(200);
        expect(existente.status).toBe(200);
        expect(await inexistente.text()).not.toContain(MENSAJE_CLIENTA_INEXISTENTE);
        expect(idDe((await guardado(biblioteca, propio.id)).clienta)).toBe(clientaA.id);
      });

      it.each([
        { descripcion: "una sola clienta", clientas: () => [clientaA], estado: 403 },
        { descripcion: "dos clientas", clientas: () => [clientaA, clientaB], estado: 400 },
      ])(
        `quien trabaja para $descripcion y no puede editar ${biblioteca.un} ${biblioteca.etiqueta} recibe la misma negativa con una clienta que no existe y con una que sí`,
        async ({ clientas, estado }) => {
          const sinEditar = await crearPersona({
            tipo: "clienta",
            clientas: clientas(),
            perfiles: [
              await crearPerfil({
                tipo: "clienta",
                permisos: CATALOGO.delNivel("clienta").filter(
                  (clave) => !completarPermisos([clave]).includes(`${biblioteca.recurso}.editar`),
                ) as ClavePermiso[],
              }),
            ],
          });

          const { inexistente, existente } = await parDeRespuestas(sinEditar);

          expect(inexistente.status).toBe(estado);
          expect(existente.status).toBe(estado);
          const cuerpoInexistente = await inexistente.text();
          expect(cuerpoInexistente).toBe(await existente.text());
          expect(cuerpoInexistente).not.toContain(MENSAJE_CLIENTA_INEXISTENTE);
        },
      );
    });

    it(`las opciones de clienta de ${biblioteca.un} ${biblioteca.etiqueta} son las del alcance`, async () => {
      const campo = biblioteca.config.fields.find((f) => "name" in f && f.name === "clienta");
      if (!campo || campo.type !== "relationship" || typeof campo.filterOptions !== "function") {
        throw new Error("El campo clienta no tiene filterOptions");
      }
      const sinClientas = await crearPersona({ tipo: "clienta", perfiles: [await perfilEditora()] });
      const opcionesDe = async (usuario?: UsuarioDeTest) =>
        campo.filterOptions instanceof Function
          ? campo.filterOptions({
              id: 0,
              blockData: {},
              data: {},
              siblingData: {},
              relationTo: "clientas",
              user: (usuario && { ...usuario, collection: "usuarios" }) as never,
              req: { user: usuario && { ...usuario, collection: "usuarios" }, payload } as unknown as PayloadRequest,
            })
          : undefined;

      expect(await opcionesDe(conDosClientas)).toEqual({ id: { in: [clientaA.id, clientaB.id] } });
      expect(await opcionesDe(conUnaClienta)).toEqual({ id: { in: [clientaA.id] } });
      expect(await opcionesDe(administradora)).toBe(true);
      expect(await opcionesDe(sinClientas)).toBe(false);
      // Sin persona (la carga inicial, las llamadas internas) no restringe.
      expect(await opcionesDe()).toBe(true);
    });

    it(`solo quien tiene todas o más de una clienta puede elegir la clienta de ${biblioteca.un} ${biblioteca.etiqueta}`, async () => {
      const campo = biblioteca.config.fields.find((f) => "name" in f && f.name === "clienta");
      if (!campo || campo.type !== "relationship") throw new Error("Falta el campo clienta");
      const sinClientas = await crearPersona({ tipo: "clienta", perfiles: [await perfilEditora()] });
      const puedeElegir = async (usuario: UsuarioDeTest, operacion: "create" | "update") => {
        const acceso = campo.access?.[operacion];
        if (!acceso) throw new Error(`El campo clienta no tiene acceso de ${operacion}`);
        return acceso({
          req: { user: { ...usuario, collection: "usuarios" }, payload } as unknown as PayloadRequest,
        } as Parameters<typeof acceso>[0]);
      };

      for (const operacion of ["create", "update"] as const) {
        expect(await puedeElegir(conDosClientas, operacion)).toBe(true);
        expect(await puedeElegir(administradora, operacion)).toBe(true);
        expect(await puedeElegir(conUnaClienta, operacion)).toBe(false);
        expect(await puedeElegir(sinClientas, operacion)).toBe(false);
      }
    });
  });

  it("el archivo de una foto se entrega aunque quien lo pide tenga sesión de otra clienta", async () => {
    const otra = await crearClienta();
    const deOtra = await crearPersona({ tipo: "clienta", clientas: [otra], perfiles: [await perfilEditora()] });
    const foto = await subirMedio(clientaA, textoUnico("Foto de A"));

    const conSesionDeOtra = await pedir("GET", `/api/medios/file/${foto.filename}`, { como: deOtra });
    const sinSesion = await pedir("GET", `/api/medios/file/${foto.filename}`);

    expect(conSesionDeOtra.status).toBe(200);
    expect(sinSesion.status).toBe(200);
  });

  it("el archivo de un video se entrega aunque quien lo pide tenga sesión de otra clienta", async () => {
    const otra = await crearClienta();
    const deOtra = await crearPersona({ tipo: "clienta", clientas: [otra], perfiles: [await perfilEditora()] });
    const video = await subirVideo(clientaA, textoUnico("Video de A"));

    const conSesionDeOtra = await pedir("GET", `/api/videos/file/${video.filename}`, { como: deOtra });

    expect(conSesionDeOtra.status).toBe(200);
  });

  it("la lista de fotos de una persona de otra clienta no trae las de esta", async () => {
    const otra = await crearClienta();
    const deOtra = await crearPersona({ tipo: "clienta", clientas: [otra], perfiles: [await perfilEditora()] });
    const foto = await subirMedio(clientaA, textoUnico("Foto que no es de otra"));

    const respuesta = await pedir("GET", "/api/medios", { como: deOtra });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    expect(docs.map((doc) => doc.id)).not.toContain(foto.id);
  });
});

describe("el selector de clienta no queda vacío", () => {
  // Quien sube o edita una foto o un video, o crea o edita a una persona, elige la clienta entre las
  // suyas: el panel las pide a `/api/clientas`. Sin `clientas.ver` en el perfil, igual las lee.
  const QUIENES_ELIGEN: ClavePermiso[] = [
    "fotos.subir",
    "fotos.editar",
    "videos.subir",
    "videos.editar",
    "personas.crear",
    "personas.editar",
  ];

  it.each(QUIENES_ELIGEN)("con %s y varias clientas, sin clientas.ver en el perfil, lee sus clientas y solo esas", async (clave) => {
    const payload = await obtenerPayloadDeTest();
    const [una, otra, ajena] = [await crearClienta(), await crearClienta(), await crearClienta()];
    const perfil = await crearPerfil({ tipo: "clienta", permisos: [clave] });
    // Como un perfil guardado antes de que la clave requiriera `clientas.ver`: sin los hooks que lo
    // completan al guardar. Lo que falta lo cierra el motor al evaluar.
    await payload.db.updateOne({ collection: "perfiles", id: perfil.id, data: { permisos: [clave] }, returning: false });
    const guardado = await payload.findByID({ collection: "perfiles", id: perfil.id, overrideAccess: true });
    expect(guardado.permisos).toEqual([clave]);
    const persona = await crearPersona({ tipo: "clienta", clientas: [una, otra], perfiles: [perfil] });

    const respuesta = await pedir("GET", "/api/clientas?limit=1000", { como: persona });

    expect(respuesta.status).toBe(200);
    const { docs } = (await respuesta.json()) as { docs: Array<{ id: number }> };
    const ids = docs.map((doc) => doc.id);
    expect(ids.sort()).toEqual([una.id, otra.id].sort());
    expect(ids).not.toContain(ajena.id);
  });
});

describe("menú del panel para fotos, videos y contenido del sitio", () => {
  let clienta: Clienta;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    clienta = await crearClienta();
  });

  const OCULTADORES = [
    { nombre: "Fotos", permiso: "fotos.ver" as const, hidden: Medios.admin?.hidden },
    { nombre: "Videos", permiso: "videos.ver" as const, hidden: Videos.admin?.hidden },
    { nombre: "Contenido del sitio", permiso: "sitio.ver" as const, hidden: SitioSabrina.admin?.hidden },
  ];

  it.each(OCULTADORES)("oculta $nombre a quien no tiene $permiso y lo muestra a quien sí", async (caso) => {
    if (typeof caso.hidden !== "function") throw new Error(`${caso.nombre} no tiene admin.hidden`);
    const sin = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: todasLasDeClientaSalvo(caso.permiso) })],
    });
    const con = await crearPersona({
      tipo: "clienta",
      clientas: [clienta],
      perfiles: [await crearPerfil({ tipo: "clienta", permisos: [caso.permiso] })],
    });

    expect(caso.hidden({ user: { ...sin, collection: "usuarios" } as never })).toBe(true);
    expect(caso.hidden({ user: { ...con, collection: "usuarios" } as never })).toBe(false);
  });
});

describe("contenido del sitio: la clienta del sitio", () => {
  let sabrina: Clienta;
  let otra: Clienta;
  let deSabrina: UsuarioDeTest;
  let deOtra: UsuarioDeTest;
  let conSabrinaYOtra: UsuarioDeTest;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    await seedSabrina(payload);
    const { docs } = await payload.find({
      collection: "clientas",
      where: { slug: { equals: "sabrina" } },
      limit: 1,
      overrideAccess: true,
    });
    sabrina = docs[0]!;
    otra = await crearClienta();
    const editora = await perfilEditora();
    deSabrina = await crearPersona({ tipo: "clienta", clientas: [sabrina], perfiles: [editora] });
    deOtra = await crearPersona({ tipo: "clienta", clientas: [otra], perfiles: [editora] });
    conSabrinaYOtra = await crearPersona({ tipo: "clienta", clientas: [sabrina, otra], perfiles: [editora] });
  }, 120_000);

  it("quien tiene el permiso y es de la clienta del sitio lo lee y lo edita", async () => {
    const lectura = await pedir("GET", "/api/globals/sitio-sabrina", { como: deSabrina });
    const nombre = textoUnico("Nombre del sitio");
    const edicion = await pedir("POST", "/api/globals/sitio-sabrina", {
      como: deSabrina,
      json: { config: { nombre } },
    });

    expect(lectura.status).toBe(200);
    expect(edicion.status).toBe(200);
    const sitio = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(sitio.config.nombre).toBe(nombre);
  });

  it("quien tiene el permiso pero es de otra clienta no lo lee ni lo edita", async () => {
    const antes = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });

    const lectura = await pedir("GET", "/api/globals/sitio-sabrina", { como: deOtra });
    const edicion = await pedir("POST", "/api/globals/sitio-sabrina", {
      como: deOtra,
      json: { config: { nombre: textoUnico("Intruso") } },
    });

    expect(lectura.status).toBe(403);
    expect(edicion.status).toBe(403);
    const despues = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(despues.config.nombre).toBe(antes.config.nombre);
  });

  it("quien trabaja para la clienta del sitio y para otra lo lee y lo edita", async () => {
    const nombre = textoUnico("Nombre desde dos clientas");

    const lectura = await pedir("GET", "/api/globals/sitio-sabrina", { como: conSabrinaYOtra });
    const edicion = await pedir("POST", "/api/globals/sitio-sabrina", {
      como: conSabrinaYOtra,
      json: { config: { nombre } },
    });

    expect(lectura.status).toBe(200);
    expect(edicion.status).toBe(200);
    expect((await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true })).config.nombre).toBe(nombre);
  });

  it("quien administra todas las clientas lo edita", async () => {
    const nombre = textoUnico("Nombre desde Axs");
    const administradora = await crearAdministradorAxs();

    const edicion = await pedir("POST", "/api/globals/sitio-sabrina", {
      como: administradora,
      json: { config: { nombre } },
    });

    expect(edicion.status).toBe(200);
    expect((await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true })).config.nombre).toBe(nombre);
  });
});
