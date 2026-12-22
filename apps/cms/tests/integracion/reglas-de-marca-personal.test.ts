import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, SLUGS_RESERVADOS, VARIANTES, type Molde, type Seccion } from "@axs/cms-client";
import { seccionesDeMuestra } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import {
  contenidoMinimoDeMarcaPersonal,
  contenidoMinimoDeSitio,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  publicadoDe,
  subirMedio,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { bloqueDesde } from "../soporte/formaDePayload";
import { erroresDe, esperarRechazo, guardarBorrador, publicar, restaurar, seccionesDe, versionesDe } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conLosTiposEnElMolde } from "../soporte/moldeSinTipo";
import { sinElHook } from "../soporte/sinElHook";
import { reglasDePublicacion } from "@/secciones/reglas/hooks";

/**
 * Las reglas que suma el molde de marca personal a la publicación (diseño, sección 14): el mínimo de cada lista, un
 * destacado por lista de propuestas y de enlaces, la foto que falta en una sección de catálogo y los nombres que ningún
 * cliente puede tener, y la portada obligatoria y primera. Todas en el servidor, también por la API. Las secciones nuevas
 * entran al molde en las tareas 12 a 14 (la portada y la galería, en la 12): los tests que guardan una que el molde todavía
 * no lista la suman mientras corren (`conLosTiposEnElMolde`).
 */

type Tipo = "galeria" | "enlaces" | "cifras" | "propuestas" | "contenidos";

/**
 * El molde ofreciendo solo esa sección nueva, con todas sus variantes, mientras corre un test. Solo esa: las propuestas
 * piden además los textos de los precios (`textosDePrecios`), y un test de otra sección no los lleva.
 */
const conSoloLa = (tipo: Tipo): Molde["tipos"] => ({ [tipo]: VARIANTES[tipo] }) as Molde["tipos"];

/** La portada y las tres secciones del contenido mínimo: la que prueba cada test va después, en el lugar 4. */
const LUGAR = 4;

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Un cliente con su sitio de marca personal publicado (la portada y tres secciones más) y su Titular. */
async function sitioDeMarcaPersonal(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  const sitio = await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });
  return { clienta, sitio, titular: await crearDuena(clienta) };
}

/** La sección de muestra de ese tipo como la guarda Payload, con sus fotos del cliente (o sin ninguna). */
async function bloqueDe(tipo: Tipo, clienta: Clienta | null, cambio: (seccion: Seccion) => Seccion = (seccion) => seccion): Promise<Record<string, unknown>> {
  const seccion = cambio(seccionesDeMuestra[tipo]);
  return bloqueDesde(seccion, clienta ? async (medio) => (await subirMedio(clienta, medio.textoAlternativo)).id : () => undefined);
}

/** Una galería de muestra con esa cantidad de fotos. */
const galeriaCon = (cantidad: number) => (seccion: Seccion): Seccion =>
  seccion.tipo === "galeria" ? { ...seccion, fotos: seccion.fotos.slice(0, cantidad) } : seccion;

/** Los textos de los precios que pide el sitio que ofrece propuestas. */
const TEXTOS_DE_PRECIOS = { textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" } };

/** Publica el sitio con esa sección además de las tres del mínimo, con el molde ofreciéndola. */
function publicarConSeccion(titular: UsuarioDeTest, sitio: Sitio, seccion: Record<string, unknown>): Promise<Response> {
  const tipo = seccion["blockType"] as Tipo;
  return conLosTiposEnElMolde("marcaPersonal", conSoloLa(tipo), async () =>
    publicar(titular, sitio, { ...(tipo === "propuestas" ? TEXTOS_DE_PRECIOS : {}), secciones: [...(await seccionesDe(sitio)), seccion] }),
  );
}

const MENSAJE_DE_GALERIA = "Esta lista necesita al menos 3 elementos.";
const FALTA_LA_FOTO_DE_LA_GALERIA = "Falta la foto en «Galería».";

describe("la portada del molde de marca personal", () => {
  const SIN_PORTADA = "«Portada» no se puede quitar ni ocultar.";

  it("un sitio de marca personal no publica sin portada", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const secciones = await seccionesDe(sitio);
    expect(secciones[0]?.["blockType"]).toBe("portada");
    // Con una sección más, quitar o esconder la portada no lo deja por debajo del mínimo de visibles: el único motivo del
    // rechazo es la portada.
    const otra = { blockType: "comoTrabajo", variante: "pasos", visible: true, copete: "Cómo trabajo", titulo: "Así", pasos: [{ numero: "01", titulo: "Hablamos", descripcion: "Me contás tu idea." }] };

    const oculta = [{ ...secciones[0]!, visible: false }, ...secciones.slice(1), otra];
    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones: oculta }), [{ path: "secciones", message: SIN_PORTADA }]);

    const quitada = [...secciones.slice(1), otra];
    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones: quitada }), [{ path: "secciones", message: SIN_PORTADA }]);
  });

  it("la portada va primera", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const [portada, ...resto] = await seccionesDe(sitio);

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones: [...resto, portada!] }), [
      { path: `secciones.${resto.length}`, message: "«Portada» tiene que ir al principio." },
    ]);
  });
});

