import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { contenidoParaDescargar } from "@/cobros/servicios/descarga";
import type { Clienta, Medio, Producto, Suscripcion, Video } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import {
  crearClienta,
  crearCobro,
  crearDuena,
  crearEditora,
  crearProducto,
  crearSitio,
  crearSuscripcion,
  obtenerPayloadDeTest,
  peticionDe,
  subirMedio,
  subirVideo,
} from "../../soporte/fabricas";
import type { UsuarioDeTest } from "../../soporte/fabricas";
import { pedir } from "../../soporte/http";

/**
 * «Descargar mi contenido» (diseño de suscripciones y cobros, sección 14; D13, L16 del preflight): un JSON con los textos del sitio
 * publicado y del borrador, cada foto y video con su dirección pública, y los productos con sus campos de decants. Solo lo del cliente
 * que se pide y solo para quien lo alcanza con `cobros.ver`: nada de otro cliente, de cobros ni de las personas del panel.
 */

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

interface Caso {
  clienta: Clienta;
  titular: UsuarioDeTest;
  foto: Medio;
  prueba: Medio;
  video: Video;
  producto: Producto;
  suscripcion: Suscripcion;
  textoPublicado: string;
  textoDelBorrador: string;
}

/** Un cliente con su sitio publicado y un borrador más nuevo, una foto, un video, un producto de decants y una suscripción con un cobro. */
async function unCaso(): Promise<Caso> {
  contador += 1;
  const clienta = await crearClienta({ sinSuscripcion: true, nombre: `Decants Formosa ${contador}` });
  const titular = await crearDuena(clienta);
  const textoPublicado = `Sitio publicado ${contador}`;
  const sitio = await crearSitio(clienta, { datos: { nombre: textoPublicado } });
  const textoDelBorrador = `Borrador sin publicar ${contador}`;
  await payload.update({ collection: "sitios", id: sitio.id, data: { nombre: textoDelBorrador }, draft: true, overrideAccess: true, user: ACTOR_DE_SISTEMA });
  const foto = await subirMedio(clienta, `Frasco de la vidriera ${contador}`);
  const prueba = await subirMedio(clienta, `Decant junto a la botella ${contador}`);
  const video = await subirVideo(clienta, `Video del local ${contador}`);
  const producto = await crearProducto(clienta, {
    nombre: `Ciruela Negra ${contador}`,
    notasSimples: [{ nota: "ciruela" }, { nota: "cacao" }],
    paraCuando: { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Noche · salidas" },
    numeroDeBotella: "B07",
    imagen: foto.id,
    imagenDePrueba: prueba.id,
  });
  const suscripcion = await crearSuscripcion(clienta, { correoDelPagador: `pagadora-${contador}@ejemplo.invalid` });
  await crearCobro(clienta, { suscripcion: suscripcion.id, estado: "aprobado", monto: 31337 });
  return { clienta, titular, foto, prueba, video, producto, suscripcion, textoPublicado, textoDelBorrador };
}

describe("descargar el contenido", () => {
  it("la descarga trae los textos y las direcciones de sus fotos y nada de otro cliente", async () => {
    const propio = await unCaso();
    const ajeno = await unCaso();
    const contenido = await contenidoParaDescargar(await peticionDe(propio.titular), propio.clienta.id);
    const texto = JSON.stringify(contenido);

    expect(contenido.sitio).toMatchObject({ publicado: { nombre: propio.textoPublicado }, borrador: { nombre: propio.textoDelBorrador } });
    expect(contenido.fotos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: propio.foto.id, url: propio.foto.url, textoAlternativo: propio.foto.textoAlternativo }),
        expect.objectContaining({ id: propio.prueba.id, url: propio.prueba.url }),
      ]),
    );
    expect(contenido.videos).toEqual([expect.objectContaining({ id: propio.video.id, url: propio.video.url, nombre: propio.video.nombre })]);
    const [producto, ...otros] = contenido.productos;
    expect(otros).toEqual([]);
    expect(producto).toMatchObject({
      nombre: propio.producto.nombre,
      notasSimples: [expect.objectContaining({ nota: "ciruela" }), expect.objectContaining({ nota: "cacao" })],
      paraCuando: { momentos: ["noche"], estaciones: ["otono", "invierno"], frase: "Noche · salidas" },
      numeroDeBotella: "B07",
      imagen: { id: propio.foto.id, url: propio.foto.url },
      imagenDePrueba: { id: propio.prueba.id, url: propio.prueba.url },
    });

    for (const delOtro of [ajeno.textoPublicado, ajeno.textoDelBorrador, ajeno.foto.url!, ajeno.video.url!, ajeno.producto.nombre, ajeno.clienta.nombre]) {
      expect(texto).not.toContain(delOtro);
    }
  });

  it("la descarga no trae cobros ni datos de las personas", async () => {
    const caso = await unCaso();
    const contenido = await contenidoParaDescargar(await peticionDe(caso.titular), caso.clienta.id);
    const texto = JSON.stringify(contenido);

    for (const dato of [caso.titular.email, caso.suscripcion.correoDelPagador!, caso.suscripcion.referencia, "31337", "29900"]) {
      expect(texto).not.toContain(dato);
    }
    expect(Object.keys(contenido).sort()).toEqual(["cliente", "fotos", "productos", "sitio", "videos"]);
  });

  it("una persona del cliente A no descarga el de B, y lo mismo con un cliente que no existe", async () => {
    const a = await unCaso();
    const b = await unCaso();
    const req = await peticionDe(a.titular);
    await expect(contenidoParaDescargar(req, b.clienta.id)).rejects.toBeInstanceOf(PermisoDenegado);
    const deOtro = await contenidoParaDescargar(req, b.clienta.id).catch((error: Error) => error.message);
    const inexistente = await contenidoParaDescargar(req, 9_999_999).catch((error: Error) => error.message);
    expect(inexistente).toBe(deOtro);
  });

  it("sin cobros.ver no se descarga", async () => {
    const caso = await unCaso();
    await expect(contenidoParaDescargar(await peticionDe(await crearEditora(caso.clienta)), caso.clienta.id)).rejects.toBeInstanceOf(PermisoDenegado);
  });

  it("la ruta da el archivo del cliente del espacio, y sin sesión no da nada", async () => {
    const caso = await unCaso();
    const respuesta = await pedir("GET", "/api/cobros/panel/descarga", { como: caso.titular });
    expect(respuesta.status).toBe(200);
    expect(respuesta.headers.get("content-disposition")).toMatch(/^attachment; filename="[^"]+\.json"$/);
    expect(respuesta.headers.get("cache-control")).toBe("no-store");
    expect(JSON.stringify(await respuesta.json())).toContain(caso.textoDelBorrador);

    expect((await pedir("GET", "/api/cobros/panel/descarga")).status).toBe(401);
  });
});
