import { existsSync } from "node:fs";
import path from "node:path";
import { sql } from "@payloadcms/db-postgres";
import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ETIQUETAS_DE_TIPO } from "@axs/cms-client";
import type { Clienta, Medio, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { lugaresDondeSeUsaLaFoto } from "@/secciones/archivosEnUso";
import {
  contenidoMinimoDeDecants,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearProducto,
  crearSitio,
  imagenDePrueba,
  obtenerPayloadDeTest,
  peticionDeSistema,
  subirMedio,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La marca «Foto ilustrativa» de las fotos (diseño del sitio de decants, secciones 6.4 y 16): quién la apaga, que no se
 * enciende en una foto que usa una sección, el SEO o la foto de prueba de un producto (sí en la foto 1 de un producto), y que
 * un producto no guarda como prueba una foto marcada. Cada rechazo vuelve a leer lo guardado como sistema y comprueba que nada
 * cambió. Los tests que editan crean sus propios datos.
 */

const MENSAJE_SOLO_AXS = "Solo Axs puede desmarcar «Foto ilustrativa».";
const MENSAJE_PRUEBA_REAL = "La foto de prueba tiene que ser real. Esa está marcada como ilustrativa.";
const ETIQUETA_DE_LA_PORTADA = ETIQUETAS_DE_TIPO.sabrinaHero;
const ETIQUETA_DE_BUSCADORES = "Buscadores";

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

function mensajeDeEnUso(lugar: string): string {
  return `Esta foto se usa en «${lugar}». Sacala de ahí antes de marcarla como ilustrativa.`;
}

async function mensajesDe(respuesta: Response): Promise<string[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ message: string; data?: { errors?: Array<{ message: string }> } }> };
  return (cuerpo.errors ?? []).flatMap((error) => [error.message, ...(error.data?.errors ?? []).map((detalle) => detalle.message)]);
}

/** Los mensajes de un rechazo de la API local. */
async function mensajesDeRechazo(promesa: Promise<unknown>): Promise<string[]> {
  try {
    await promesa;
  } catch (error) {
    if (error instanceof ValidationError) return (error.data as { errors: Array<{ message: string }> }).errors.map((e) => e.message);
    return [error instanceof Error ? error.message : String(error)];
  }
  throw new Error("Se esperaba un rechazo y el guardado pasó");
}

/** La foto tal como está guardada, leída como sistema. */
async function guardada(id: number): Promise<Medio> {
  return payload.findByID({ collection: "medios", id, depth: 0, overrideAccess: true });
}

async function marcada(id: number): Promise<boolean> {
  return (await guardada(id)).esIlustrativa === true;
}

async function conSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await crearSitio(clienta), titular: await crearDuena(clienta) };
}

/** El id de la foto de la primera escena de la portada, tal como se guardó (`depth: 0`). */
function fotoDeLaPortada(sitio: Sitio): number {
  const portada = sitio.secciones?.find((seccion) => seccion.blockType === "sabrinaHero");
  const foto = portada?.blockType === "sabrinaHero" ? portada.escenas?.[0]?.imagen : undefined;
  if (typeof foto !== "number") throw new Error("El sitio de prueba no tiene la foto de la portada");
  return foto;
}

/** Guarda un borrador del sitio sin publicar nada. */
async function guardarBorrador(sitio: Pick<Sitio, "id">, data: Record<string, unknown>): Promise<void> {
  await payload.update({
    collection: "sitios",
    id: sitio.id,
    data: data as never,
    draft: true,
    depth: 0,
    overrideAccess: true,
    user: ACTOR_DE_SISTEMA,
  });
}

/** Una persona de Axs con un perfil propio que tiene `clientas.editar` y los permisos de las fotos, sin ser la dueña de Axs. */
async function axsConPerfilPropio(): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver", "clientas.editar", "fotos.ver", "fotos.editar"] });
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
}