describe("el mínimo de cada lista al publicar", () => {
  it("una galería con 2 fotos no se publica, con 3 sí", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();

    const con2 = await bloqueDe("galeria", clienta, galeriaCon(2));
    await esperarRechazo(sitio, () => publicarConSeccion(titular, sitio, con2), [{ path: `secciones.${LUGAR}.fotos`, message: MENSAJE_DE_GALERIA }]);

    const con3 = await bloqueDe("galeria", clienta, galeriaCon(3));
    const respuesta = await publicarConSeccion(titular, sitio, con3);
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
    expect((await publicadoDe(sitio))?.secciones?.at(LUGAR)).toMatchObject({ blockType: "galeria" });
  });

  it("cifras con 1 no, con 2 sí", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const cifrasCon = (cantidad: number) => (seccion: Seccion): Seccion =>
      seccion.tipo === "cifras" ? { ...seccion, cifras: seccion.cifras.slice(0, cantidad) } : seccion;

    const con1 = await bloqueDe("cifras", null, cifrasCon(1));
    await esperarRechazo(sitio, () => publicarConSeccion(titular, sitio, con1), [
      { path: `secciones.${LUGAR}.cifras`, message: "Esta lista necesita al menos 2 elementos." },
    ]);

    const con2 = await bloqueDe("cifras", null, cifrasCon(2));
    const respuesta = await publicarConSeccion(titular, sitio, con2);
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });

  it("un borrador con pocas fotos se guarda: la regla corre solo al publicar", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const con1 = await bloqueDe("galeria", clienta, galeriaCon(1));

    const respuesta = await conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), async () =>
      guardarBorrador(titular, sitio, { secciones: [...(await seccionesDe(sitio)), con1] }),
    );

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });
});

describe("un destacado por lista al publicar", () => {
  it("dos propuestas destacadas no se publican", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const todasDestacadas = (seccion: Seccion): Seccion =>
      seccion.tipo === "propuestas" ? { ...seccion, propuestas: seccion.propuestas.map((propuesta) => ({ ...propuesta, destacada: true })) } : seccion;
    const propuestas = await bloqueDe("propuestas", null, todasDestacadas);
    expect((propuestas["propuestas"] as unknown[]).length).toBeGreaterThan(1);

    await esperarRechazo(sitio, () => publicarConSeccion(titular, sitio, propuestas), [
      { path: `secciones.${LUGAR}.propuestas`, message: "Solo una propuesta puede ir destacada." },
    ]);

    // Con una sola destacada, que es como viene la muestra, se publica.
    const respuesta = await publicarConSeccion(titular, sitio, await bloqueDe("propuestas", null));
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });

  it("dos enlaces destacados tampoco", async () => {
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const todosDestacados = (seccion: Seccion): Seccion =>
      seccion.tipo === "enlaces" ? { ...seccion, enlaces: seccion.enlaces.map((enlace) => ({ ...enlace, destacado: true })) } : seccion;
    const enlaces = await bloqueDe("enlaces", null, todosDestacados);
    expect((enlaces["enlaces"] as unknown[]).length).toBeGreaterThan(1);

    await esperarRechazo(sitio, () => publicarConSeccion(titular, sitio, enlaces), [
      { path: `secciones.${LUGAR}.enlaces`, message: "Solo un enlace puede ir destacado." },
    ]);

    const respuesta = await publicarConSeccion(titular, sitio, await bloqueDe("enlaces", null));
    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });
});

