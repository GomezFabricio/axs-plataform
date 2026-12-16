import { existsSync } from "node:fs";
import path from "node:path";
import { Forbidden, NotFound } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { SitioSabrinaSchema } from "@axs/cms-client";
import { MAXIMO_DE_PERSONAS_INICIAL } from "@/collections/Clientas";
import { seedSabrina } from "@/seed/sabrina";
import type { Clienta, Medio, SitioSabrina, Video } from "@/payload-types";
import {
  accesoDe,
  clientasDe,
  crearAdministradorAxs,
  crearClienta,
  crearEditora,
  datosDeAccesoTotal,
  imagenDePrueba,
  intentarVolverseAdministradora,
  obtenerPayloadDeTest,
  subirMedio,
  subirVideo,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * Aislamiento entre clientas: lo que una editora puede ver y tocar de otra. Las operaciones van
 * por la API local con las reglas de acceso activas (`overrideAccess: false`) y el usuario que
 * corresponde; sin usuario es el caso "sin sesión". Las escrituras sin sesión se prueban además
 * por HTTP, que es por donde llegan de verdad. Para comprobar que un dato no cambió o no se
 * borró se lo vuelve a leer con `overrideAccess: true`.
 */

const CLAVE_NUEVA = "clave-cambiada-sin-sesion-2026";

let payload: Payload;

/** El id de una relación puede venir como número o como documento poblado. */
function idDe(relacion: number | { id: number } | null | undefined): number | undefined {
  return typeof relacion === "object" && relacion !== null ? relacion.id : (relacion ?? undefined);
}

/** Opciones que hacen correr las reglas de acceso reales como ese usuario (o sin sesión). */
function como(usuario?: UsuarioDeTest) {
  return {
    overrideAccess: false as const,
    ...(usuario ? { user: { ...usuario, collection: "usuarios" as const } } : {}),
  };
}

/** Lee el estado actual de la usuaria en la base, como lo vería su próximo inicio de sesión. */
async function recargar(usuaria: UsuarioDeTest): Promise<UsuarioDeTest> {
  const actual = await payload.findByID({
    collection: "usuarios",
    id: usuaria.id,
    overrideAccess: true,
  });
  return { ...actual, clave: usuaria.clave };
}

async function contarMedios(): Promise<number> {
  const { totalDocs } = await payload.count({ collection: "medios", overrideAccess: true });
  return totalDocs;
}

/** Ruta del archivo del medio en la carpeta de medios del archivo de test. */
function archivoDe(medio: Medio): string {
  return path.join(process.env["MEDIA_DIR"]!, medio.filename!);
}

describe("aislamiento entre clientas", () => {
  let clientaA: Clienta;
  let clientaB: Clienta;
  let editoraA: UsuarioDeTest;
  let editoraB: UsuarioDeTest;
  let editoraSinClienta: UsuarioDeTest;
  let administradora: UsuarioDeTest;
  let medioA: Medio;
  let medioB: Medio;

  beforeAll(async () => {
    payload = await obtenerPayloadDeTest();
    clientaA = await crearClienta({ nombre: "Clienta A", slug: "aislamiento-a" });
    clientaB = await crearClienta({ nombre: "Clienta B", slug: "aislamiento-b" });
    editoraA = await crearEditora(clientaA);
    editoraB = await crearEditora(clientaB);
    editoraSinClienta = await crearEditora();
    administradora = await crearAdministradorAxs();
    medioA = await subirMedio(clientaA, "Foto de A");
    medioB = await subirMedio(clientaB, "Foto de B");
  });

  describe("editora de una clienta, sobre las clientas", () => {
    it("al listar clientas ve solo la suya", async () => {
      const { docs } = await payload.find({ collection: "clientas", ...como(editoraA) });
      expect(docs.map((d) => d.id)).toEqual([clientaA.id]);
    });

    it("no puede leer otra clienta por id", async () => {
      await expect(
        payload.findByID({ collection: "clientas", id: clientaB.id, ...como(editoraA) }),
      ).rejects.toBeInstanceOf(NotFound);
    });

    it("no puede crear una clienta", async () => {
      await expect(
        payload.create({
          collection: "clientas",
          data: { nombre: "Intrusa", slug: "aislamiento-intrusa", maximoDePersonas: MAXIMO_DE_PERSONAS_INICIAL },
          ...como(editoraA),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      const { totalDocs } = await payload.count({
        collection: "clientas",
        where: { slug: { equals: "aislamiento-intrusa" } },
        overrideAccess: true,
      });
      expect(totalDocs).toBe(0);
    });

    it("no puede editar ni la suya ni otra clienta", async () => {
      // Clientas y editora propias del test: si la regla cayera, no se pisan las fixtures de los demás.
      const propia = await crearClienta();
      const ajena = await crearClienta();
      const editora = await crearEditora(propia);
      for (const clienta of [propia, ajena]) {
        await expect(
          payload.update({
            collection: "clientas",
            id: clienta.id,
            data: { nombre: "Nombre cambiado" },
            ...como(editora),
          }),
        ).rejects.toBeInstanceOf(Forbidden);
        const actual = await payload.findByID({
          collection: "clientas",
          id: clienta.id,
          overrideAccess: true,
        });
        expect(actual.nombre).toBe(clienta.nombre);
      }
    });

    it("no puede borrar ni la suya ni otra clienta", async () => {
      const propia = await crearClienta();
      const ajena = await crearClienta();
      const editora = await crearEditora(propia);
      for (const clienta of [propia, ajena]) {
        await expect(
          payload.delete({ collection: "clientas", id: clienta.id, ...como(editora) }),
        ).rejects.toBeInstanceOf(Forbidden);
        const sigue = await payload.findByID({
          collection: "clientas",
          id: clienta.id,
          overrideAccess: true,
        });
        expect(sigue.id).toBe(clienta.id);
      }
    });
  });

  describe("editora de una clienta, sobre los usuarios", () => {
    it("al listar usuarios ve solo los de su clienta", async () => {
      const { docs } = await payload.find({ collection: "usuarios", ...como(editoraA) });
      expect(docs.map((d) => d.id)).toContain(editoraA.id);
      expect(docs.map((d) => d.id)).not.toContain(editoraB.id);
      expect(docs.map((d) => clientasDe(d))).toEqual(docs.map(() => [clientaA.id]));
    });

    it("no puede leer a la editora de otra clienta", async () => {
      await expect(
        payload.findByID({ collection: "usuarios", id: editoraB.id, ...como(editoraA) }),
      ).rejects.toBeInstanceOf(NotFound);
    });

    it("no puede editar a la editora de otra clienta", async () => {
      const ajena = await crearEditora(clientaB);
      await expect(
        payload.update({
          collection: "usuarios",
          id: ajena.id,
          data: { email: "cambiado@prueba.test" },
          ...como(editoraA),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      const actual = await payload.findByID({
        collection: "usuarios",
        id: ajena.id,
        overrideAccess: true,
      });
      expect(actual.email).toBe(ajena.email);
    });

    it("no puede borrar un usuario", async () => {
      // Usuarias propias del test: la actora, una compañera de su clienta y una de otra clienta.
      const actora = await crearEditora(clientaA);
      const companiera = await crearEditora(clientaA);
      const ajena = await crearEditora(clientaB);
      for (const usuario of [actora, companiera, ajena]) {
        await expect(
          payload.delete({ collection: "usuarios", id: usuario.id, ...como(actora) }),
        ).rejects.toBeInstanceOf(Forbidden);
        const sigue = await payload.findByID({
          collection: "usuarios",
          id: usuario.id,
          overrideAccess: true,
        });
        expect(sigue.id).toBe(usuario.id);
      }
    });
  });

  describe("editora de una clienta, sobre los medios", () => {
    it("al listar medios ve solo los de su clienta", async () => {
      const { docs } = await payload.find({ collection: "medios", ...como(editoraA) });
      expect(docs.map((d) => d.id)).toContain(medioA.id);
      expect(docs.map((d) => d.id)).not.toContain(medioB.id);
      expect(docs.every((d) => idDe(d.clienta) === clientaA.id)).toBe(true);
    });

    it("no puede leer el medio de otra clienta", async () => {
      await expect(
        payload.findByID({ collection: "medios", id: medioB.id, ...como(editoraA) }),
      ).rejects.toBeInstanceOf(NotFound);
    });

    it("no puede editar el medio de otra clienta", async () => {
      const ajeno = await subirMedio(clientaB, "Foto ajena para editar");
      await expect(
        payload.update({
          collection: "medios",
          id: ajeno.id,
          data: { textoAlternativo: "Texto cambiado" },
          ...como(editoraA),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      const actual = await payload.findByID({
        collection: "medios",
        id: ajeno.id,
        overrideAccess: true,
      });
      expect(actual.textoAlternativo).toBe("Foto ajena para editar");
    });

    it("no puede borrar el medio de otra clienta, que sigue existiendo", async () => {
      const ajeno = await subirMedio(clientaB, "Foto ajena para borrar");
      await expect(
        payload.delete({ collection: "medios", id: ajeno.id, ...como(editoraA) }),
      ).rejects.toBeInstanceOf(Forbidden);
      const sigue = await payload.findByID({
        collection: "medios",
        id: ajeno.id,
        overrideAccess: true,
      });
      expect(sigue.id).toBe(ajeno.id);
    });

    it("un medio que sube sin indicar clienta queda asignado a la suya", async () => {
      const imagen = imagenDePrueba();
      const medio = await payload.create({
        collection: "medios",
        data: { textoAlternativo: "Sin clienta indicada" },
        file: {
          data: imagen.contenido,
          mimetype: imagen.tipo,
          name: imagen.nombre,
          size: imagen.contenido.length,
        },
        ...como(editoraA),
      });
      const guardado = await payload.findByID({
        collection: "medios",
        id: medio.id,
        overrideAccess: true,
      });
      expect(idDe(guardado.clienta)).toBe(clientaA.id);
    });

    it("un medio que sube indicando otra clienta queda asignado a la suya", async () => {
      const imagen = imagenDePrueba();
      const medio = await payload.create({
        collection: "medios",
        data: { textoAlternativo: "Con clienta ajena", clienta: clientaB.id },
        file: {
          data: imagen.contenido,
          mimetype: imagen.tipo,
          name: imagen.nombre,
          size: imagen.contenido.length,
        },
        ...como(editoraA),
      });
      const guardado = await payload.findByID({
        collection: "medios",
        id: medio.id,
        overrideAccess: true,
      });
      expect(idDe(guardado.clienta)).toBe(clientaA.id);
    });

    it("no puede pasar su medio a otra clienta al editarlo", async () => {
      const propio = await subirMedio(clientaA, "Medio propio");
      await payload.update({
        collection: "medios",
        id: propio.id,
        data: { textoAlternativo: "Editado", clienta: clientaB.id },
        ...como(editoraA),
      });
      const guardado = await payload.findByID({
        collection: "medios",
        id: propio.id,
        overrideAccess: true,
      });
      expect(guardado.textoAlternativo).toBe("Editado");
      expect(idDe(guardado.clienta)).toBe(clientaA.id);
    });
  });

  describe("editora que intenta ampliar su propio acceso", () => {
    it("no puede cambiar su clienta al editarse a sí misma", async () => {
      const editora = await crearEditora(clientaA);
      await payload.update({
        collection: "usuarios",
        id: editora.id,
        data: { clientas: [clientaB.id] },
        ...como(editora),
      });
      const guardada = await payload.findByID({
        collection: "usuarios",
        id: editora.id,
        overrideAccess: true,
      });
      expect(clientasDe(guardada)).toEqual([clientaA.id]);
    });

    it("no consigue acceso a otras clientas al editarse a sí misma", async () => {
      const editora = await crearEditora(clientaA);
      await intentarVolverseAdministradora(editora);

      // Se vuelve a leer a la usuaria de la base: así se ve lo que quedó guardado de verdad.
      const actual = await recargar(editora);
      const { docs } = await payload.find({ collection: "clientas", ...como(actual) });
      expect(docs.map((d) => d.id)).toEqual([clientaA.id]);
      await expect(
        payload.findByID({ collection: "clientas", id: clientaB.id, ...como(actual) }),
      ).rejects.toBeInstanceOf(NotFound);
      await expect(
        payload.findByID({ collection: "medios", id: medioB.id, ...como(actual) }),
      ).rejects.toBeInstanceOf(NotFound);
    });
  });

  describe("editora sin clienta asignada", () => {
    it("no puede listar clientas", async () => {
      await expect(
        payload.find({ collection: "clientas", ...como(editoraSinClienta) }),
      ).rejects.toBeInstanceOf(Forbidden);
    });

    it("no puede listar usuarios", async () => {
      await expect(
        payload.find({ collection: "usuarios", ...como(editoraSinClienta) }),
      ).rejects.toBeInstanceOf(Forbidden);
    });

    it("no puede listar medios", async () => {
      await expect(
        payload.find({ collection: "medios", ...como(editoraSinClienta) }),
      ).rejects.toBeInstanceOf(Forbidden);
    });

    it("no puede subir un medio y no se crea ninguno", async () => {
      const antes = await contarMedios();
      const imagen = imagenDePrueba();
      await expect(
        payload.create({
          collection: "medios",
          data: { textoAlternativo: "Subido sin clienta" },
          file: {
            data: imagen.contenido,
            mimetype: imagen.tipo,
            name: imagen.nombre,
            size: imagen.contenido.length,
          },
          ...como(editoraSinClienta),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      expect(await contarMedios()).toBe(antes);
    });

    it("no puede editar un medio existente", async () => {
      const medio = await subirMedio(await crearClienta(), "Medio que no se edita");
      await expect(
        payload.update({
          collection: "medios",
          id: medio.id,
          data: { textoAlternativo: "Texto cambiado" },
          ...como(editoraSinClienta),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      const actual = await payload.findByID({ collection: "medios", id: medio.id, overrideAccess: true });
      expect(actual.textoAlternativo).toBe("Medio que no se edita");
    });

    it("no puede borrar un medio existente, que sigue con su archivo", async () => {
      const medio = await subirMedio(await crearClienta(), "Medio que no se borra");
      await expect(
        payload.delete({ collection: "medios", id: medio.id, ...como(editoraSinClienta) }),
      ).rejects.toBeInstanceOf(Forbidden);
      const sigue = await payload.findByID({ collection: "medios", id: medio.id, overrideAccess: true });
      expect(sigue.id).toBe(medio.id);
      expect(existsSync(archivoDe(medio))).toBe(true);
    });

    it("no puede editar a un usuario existente", async () => {
      const usuaria = await crearEditora(await crearClienta());
      await expect(
        payload.update({
          collection: "usuarios",
          id: usuaria.id,
          data: { email: "cambiado-sin-clienta@prueba.test" },
          ...como(editoraSinClienta),
        }),
      ).rejects.toBeInstanceOf(Forbidden);
      const actual = await recargar(usuaria);
      expect(actual.email).toBe(usuaria.email);
    });

    it("no puede borrar a un usuario existente", async () => {
      const usuaria = await crearEditora(await crearClienta());
      await expect(
        payload.delete({ collection: "usuarios", id: usuaria.id, ...como(editoraSinClienta) }),
      ).rejects.toBeInstanceOf(Forbidden);
      const sigue = await recargar(usuaria);
      expect(sigue.id).toBe(usuaria.id);
    });
  });

  describe("administradora de Axs", () => {
    it("al listar clientas ve a todas", async () => {
      const { docs } = await payload.find({
        collection: "clientas",
        limit: 100,
        ...como(administradora),
      });
      const ids = docs.map((d) => d.id);
      expect(ids).toContain(clientaA.id);
      expect(ids).toContain(clientaB.id);
    });

    it("al listar medios ve los de todas las clientas", async () => {
      const { docs } = await payload.find({
        collection: "medios",
        limit: 100,
        ...como(administradora),
      });
      const ids = docs.map((d) => d.id);
      expect(ids).toContain(medioA.id);
      expect(ids).toContain(medioB.id);
    });

    it("puede editar una clienta", async () => {
      const clienta = await crearClienta();
      await payload.update({
        collection: "clientas",
        id: clienta.id,
        data: { nombre: "Nombre cambiado por Axs" },
        ...como(administradora),
      });
      const actual = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
      expect(actual.nombre).toBe("Nombre cambiado por Axs");
    });

    it("puede borrar una clienta", async () => {
      const clienta = await crearClienta();
      await payload.delete({ collection: "clientas", id: clienta.id, ...como(administradora) });
      const { totalDocs } = await payload.count({
        collection: "clientas",
        where: { id: { equals: clienta.id } },
        overrideAccess: true,
      });
      expect(totalDocs).toBe(0);
    });

    it("puede borrar un usuario", async () => {
      const usuaria = await crearEditora(await crearClienta());
      await payload.delete({ collection: "usuarios", id: usuaria.id, ...como(administradora) });
      const { totalDocs } = await payload.count({
        collection: "usuarios",
        where: { id: { equals: usuaria.id } },
        overrideAccess: true,
      });
      expect(totalDocs).toBe(0);
    });
  });

  describe("sin sesión", () => {
    it("no puede listar clientas", async () => {
      await expect(payload.find({ collection: "clientas", ...como() })).rejects.toBeInstanceOf(
        Forbidden,
      );
    });

    it("no puede listar usuarios", async () => {
      await expect(payload.find({ collection: "usuarios", ...como() })).rejects.toBeInstanceOf(
        Forbidden,
      );
    });

    it("puede listar medios, pero ningún medio revela a qué clienta pertenece", async () => {
      const { docs } = await payload.find({ collection: "medios", limit: 100, ...como() });
      expect(docs.map((d) => d.id)).toEqual(expect.arrayContaining([medioA.id, medioB.id]));
      for (const doc of docs) {
        expect(doc).not.toHaveProperty("clienta");
      }
    });

    it("por HTTP, filtrar los medios por clienta se rechaza con 400 y no devuelve ninguno", async () => {
      // El medio de A existe: si el filtro por clienta se aplicara sin sesión, lo devolvería.
      const respuesta = await pedir("GET", `/api/medios?where[clienta][equals]=${clientaA.id}`);

      expect(respuesta.status).toBe(400);
      const cuerpo = (await respuesta.json()) as { docs?: unknown[] };
      expect(cuerpo.docs ?? []).toHaveLength(0);
    });
  });

  describe("sin sesión, por HTTP, no se puede modificar nada", () => {
    it("POST /api/clientas se rechaza con 403 y no crea la clienta", async () => {
      const respuesta = await pedir("POST", "/api/clientas", {
        json: { nombre: "Clienta sin sesión", slug: "aislamiento-sin-sesion" },
      });
      expect(respuesta.status).toBe(403);
      const { totalDocs } = await payload.count({
        collection: "clientas",
        where: { slug: { equals: "aislamiento-sin-sesion" } },
        overrideAccess: true,
      });
      expect(totalDocs).toBe(0);
    });

    it("PATCH /api/clientas/:id se rechaza con 403 y la clienta queda igual", async () => {
      const clienta = await crearClienta();
      const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, {
        json: { nombre: "Nombre cambiado sin sesión" },
      });
      expect(respuesta.status).toBe(403);
      const actual = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
      expect(actual.nombre).toBe(clienta.nombre);
    });

    it("DELETE /api/clientas/:id se rechaza con 403 y la clienta sigue", async () => {
      const clienta = await crearClienta();
      const respuesta = await pedir("DELETE", `/api/clientas/${clienta.id}`);
      expect(respuesta.status).toBe(403);
      const sigue = await payload.findByID({ collection: "clientas", id: clienta.id, overrideAccess: true });
      expect(sigue.id).toBe(clienta.id);
    });

    it("PATCH /api/medios/:id se rechaza con 403 y el medio queda igual", async () => {
      const medio = await subirMedio(await crearClienta(), "Medio sin sesión para editar");
      const respuesta = await pedir("PATCH", `/api/medios/${medio.id}`, {
        json: { textoAlternativo: "Texto cambiado sin sesión" },
      });
      expect(respuesta.status).toBe(403);
      const actual = await payload.findByID({ collection: "medios", id: medio.id, overrideAccess: true });
      expect(actual.textoAlternativo).toBe("Medio sin sesión para editar");
    });

    it("DELETE /api/medios/:id se rechaza con 403 y el medio sigue con su archivo", async () => {
      const medio = await subirMedio(await crearClienta(), "Medio sin sesión para borrar");
      const respuesta = await pedir("DELETE", `/api/medios/${medio.id}`);
      expect(respuesta.status).toBe(403);
      const sigue = await payload.findByID({ collection: "medios", id: medio.id, overrideAccess: true });
      expect(sigue.id).toBe(medio.id);
      expect(existsSync(archivoDe(medio))).toBe(true);
    });

    it("PATCH /api/usuarios/:id con clave y acceso nuevos se rechaza con 403 y la cuenta queda igual", async () => {
      const clienta = await crearClienta();
      const usuaria = await crearEditora(clienta);
      const respuesta = await pedir("PATCH", `/api/usuarios/${usuaria.id}`, {
        json: { password: CLAVE_NUEVA, ...(await datosDeAccesoTotal()) },
      });
      expect(respuesta.status).toBe(403);

      const actual = await recargar(usuaria);
      expect(accesoDe(actual)).toEqual(accesoDe(usuaria));
      // La clave nueva no entra y la de siempre sigue sirviendo.
      const conClaveNueva = await pedir("POST", "/api/usuarios/login", {
        json: { email: usuaria.email, password: CLAVE_NUEVA },
      });
      expect(conClaveNueva.status).toBe(401);
      const conClaveVieja = await pedir("POST", "/api/usuarios/login", {
        json: { email: usuaria.email, password: usuaria.clave },
      });
      expect(conClaveVieja.status).toBe(200);
    });

    it("DELETE /api/usuarios/:id se rechaza con 403 y el usuario sigue", async () => {
      const usuaria = await crearEditora(await crearClienta());
      const respuesta = await pedir("DELETE", `/api/usuarios/${usuaria.id}`);
      expect(respuesta.status).toBe(403);
      const sigue = await recargar(usuaria);
      expect(sigue.id).toBe(usuaria.id);
    });
  });
});

describe("aislamiento del contenido del sitio", () => {
  let sabrina: Clienta;
  let editoraSabrina: UsuarioDeTest;
  let editoraOtra: UsuarioDeTest;
  let editoraSinClienta: UsuarioDeTest;
  let administradora: UsuarioDeTest;
  let medioDeOtra: Medio;
  let videoDeOtra: Video;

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
    const otra = await crearClienta({ slug: "aislamiento-otra" });
    editoraSabrina = await crearEditora(sabrina);
    editoraOtra = await crearEditora(otra);
    editoraSinClienta = await crearEditora();
    administradora = await crearAdministradorAxs();
    medioDeOtra = await subirMedio(otra, "Foto de otra clienta");
    videoDeOtra = await subirVideo(otra, "Video de otra clienta");
  }, 120_000);

  it("la editora de la clienta del sitio puede leer el contenido", async () => {
    const sitio = await payload.findGlobal({ slug: "sitio-sabrina", ...como(editoraSabrina) });
    expect(sitio.config.nombre).toBeTruthy();
  });

  it("la editora de la clienta del sitio puede editar el contenido", async () => {
    await payload.updateGlobal({
      slug: "sitio-sabrina",
      data: { config: { nombre: "Nombre editado por la editora" } },
      ...como(editoraSabrina),
    });
    const guardado = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(guardado.config.nombre).toBe("Nombre editado por la editora");
  });

  it("la editora de otra clienta no puede leer el contenido", async () => {
    await expect(
      payload.findGlobal({ slug: "sitio-sabrina", ...como(editoraOtra) }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("la editora de otra clienta no puede editar el contenido", async () => {
    const antes = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    await expect(
      payload.updateGlobal({
        slug: "sitio-sabrina",
        data: { config: { nombre: "Nombre pisado por otra clienta" } },
        ...como(editoraOtra),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    const guardado = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(guardado.config.nombre).toBe(antes.config.nombre);
  });

  it("sin sesión no se puede leer el contenido por la API local con acceso activo", async () => {
    await expect(payload.findGlobal({ slug: "sitio-sabrina", ...como() })).rejects.toBeInstanceOf(
      Forbidden,
    );
  });

  it("sin sesión no se puede editar el contenido por la API local con acceso activo", async () => {
    const antes = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    await expect(
      payload.updateGlobal({
        slug: "sitio-sabrina",
        data: { config: { nombre: "Nombre pisado sin sesión por la API local" } },
        ...como(),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    const despues = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(despues.config.nombre).toBe(antes.config.nombre);
  });

  it("sin sesión, POST /api/globals/sitio-sabrina se rechaza con 403 y el contenido queda igual", async () => {
    const antes = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(antes.config.nombre).toBeTruthy();
    const respuesta = await pedir("POST", "/api/globals/sitio-sabrina", {
      json: { config: { nombre: "Nombre pisado sin sesión" } },
    });
    expect(respuesta.status).toBe(403);
    const despues = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(despues.config.nombre).toBe(antes.config.nombre);
  });

  it("la editora sin clienta no puede leer el contenido", async () => {
    await expect(
      payload.findGlobal({ slug: "sitio-sabrina", ...como(editoraSinClienta) }),
    ).rejects.toBeInstanceOf(Forbidden);
  });

  it("la editora sin clienta no puede editar el contenido", async () => {
    const antes = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    await expect(
      payload.updateGlobal({
        slug: "sitio-sabrina",
        data: { config: { nombre: "Nombre pisado por una editora sin clienta" } },
        ...como(editoraSinClienta),
      }),
    ).rejects.toBeInstanceOf(Forbidden);
    const despues = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(despues.config.nombre).toBe(antes.config.nombre);
  });

  it("la administradora de Axs puede leer el contenido", async () => {
    const sitio = await payload.findGlobal({ slug: "sitio-sabrina", ...como(administradora) });
    expect(sitio.config.nombre).toBeTruthy();
  });

  it("la administradora de Axs puede editar el contenido", async () => {
    await payload.updateGlobal({
      slug: "sitio-sabrina",
      data: { config: { nombre: "Nombre editado por Axs" } },
      ...como(administradora),
    });
    const guardado = await payload.findGlobal({ slug: "sitio-sabrina", overrideAccess: true });
    expect(guardado.config.nombre).toBe("Nombre editado por Axs");
  });

  it("no se puede poner en una sección una foto de otra clienta", async () => {
    const antes = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    await expect(
      payload.updateGlobal({
        slug: "sitio-sabrina",
        data: { sobreMi: { imagen: medioDeOtra.id } },
        ...como(editoraSabrina),
      }),
    ).rejects.toMatchObject({
      name: "ValidationError",
      data: { errors: [expect.objectContaining({ path: "sobreMi.imagen" })] },
    });
    const despues = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    expect(despues.sobreMi.imagen).toBe(antes.sobreMi.imagen);
  });

  it("sí se puede poner en una sección una foto de la propia clienta", async () => {
    const propio = await subirMedio(sabrina, "Foto de Sabrina para el control positivo");
    await payload.updateGlobal({
      slug: "sitio-sabrina",
      data: { sobreMi: { imagen: propio.id } },
      ...como(editoraSabrina),
    });
    const guardado = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    expect(guardado.sobreMi.imagen).toBe(propio.id);
  });

  // Quien puede leer todos los medios no tiene el límite del acceso de lectura: acá la única
  // defensa es el filtro de imágenes del campo. Se prueba aparte porque con la editora el acceso
  // de lectura de medios rechaza la foto por sí solo y las dos defensas se tapan entre sí.
  it("la administradora de Axs tampoco puede poner en una sección una foto de otra clienta", async () => {
    const antes = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    await expect(
      payload.updateGlobal({
        slug: "sitio-sabrina",
        data: { sobreMi: { imagen: medioDeOtra.id } },
        ...como(administradora),
      }),
    ).rejects.toMatchObject({
      name: "ValidationError",
      data: { errors: [expect.objectContaining({ path: "sobreMi.imagen" })] },
    });
    const despues = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    expect(despues.sobreMi.imagen).toBe(antes.sobreMi.imagen);
  });

  it("la administradora de Axs sí puede poner en una sección una foto de la clienta del sitio", async () => {
    const original = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    const propio = await subirMedio(sabrina, "Foto de Sabrina para el control de la administradora");
    await payload.updateGlobal({
      slug: "sitio-sabrina",
      data: { sobreMi: { imagen: propio.id } },
      ...como(administradora),
    });
    const guardado = await payload.findGlobal({
      slug: "sitio-sabrina",
      depth: 0,
      overrideAccess: true,
    });
    expect(guardado.sobreMi.imagen).toBe(propio.id);
    // Deja el sitio como estaba para no depender de qué foto lo cierra.
    await payload.updateGlobal({
      slug: "sitio-sabrina",
      data: { sobreMi: { imagen: original.sobreMi.imagen } },
      ...como(administradora),
    });
  });

  describe("bloque de reels", () => {
    type Reels = NonNullable<NonNullable<SitioSabrina["reels"]>["reels"]>;

    /** El bloque de reels guardado, con los ids de video y de portada sin poblar. */
    async function bloqueDeReels(): Promise<SitioSabrina["reels"]> {
      const sitio = await payload.findGlobal({ slug: "sitio-sabrina", depth: 0, overrideAccess: true });
      return sitio.reels;
    }

    /** Los reels sembrados, listos para mandarlos de vuelta con algún cambio. */
    async function reelsGuardados(): Promise<Reels> {
      const reels = (await bloqueDeReels())?.reels ?? [];
      // Precondición: sin reels sembrados los tests no probarían nada.
      expect(reels.length).toBeGreaterThan(0);
      return reels;
    }

    function guardarReels(reels: Reels, usuario: UsuarioDeTest): Promise<unknown> {
      return payload.updateGlobal({ slug: "sitio-sabrina", data: { reels: { reels } }, ...como(usuario) });
    }

    it.each(["javascript:alert(1)", "http://instagram.com/x", "instagram.com/x", "https://"])(
      "rechaza un reel cuyo enlace no es una dirección https:// válida (%s)",
      async (enlace) => {
        const antes = await bloqueDeReels();
        const [primero, ...resto] = await reelsGuardados();

        await expect(guardarReels([{ ...primero!, enlace }, ...resto], editoraSabrina)).rejects.toMatchObject({
          name: "ValidationError",
          data: {
            errors: [
              expect.objectContaining({
                path: "reels.reels.0.enlace",
                message: "El enlace tiene que empezar con https://",
              }),
            ],
          },
        });
        expect(await bloqueDeReels()).toEqual(antes);
      },
    );

    // El panel siempre manda texto, pero la API acepta cualquier JSON: un enlace que no es texto
    // se rechaza con el mismo mensaje, no con un error del servidor.
    it.each([
      { descripcion: "un número", enlace: 123 },
      { descripcion: "una lista", enlace: ["javascript:alert(1)"] },
      { descripcion: "un objeto", enlace: { href: "javascript:alert(1)" } },
    ])("rechaza un reel cuyo enlace es $descripcion en vez de texto", async ({ enlace }) => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();

      await expect(
        guardarReels([{ ...primero!, enlace: enlace as unknown as string }, ...resto], editoraSabrina),
      ).rejects.toMatchObject({
        name: "ValidationError",
        data: {
          errors: [
            expect.objectContaining({
              path: "reels.reels.0.enlace",
              message: "El enlace tiene que empezar con https://",
            }),
          ],
        },
      });
      expect(await bloqueDeReels()).toEqual(antes);
    });

    it.each([
      { campo: "video", cambio: { video: null } },
      { campo: "imagen", cambio: { imagen: null } },
      { campo: "titulo", cambio: { titulo: null } },
    ])("rechaza un reel sin $campo", async ({ campo, cambio }) => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();

      await expect(
        guardarReels([{ ...primero!, ...(cambio as unknown as Partial<Reels[number]>) }, ...resto], editoraSabrina),
      ).rejects.toMatchObject({
        name: "ValidationError",
        data: {
          errors: [
            expect.objectContaining({ path: `reels.reels.0.${campo}`, message: "Este campo es obligatorio." }),
          ],
        },
      });
      expect(await bloqueDeReels()).toEqual(antes);
    });

    it("acepta un reel sin enlace", async () => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();
      expect(primero!.enlace).toBeTruthy();
      try {
        await guardarReels([{ ...primero!, enlace: null }, ...resto], editoraSabrina);

        const despues = await bloqueDeReels();
        expect(despues?.reels?.[0]?.enlace).toBeFalsy();
        expect(despues?.reels?.[0]?.titulo).toBe(primero!.titulo);
        // El sitio lo recibe como texto vacío, dentro del contrato.
        const respuesta = await pedir("GET", "/api/sitios/sabrina", {
          cabeceras: { "x-forwarded-for": "203.0.113.60" },
        });
        expect(respuesta.status).toBe(200);
        expect(SitioSabrinaSchema.parse(await respuesta.json()).reels.reels[0]?.enlace).toBe("");
      } finally {
        await guardarReels(antes?.reels ?? [], editoraSabrina);
      }
    });

    it("no se pueden cargar más de 8 reels", async () => {
      const antes = await bloqueDeReels();
      const guardados = await reelsGuardados();
      const nueve = Array.from({ length: 9 }, (_, i) => {
        const { id: _id, ...reel } = guardados[i % guardados.length]!;
        return reel;
      });

      await expect(guardarReels(nueve, editoraSabrina)).rejects.toMatchObject({
        name: "ValidationError",
        data: { errors: [expect.objectContaining({ path: "reels.reels" })] },
      });
      expect(await bloqueDeReels()).toEqual(antes);
    });

    // El filtro por clienta del campo es la única defensa, tanto para quien administra todas las
    // clientas como para la editora de la clienta del sitio: ninguna de las dos lo tiene en otra
    // regla al guardar un reel.
    it("quien administra todas las clientas no puede poner en un reel el video de otra clienta", async () => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();

      await expect(
        guardarReels([{ ...primero!, video: videoDeOtra.id }, ...resto], administradora),
      ).rejects.toMatchObject({
        name: "ValidationError",
        data: { errors: [expect.objectContaining({ path: "reels.reels.0.video" })] },
      });
      expect(await bloqueDeReels()).toEqual(antes);
    });

    // La portada tiene el mismo filtro que el video, y también es la única defensa para las dos.
    it.each([
      { quien: "quien administra todas las clientas", usuario: () => administradora },
      { quien: "la editora de la clienta del sitio", usuario: () => editoraSabrina },
    ])("$quien no puede poner como portada de un reel una foto de otra clienta", async ({ usuario }) => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();

      await expect(
        guardarReels([{ ...primero!, imagen: medioDeOtra.id }, ...resto], usuario()),
      ).rejects.toMatchObject({
        name: "ValidationError",
        data: { errors: [expect.objectContaining({ path: "reels.reels.0.imagen" })] },
      });
      expect(await bloqueDeReels()).toEqual(antes);
    });

    it("quien administra todas las clientas sí puede poner en un reel un video de la clienta del sitio", async () => {
      const antes = await bloqueDeReels();
      const [primero, ...resto] = await reelsGuardados();
      const propio = await subirVideo(sabrina, "Video de Sabrina para el control de la administradora");
      try {
        await guardarReels([{ ...primero!, video: propio.id }, ...resto], administradora);

        expect((await bloqueDeReels())?.reels?.[0]?.video).toBe(propio.id);
      } finally {
        await guardarReels(antes?.reels ?? [], administradora);
      }
    });
  });
});