describe("quién cambia la marca de una foto", () => {
  it("una foto nueva nace sin marcar", async () => {
    const foto = await subirMedio(await crearClienta());

    expect(foto.esIlustrativa).toBe(false);
  });

  it("una persona del cliente la enciende y no la apaga", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "Frasco ilustrativo");

    const enciende = await pedir("PATCH", `/api/medios/${foto.id}`, { como: titular, json: { esIlustrativa: true } });
    expect(enciende.status).toBe(200);
    expect(await marcada(foto.id)).toBe(true);

    const apaga = await pedir("PATCH", `/api/medios/${foto.id}`, { como: titular, json: { esIlustrativa: false } });
    expect(apaga.status).toBe(403);
    expect(await mensajesDe(apaga)).toContain(MENSAJE_SOLO_AXS);
    expect(await marcada(foto.id)).toBe(true);
  });

  it("editar otro campo de una foto marcada no es desmarcarla", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "Antes");
    await payload.update({ collection: "medios", id: foto.id, data: { esIlustrativa: true }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: titular, json: { textoAlternativo: "Después" } });

    expect(respuesta.status).toBe(200);
    expect((await guardada(foto.id)).textoAlternativo).toBe("Después");
    expect(await marcada(foto.id)).toBe(true);
  });

  it("Axs la apaga", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Frasco marcado", { esIlustrativa: true });
    expect(await marcada(foto.id)).toBe(true);

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: await crearAdministradorAxs(), json: { esIlustrativa: false } });

    expect(respuesta.status).toBe(200);
    expect(await marcada(foto.id)).toBe(false);
  });

  it("una foto marcada no se duplica: la copia nacería sin la marca y sin pasar por «Solo Axs desmarca»", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "Frasco marcado", { esIlustrativa: true });
    const cuantas = async () => (await payload.count({ collection: "medios", where: { clienta: { equals: clienta.id } }, overrideAccess: true })).totalDocs;
    const antes = await cuantas();

    const porHttp = await pedir("POST", `/api/medios/${foto.id}/duplicate`, { como: titular, json: { esIlustrativa: false } });
    expect(porHttp.status).toBeGreaterThanOrEqual(400);
    await expect(
      payload.duplicate({ collection: "medios", id: foto.id, data: { esIlustrativa: false }, overrideAccess: true }),
    ).rejects.toThrow("cannot be duplicated");

    expect(await cuantas()).toBe(antes);
    expect(await marcada(foto.id)).toBe(true);
  });

  it("una persona con un perfil propio que tiene clientas.editar la apaga", async () => {
    const foto = await subirMedio(await crearClienta(), "Frasco marcado", { esIlustrativa: true });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: await axsConPerfilPropio(), json: { esIlustrativa: false } });

    expect(respuesta.status).toBe(200);
    expect(await marcada(foto.id)).toBe(false);
  });

  it("una persona de Axs sin clientas.editar no la apaga", async () => {
    const perfil = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver", "fotos.ver", "fotos.editar"] });
    const sinPermiso = await crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
    const foto = await subirMedio(await crearClienta(), "Frasco marcado", { esIlustrativa: true });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: sinPermiso, json: { esIlustrativa: false } });

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_SOLO_AXS);
    expect(await marcada(foto.id)).toBe(true);
  });

  it("el sistema (la carga inicial) también la apaga, y por la API local con el acceso de la persona no", async () => {
    const clienta = await crearClienta();
    const titular = await crearDuena(clienta);
    const foto = await subirMedio(clienta, "Frasco marcado", { esIlustrativa: true });

    const conLaPersona = await payload.findByID({ collection: "usuarios", id: titular.id, depth: 0, overrideAccess: true });
    const mensajes = await mensajesDeRechazo(
      payload.update({ collection: "medios", id: foto.id, data: { esIlustrativa: false }, user: conLaPersona, overrideAccess: false }),
    );
    expect(mensajes).toContain(MENSAJE_SOLO_AXS);
    expect(await marcada(foto.id)).toBe(true);

    await payload.update({ collection: "medios", id: foto.id, data: { esIlustrativa: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });
    expect(await marcada(foto.id)).toBe(false);
  });
});