describe("la foto faltante al publicar", () => {
  /** La galería de 3 fotos con la del medio sin archivo. */
  async function galeriaConUnaFotoSinArchivo(clienta: Clienta): Promise<Record<string, unknown>> {
    const bloque = await bloqueDe("galeria", clienta, galeriaCon(3));
    const fotos = bloque["fotos"] as Array<Record<string, unknown>>;
    fotos[1] = { ...fotos[1], imagen: null };
    return bloque;
  }

  it("una sección visible sin foto no se publica, y dice cuál", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const bloque = await galeriaConUnaFotoSinArchivo(clienta);

    await esperarRechazo(sitio, () => publicarConSeccion(titular, sitio, bloque), [
      { path: `secciones.${LUGAR}.fotos.1.imagen`, message: FALTA_LA_FOTO_DE_LA_GALERIA },
    ]);
  });

  it("la foto que falta fuera de una lista también se mira", async () => {
    // La de «Sobre mí» no está en una lista: la ruta es la del campo de la sección.
    const { sitio, titular } = await sitioDeMarcaPersonal();
    const sobreMi = await bloqueDesde(seccionesDeMuestra.sobreMi, () => undefined);
    expect(sobreMi["imagen"]).toBeUndefined();

    await esperarRechazo(sitio, async () => publicar(titular, sitio, { secciones: [...(await seccionesDe(sitio)), sobreMi] }), [
      { path: `secciones.${LUGAR}.imagen`, message: "Falta la foto en «Presentación»." },
    ]);
  });

  describe("una sección oculta no necesita su foto para publicar", () => {
    const CAMPO_OBLIGATORIO = "Este campo es obligatorio.";
    const RUTA = `secciones.${LUGAR}.fotos.1.imagen`;

    /** La galería oculta, con una foto sin archivo. */
    async function galeriaOcultaSinUnaFoto(clienta: Clienta): Promise<Record<string, unknown>> {
      return { ...(await galeriaConUnaFotoSinArchivo(clienta)), visible: false };
    }

    it("una galería oculta con una foto vacía se publica, y la visible no", async () => {
      const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
      const oculta = await galeriaOcultaSinUnaFoto(clienta);

      const respuesta = await publicarConSeccion(titular, sitio, oculta);

      expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
      expect((await publicadoDe(sitio))?.secciones?.at(LUGAR)).toMatchObject({ blockType: "galeria", visible: false });
      // Lo que ve el público no la trae: solo las visibles.
      const contenido = ContenidoDeSitioSchema.parse(await (await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": "198.51.100.150" } })).json());
      expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(["portada", "proposito", "marcas", "faq"]);

      // La misma galería, visible, se rechaza con el mensaje de la regla.
      const visible = await galeriaConUnaFotoSinArchivo(clienta);
      const minimas = (await seccionesDe(sitio)).filter((fila) => fila["blockType"] !== "galeria");
      await esperarRechazo(
        sitio,
        () => conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), () => publicar(titular, sitio, { secciones: [...minimas, visible] })),
        [{ path: RUTA, message: FALTA_LA_FOTO_DE_LA_GALERIA }],
      );
    });

    it("la barrera de Payload aislada: sin el hook, la oculta se publica y la visible pide la foto", async () => {
      const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
      const visible = await galeriaConUnaFotoSinArchivo(clienta);

      const rechazada = await sinElHook(reglasDePublicacion, () => publicarConSeccion(titular, sitio, visible));
      expect(rechazada.status).toBe(400);
      expect(await erroresDe(rechazada)).toEqual([expect.objectContaining({ path: RUTA, message: CAMPO_OBLIGATORIO })]);

      const aceptada = await sinElHook(reglasDePublicacion, async () => publicarConSeccion(titular, sitio, await galeriaOcultaSinUnaFoto(clienta)));
      expect(aceptada.status, JSON.stringify(await aceptada.clone().json())).toBe(200);
    });

    it("publicar solo con el estado juzga lo guardado: `visible` llega igual", async () => {
      const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
      const guardar = (bloque: Record<string, unknown>) =>
        conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), async () => {
          const minimas = (await seccionesDe(sitio)).filter((fila) => fila["blockType"] !== "galeria");
          return guardarBorrador(titular, sitio, { secciones: [...minimas, bloque] });
        });
      const publicarGuardado = () => conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), () => publicar(titular, sitio));

      expect((await guardar(await galeriaOcultaSinUnaFoto(clienta))).status).toBe(200);
      const oculta = await publicarGuardado();
      expect(oculta.status, JSON.stringify(await oculta.clone().json())).toBe(200);

      expect((await guardar(await galeriaConUnaFotoSinArchivo(clienta))).status).toBe(200);
      await esperarRechazo(sitio, publicarGuardado, [{ path: RUTA, message: FALTA_LA_FOTO_DE_LA_GALERIA }]);
    });

    it("restaurar una versión publicada con una galería oculta sin foto se publica", async () => {
      const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
      expect((await publicarConSeccion(titular, sitio, await galeriaOcultaSinUnaFoto(clienta))).status).toBe(200);
      const version = (await versionesDe(sitio)).at(-1)!;
      // Otra publicación, sin la galería, para que restaurar cambie algo.
      expect((await publicar(titular, sitio, { secciones: (await seccionesDe(sitio)).slice(0, LUGAR) })).status).toBe(200);
      expect((await publicadoDe(sitio))?.secciones).toHaveLength(LUGAR);

      const respuesta = await conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), () => restaurar(titular, version));

      expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
      expect((await publicadoDe(sitio))?.secciones?.at(LUGAR)).toMatchObject({ blockType: "galeria", visible: false });
    });
  });

  it("un borrador sin la foto se guarda", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const bloque = await galeriaConUnaFotoSinArchivo(clienta);

    const respuesta = await conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), async () =>
      guardarBorrador(titular, sitio, { secciones: [...(await seccionesDe(sitio)), bloque] }),
    );

    expect(respuesta.status, JSON.stringify(await respuesta.clone().json())).toBe(200);
  });

  it("también se rechaza al crear el sitio publicando", async () => {
    const clienta = await crearClienta();
    const bloque = await galeriaConUnaFotoSinArchivo(clienta);
    const deMarcaPersonal = await contenidoMinimoDeMarcaPersonal(clienta);
    const datos = { ...(await contenidoMinimoDeSitio(clienta)), ...deMarcaPersonal };
    const secciones = [...(deMarcaPersonal["secciones"] as unknown[]), bloque];

    const respuesta = await conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), async () =>
      pedir("POST", "/api/sitios", { como: await crearAdministradorAxs(), json: { ...datos, secciones, _status: "published" } }),
    );

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([{ path: `secciones.${LUGAR}.fotos.1.imagen`, message: FALTA_LA_FOTO_DE_LA_GALERIA }]);
  });

  it("al publicar, Payload también exige la foto: sin el hook, el campo obligatorio la pide con su mensaje", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const bloque = await galeriaConUnaFotoSinArchivo(clienta);

    const respuesta = await sinElHook(reglasDePublicacion, () => publicarConSeccion(titular, sitio, bloque));

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: `secciones.${LUGAR}.fotos.1.imagen`, message: "Este campo es obligatorio." })]);
  });
});

describe("el endpoint público nunca devuelve una foto nula", () => {
  let contador = 0;

  /** Lo publicado de un cliente, validado como lo hace el sitio. Cada llamada manda una IP propia (el límite es por IP). */
  async function contenidoDe(slug: string) {
    contador += 1;
    const respuesta = await pedir("GET", `/api/sitios/${slug}/contenido`, { cabeceras: { "x-forwarded-for": `198.51.100.${200 + contador}` } });
    expect(respuesta.status).toBe(200);
    return ContenidoDeSitioSchema.parse(await respuesta.json());
  }

  it("publicar sin la foto se rechaza, lo publicado sigue con sus fotos y un archivo que cambió de dueño sale con la url vacía", async () => {
    const { clienta, sitio, titular } = await sitioDeMarcaPersonal();
    const con3 = await bloqueDe("galeria", clienta, galeriaCon(3));
    expect((await publicarConSeccion(titular, sitio, con3)).status).toBe(200);
    const galeriaDe = async () => (await contenidoDe(clienta.slug)).secciones.find((seccion) => seccion.tipo === "galeria");
    const antes = await galeriaDe();
    expect(antes).toMatchObject({ fotos: [{ imagen: { url: expect.stringContaining("/medios/file/") } }, expect.anything(), expect.anything()] });

    // Publicar sin una foto se rechaza con su mensaje, y lo publicado no se mueve.
    const sinFoto = structuredClone(con3);
    (sinFoto["fotos"] as Array<Record<string, unknown>>)[2]!["imagen"] = null;
    const minimas = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "galeria");
    await esperarRechazo(
      sitio,
      () => conLosTiposEnElMolde("marcaPersonal", conSoloLa("galeria"), () => publicar(titular, sitio, { secciones: [...minimas, sinFoto] })),
      [{ path: `secciones.${LUGAR}.fotos.2.imagen`, message: FALTA_LA_FOTO_DE_LA_GALERIA }],
    );
    expect(await galeriaDe()).toEqual(antes);

    // Un archivo que cambió de dueño después de publicar sale con la dirección vacía (D74), nunca con `null`.
    const idDeLaPrimera = ((con3["fotos"] as Array<{ imagen: number }>)[0] as { imagen: number }).imagen;
    await payload.update({ collection: "medios", id: idDeLaPrimera, data: { clienta: (await crearClienta()).id }, depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const despues = await galeriaDe();
    expect(despues).toMatchObject({ fotos: [{ imagen: { url: "" } }, { imagen: { url: expect.stringContaining("/medios/file/") } }, { imagen: { url: expect.stringContaining("/medios/file/") } }] });
    expect(JSON.stringify(despues)).not.toContain('"imagen":null');
  });
});

describe("los nombres reservados de un cliente", () => {
  const MENSAJE = "Ese nombre está reservado. Elegí otro.";

  async function crearPorLaApi(slug: string): Promise<Response> {
    return pedir("POST", "/api/clientas", { como: await crearAdministradorAxs(), json: { nombre: `Cliente ${slug}`, slug, maximoDePersonas: 1 } });
  }

  async function existe(slug: string): Promise<boolean> {
    const { totalDocs } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 1, depth: 0, overrideAccess: true });
    return totalDocs > 0;
  }

  it("un cliente no puede llamarse www ni panel, ni como las rutas de la aplicación", async () => {
    for (const slug of ["www", "panel", "vista-previa", "s"]) {
      const respuesta = await crearPorLaApi(slug);

      expect(respuesta.status, slug).toBe(400);
      expect(await erroresDe(respuesta), slug).toEqual([expect.objectContaining({ path: "slug", message: MENSAJE })]);
      expect(await existe(slug), slug).toBe(false);
    }
  });

  it("ningún nombre reservado sirve", async () => {
    // Con otras mayúsculas ya no llega al chequeo de reservados: se rechaza por su forma (`slug-del-cliente.test.ts`).
    for (const slug of SLUGS_RESERVADOS) {
      const respuesta = await crearPorLaApi(slug);

      expect(respuesta.status, slug).toBe(400);
      expect(await erroresDe(respuesta), slug).toEqual([expect.objectContaining({ path: "slug", message: MENSAJE })]);
    }
  });

  it("un cliente que ya existe no puede pasar a llamarse como uno reservado", async () => {
    const clienta = await crearClienta();

    const respuesta = await pedir("PATCH", `/api/clientas/${clienta.id}`, { como: await crearAdministradorAxs(), json: { slug: "api" } });

    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([expect.objectContaining({ path: "slug", message: MENSAJE })]);
    expect((await payload.findByID({ collection: "clientas", id: clienta.id, depth: 0, overrideAccess: true })).slug).toBe(clienta.slug);
  });

  it("un nombre que contiene uno reservado, o que no lo es, sí se acepta", async () => {
    const sufijo = Date.now();
    for (const slug of [`panel-de-ana-${sufijo}`, `www${sufijo}`, `ana-${sufijo}`]) {
      const respuesta = await crearPorLaApi(slug);

      expect(respuesta.status, slug).toBe(201);
    }
  });
});