describe("encender la marca de una foto que está en uso", () => {
  it("marcar una foto que usa una sección se rechaza y nombra la sección", async () => {
    const { sitio, titular } = await conSitio();
    const foto = fotoDeLaPortada(sitio);

    const respuesta = await pedir("PATCH", `/api/medios/${foto}`, { como: titular, json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso(ETIQUETA_DE_LA_PORTADA));
    expect(await marcada(foto)).toBe(false);
  });

  it("marcar la imagen al compartir se rechaza y nombra los buscadores", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Imagen al compartir");
    await crearSitio(clienta, { datos: { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto.id } } });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: await crearDuena(clienta), json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso(ETIQUETA_DE_BUSCADORES));
    expect(await marcada(foto.id)).toBe(false);
  });

  it("marcar una foto que usa solo el último borrador también se rechaza", async () => {
    const { clienta, sitio, titular } = await conSitio();
    const foto = await subirMedio(clienta, "Solo en el borrador");
    await guardarBorrador(sitio, { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto.id } });
    expect((await ultimaVersionDe(sitio)).seo?.imagen).toBe(foto.id);

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: titular, json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso(ETIQUETA_DE_BUSCADORES));
    expect(await marcada(foto.id)).toBe(false);
  });

  it("marcar una foto de prueba se rechaza y nombra el producto", async () => {
    const clienta = await crearClienta();
    const prueba = await subirMedio(clienta, "Decant junto a la botella");
    await crearProducto(clienta, { nombre: "Nordeste Rosé", numeroDeBotella: "B07", imagenDePrueba: prueba.id });

    const respuesta = await pedir("PATCH", `/api/medios/${prueba.id}`, { como: await crearDuena(clienta), json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso("Nordeste Rosé, foto de prueba"));
    expect(await marcada(prueba.id)).toBe(false);
  });

  it("en un sitio de decants (D8 del rediseño) marcar una foto que usa una sección o la imagen al compartir pasa", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Frasco generado después");
    const base = await contenidoMinimoDeDecants(clienta);
    const secciones = base["secciones"] as Array<Record<string, unknown>>;
    secciones[0] = { ...secciones[0], imagen: foto.id };
    await crearSitio(clienta, { publicado: false, datos: { ...base, secciones, seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto.id } } });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: await crearDuena(clienta), json: { esIlustrativa: true } });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(await marcada(foto.id)).toBe(true);
    expect(await lugaresDondeSeUsaLaFoto(await peticionDeSistema(), foto.id)).toEqual([]);
  });

  it("en un sitio de decants la foto de prueba de un producto sigue sin marcarse: solo cuentan como libres las del sitio", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Decant junto a la botella");
    const base = await contenidoMinimoDeDecants(clienta);
    const secciones = base["secciones"] as Array<Record<string, unknown>>;
    secciones[0] = { ...secciones[0], imagen: foto.id };
    await crearSitio(clienta, { publicado: false, datos: { ...base, secciones } });
    await crearProducto(clienta, { nombre: "Nordeste Rosé", numeroDeBotella: "B07", imagenDePrueba: foto.id });

    const respuesta = await pedir("PATCH", `/api/medios/${foto.id}`, { como: await crearDuena(clienta), json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    // Nombra el primer lugar: con la sección de decants libre, es el producto y no la portada.
    const mensajes = await mensajesDe(respuesta);
    expect(mensajes).toContain(mensajeDeEnUso("Nordeste Rosé, foto de prueba"));
    expect(mensajes).not.toContain(mensajeDeEnUso(ETIQUETAS_DE_TIPO.portada));
    expect(await marcada(foto.id)).toBe(false);
  });

  it("marcar la foto 1 de un producto pasa", async () => {
    const clienta = await crearClienta();
    const producto = await crearProducto(clienta);
    const foto1 = producto.imagen;
    if (typeof foto1 !== "number") throw new Error("El producto de prueba no tiene foto");

    const respuesta = await pedir("PATCH", `/api/medios/${foto1}`, { como: await crearDuena(clienta), json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(200);
    expect(await marcada(foto1)).toBe(true);
  });

  it("una persona sin sitio.ver tampoco marca una foto que está en uso", async () => {
    const { clienta, sitio } = await conSitio();
    const perfil = await crearPerfil({ tipo: "clienta", permisos: ["fotos.ver", "fotos.editar"] });
    const sinSitioVer = await crearPersona({ tipo: "clienta", clientas: [clienta], perfiles: [perfil] });
    const foto = fotoDeLaPortada(sitio);

    const respuesta = await pedir("PATCH", `/api/medios/${foto}`, { como: sinSitioVer, json: { esIlustrativa: true } });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso(ETIQUETA_DE_LA_PORTADA));
    expect(await marcada(foto)).toBe(false);
  });

  it("una foto que ya estaba marcada y quedó en uso no se rechaza al editarle otro campo", async () => {
    const { sitio, titular } = await conSitio();
    const foto = fotoDeLaPortada(sitio);
    // Una marca de antes de que existieran las reglas, ya en uso: directo en la base, que es como puede haber quedado.
    await payload.db.drizzle.execute(sql`UPDATE medios SET es_ilustrativa = true WHERE id = ${foto}`);
    expect(await marcada(foto)).toBe(true);

    const respuesta = await pedir("PATCH", `/api/medios/${foto}`, { como: titular, json: { textoAlternativo: "Otro texto" } });

    expect(respuesta.status).toBe(200);
    expect(await marcada(foto)).toBe(true);
  });

  it("lista cada lugar una vez: primero las secciones, después los ajustes y al final las pruebas de los productos", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta);
    const foto = fotoDeLaPortada(sitio);
    await guardarBorrador(sitio, { seo: { titulo: "Sitio de prueba", descripcion: "Un sitio de prueba.", imagen: foto } });
    const prueba = await crearProducto(clienta, { nombre: "Perfume uno", imagenDePrueba: foto });

    const lugares = await lugaresDondeSeUsaLaFoto(await peticionDeSistema(), foto);

    expect(lugares).toEqual([ETIQUETA_DE_LA_PORTADA, ETIQUETA_DE_BUSCADORES, `${prueba.nombre}, foto de prueba`]);
  });

  it("una foto sin ningún lugar no tiene lugares, y la foto 1 de un producto tampoco cuenta", async () => {
    const clienta = await crearClienta();
    const sinUso = await subirMedio(clienta, "Sin uso");
    const producto = await crearProducto(clienta);

    const req = await peticionDeSistema();
    expect(await lugaresDondeSeUsaLaFoto(req, sinUso.id)).toEqual([]);
    expect(await lugaresDondeSeUsaLaFoto(req, producto.imagen as number)).toEqual([]);
  });

  it("reemplazar el archivo de una foto en uso y marcarla en el mismo pedido se rechaza sin perder el archivo", async () => {
    const { sitio, titular } = await conSitio();
    const id = fotoDeLaPortada(sitio);
    const antes = await guardada(id);
    const archivoAnterior = path.join(process.env["MEDIA_DIR"]!, antes.filename!);
    expect(existsSync(archivoAnterior)).toBe(true);
    const nueva = imagenDePrueba();

    const respuesta = await pedir("PATCH", `/api/medios/${id}`, {
      como: titular,
      archivo: { nombre: "otra-foto.png", tipo: nueva.tipo, contenido: nueva.contenido },
      campos: { esIlustrativa: true },
    });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(mensajeDeEnUso(ETIQUETA_DE_LA_PORTADA));
    expect(existsSync(archivoAnterior)).toBe(true);
    const despues = await guardada(id);
    expect(despues.filename).toBe(antes.filename);
    expect(despues.esIlustrativa).toBe(false);
  });
});

describe("reemplazar el archivo y cambiar la marca en el mismo pedido", () => {
  async function pedirReemplazo(quien: UsuarioDeTest, id: number, esIlustrativa: boolean): Promise<Response> {
    const nueva = imagenDePrueba();
    return pedir("PATCH", `/api/medios/${id}`, {
      como: quien,
      archivo: { nombre: "otra-foto.png", tipo: nueva.tipo, contenido: nueva.contenido },
      campos: { esIlustrativa },
    });
  }

  it("una persona del cliente no desmarca una foto así, y el archivo anterior sigue en su lugar", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Frasco marcado", { esIlustrativa: true });
    const archivoAnterior = path.join(process.env["MEDIA_DIR"]!, foto.filename!);

    const respuesta = await pedirReemplazo(await crearDuena(clienta), foto.id, false);

    expect(respuesta.status).toBe(403);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_SOLO_AXS);
    expect(existsSync(archivoAnterior)).toBe(true);
    expect((await guardada(foto.id)).filename).toBe(foto.filename);
    expect(await marcada(foto.id)).toBe(true);
  });

  it("Axs sí: cambia el archivo y apaga la marca", async () => {
    const foto = await subirMedio(await crearClienta(), "Frasco marcado", { esIlustrativa: true });

    const respuesta = await pedirReemplazo(await crearAdministradorAxs(), foto.id, false);

    expect(respuesta.status).toBe(200);
    const despues = await guardada(foto.id);
    expect(despues.filename).not.toBe(foto.filename);
    expect(despues.esIlustrativa).toBe(false);
  });

  it("una foto que no está en uso se reemplaza y se marca en el mismo pedido", async () => {
    const clienta = await crearClienta();
    const foto = await subirMedio(clienta, "Foto suelta");

    const respuesta = await pedirReemplazo(await crearDuena(clienta), foto.id, true);

    expect(respuesta.status).toBe(200);
    expect(await marcada(foto.id)).toBe(true);
  });
});

describe("la foto de prueba de un producto es real", () => {
  it("un producto no guarda como prueba una foto marcada", async () => {
    const clienta = await crearClienta();
    const marcadaComoIlustrativa = await subirMedio(clienta, "Decant ilustrativo", { esIlustrativa: true });
    const producto = await crearProducto(clienta, { nombre: "Perfume de prueba real" });

    const alEditar = await mensajesDeRechazo(
      payload.update({
        collection: "productos",
        id: producto.id,
        data: { numeroDeBotella: "B07", imagenDePrueba: marcadaComoIlustrativa.id },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      }),
    );
    expect(alEditar).toContain(MENSAJE_PRUEBA_REAL);
    expect((await payload.findByID({ collection: "productos", id: producto.id, depth: 0, overrideAccess: true })).imagenDePrueba ?? null).toBeNull();

    const alCrear = await mensajesDeRechazo(
      payload.create({
        collection: "productos",
        data: {
          nombre: "Perfume nuevo con prueba ilustrativa",
          casa: "Casa de prueba",
          genero: "unisex",
          familia: "citrica",
          presentaciones: [{ etiqueta: "Decant 10 ml", precio: { monto: 9500, desde: false } }],
          imagen: (await subirMedio(clienta, "Frasco")).id,
          clienta: clienta.id,
          imagenDePrueba: marcadaComoIlustrativa.id,
        },
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      }),
    );
    expect(alCrear).toContain(MENSAJE_PRUEBA_REAL);
  });

  it("por REST también se rechaza, en el campo de la foto de prueba", async () => {
    const clienta = await crearClienta();
    const marcadaComoIlustrativa = await subirMedio(clienta, "Decant ilustrativo", { esIlustrativa: true });
    const producto = await crearProducto(clienta);

    const respuesta = await pedir("PATCH", `/api/productos/${producto.id}`, {
      como: await crearDuena(clienta),
      json: { imagenDePrueba: marcadaComoIlustrativa.id },
    });

    expect(respuesta.status).toBe(400);
    expect(await mensajesDe(respuesta)).toContain(MENSAJE_PRUEBA_REAL);
  });

  it("una foto real como prueba se guarda, y la foto marcada como foto 1 del producto también", async () => {
    const clienta = await crearClienta();
    const real = await subirMedio(clienta, "Decant real");
    const frascoIlustrativo = await subirMedio(clienta, "Frasco ilustrativo", { esIlustrativa: true });

    const producto = await crearProducto(clienta, { imagen: frascoIlustrativo.id, imagenDePrueba: real.id });

    expect(producto.imagen).toBe(frascoIlustrativo.id);
    expect(producto.imagenDePrueba).toBe(real.id);
  });
});
