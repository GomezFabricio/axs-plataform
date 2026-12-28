import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, MOLDES, type ContenidoDeSitio, type Molde, type SeccionDe } from "@axs/cms-client";
import type { Clienta, Producto, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { PermisoDenegado } from "@/permisos/errores";
import {
  contenidoMinimoDeDecants,
  contenidoMinimoDeMarcaPersonal,
  crearAdministradorAxs,
  crearClienta,
  crearDuena,
  crearPerfil,
  crearPersona,
  crearProducto,
  crearSitio,
  obtenerPayloadDeTest,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { erroresDe, estadoDe, guardarBorrador, publicar, restaurar, seccionesDe, versionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { pedir } from "../soporte/http";
import { conElMoldeCambiado } from "../soporte/moldeSinTipo";

/**
 * La portada con giro en el CMS (tarea 3 del rediseño de los sitios, DP8): la variante `giro` de la portada suma un énfasis, el
 * producto y el material del video que arma Axs (`clientas.editar`), y tres textos de los controles. El cliente elige la variante,
 * edita el título y sus textos, pero no cambia el producto ni el material. Ningún molde de hoy ofrece la variante: los tests le
 * suman el giro al de decants mientras corren. Decants no tiene leyenda de imagen ilustrativa (D8): no hay texto de leyenda.
 */

const MENSAJE_SOLO_AXS_ARMA = "Solo Axs cambia los productos y el material de una sección de lujo.";
const MENSAJE_MATERIAL = "Ese material no existe para este sitio.";
const MENSAJE_ENFASIS = "El énfasis tiene que ser una parte del título, escrita igual.";
const TEXTOS_DE_LA_PORTADA = { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" };
const MATERIAL = "portada-de-prueba";
const OTRO_MATERIAL = "otra-portada-de-prueba";
/** Un catálogo común, de los que el molde de decants ya ofrece: muestra todos los productos del cliente. */
const CATALOGO: Seccion = {
  blockType: "catalogo",
  variante: "grilla",
  visible: true,
  titulo: "Nuestros perfumes",
  mostrarFiltros: true,
  gruposDeFiltros: ["genero", "familia"],
  accion: { tipo: "whatsapp", mensaje: null },
  mensajeDeConsulta: "Hola, ¿tienen {producto} en {presentacion}?",
  textos: {
    todos: "Todos",
    verMas: "Ver más",
    sinResultados: "Nada con ese filtro.",
    consultar: "Consultar",
    salida: "Salida",
    corazon: "Corazón",
    fondo: "Fondo",
    cerrar: "Cerrar",
    paraCuando: "Para cuándo",
    botella: "Botella {numero}",
    prueba: "El decant junto a la botella de la que sale.",
  },
};

let payload: Payload;
let contador = 0;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** El molde de decants ofreciendo además la portada con giro y su material, y publicable con tres secciones visibles. */
function conLaPortadaConGiro<T>(accion: () => Promise<T> | T): Promise<T> {
  const original = MOLDES.decants;
  return conElMoldeCambiado(
    "decants",
    {
      tipos: { ...original.tipos, portada: [...(original.tipos.portada ?? []), "giro"] } as Molde["tipos"],
      material: { ...original.material, portada: [MATERIAL, OTRO_MATERIAL] },
      minimoDeVisibles: 3,
    },
    accion,
  );
}

/** Un sitio de decants en borrador, con la portada en `giro` con ese producto y ese material, que arma el sistema (Axs). */
async function sitioConGiro(clienta: Clienta, producto: Pick<Producto, "id">, extra: Seccion = {}, publicado = false, masSecciones: Seccion[] = []): Promise<Sitio> {
  const base = await contenidoMinimoDeDecants(clienta);
  const [portada, ...resto] = base["secciones"] as Seccion[];
  return crearSitio(clienta, {
    publicado,
    datos: {
      ...base,
      secciones: [{ ...portada, variante: "giro", producto: producto.id, material: MATERIAL, enfasis: "Formosa", textos: TEXTOS_DE_LA_PORTADA, ...extra }, ...resto, ...masSecciones],
    },
  });
}

/** El primer bloque de portada guardado del sitio, en la forma que importa. */
async function portadaDe(sitio: Sitio): Promise<Seccion> {
  const portada = (await seccionesDe(sitio)).find((bloque) => bloque["blockType"] === "portada");
  if (!portada) throw new Error("El sitio no tiene portada");
  return portada;
}

function conLaPortada(secciones: Seccion[], cambio: Seccion): Seccion[] {
  return secciones.map((bloque) => (bloque["blockType"] === "portada" ? { ...bloque, ...cambio } : bloque));
}

async function mensajeDe(respuesta: Response): Promise<unknown> {
  return ((await respuesta.json()) as { errors?: Array<{ message?: unknown }> }).errors?.[0]?.message;
}

function ipNueva(): string {
  contador += 1;
  return `198.18.2.${contador % 250}`;
}

/** Lo publicado, como lo pide el sitio. */
async function contenidoPublicado(clienta: Clienta): Promise<ContenidoDeSitio> {
  const respuesta = await pedir("GET", `/api/sitios/${clienta.slug}/contenido`, { cabeceras: { "x-forwarded-for": ipNueva() } });
  expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  return ContenidoDeSitioSchema.parse(await respuesta.json());
}

function laPortada(contenido: ContenidoDeSitio): SeccionDe<"portada"> {
  const portada = contenido.secciones.find((candidata): candidata is SeccionDe<"portada"> => candidata.tipo === "portada");
  if (!portada) throw new Error("Lo publicado no trae la portada");
  return portada;
}

/** Una persona de Axs con un perfil propio que tiene `clientas.editar` y edita sitios, sin ser la dueña de Axs. */
async function axsConPerfilPropio(): Promise<UsuarioDeTest> {
  const perfil = await crearPerfil({ tipo: "axs", permisos: ["clientas.ver", "clientas.editar", "sitio.ver", "sitio.editar"] });
  return crearPersona({ tipo: "axs", alcance: "todas", perfiles: [perfil] });
}

describe("lo que hace una persona del cliente con la portada con giro", () => {
  it("cambia el título y la variante, pero no el material ni el producto: 200, y quedan como estaban", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta, { nombre: "Amber Oud Gold Edition" });
      const otro = await crearProducto(clienta, { nombre: "Otro perfume" });
      const sitio = await sitioConGiro(clienta, producto);
      const titular = await crearDuena(clienta);
      const secciones = conLaPortada(await seccionesDe(sitio), {
        titulo: "Hola, soy de Formosa y vendo decants.",
        variante: "retratoAlCostado",
        material: OTRO_MATERIAL,
        producto: otro.id,
      });

      const respuesta = await guardarBorrador(titular, sitio, { secciones });

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({
        titulo: "Hola, soy de Formosa y vendo decants.",
        variante: "retratoAlCostado",
        material: MATERIAL,
        producto: producto.id,
      });
    });
  });

  it("no cambia el material ni el producto por la API local con overrideAccess: ahí el acceso de campo no corre y la regla es la barrera", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta);
      const otro = await crearProducto(clienta);
      const sitio = await sitioConGiro(clienta, producto);
      const titular = await crearDuena(clienta);
      const antes = await estadoDe(sitio);

      for (const cambio of [{ material: OTRO_MATERIAL }, { producto: otro.id }]) {
        const intento = payload.update({
          collection: "sitios",
          id: sitio.id,
          data: { secciones: conLaPortada(await seccionesDe(sitio), cambio) } as never,
          draft: true,
          overrideAccess: true,
          user: { ...titular, collection: "usuarios" },
        });
        await expect(intento).rejects.toBeInstanceOf(PermisoDenegado);
        await expect(intento).rejects.toThrow(MENSAJE_SOLO_AXS_ARMA);
      }
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  it("no la cambia por una portada sin su id: para Payload es otra sección y nacería sin lo que armó Axs", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const titular = await crearDuena(clienta);
      const antes = await estadoDe(sitio);
      const secciones = (await seccionesDe(sitio)).map((bloque) => {
        if (bloque["blockType"] !== "portada") return bloque;
        const { id: _id, ...sinId } = bloque;
        return sinId;
      });

      const respuesta = await guardarBorrador(titular, sitio, { secciones });

      expect(respuesta.status).toBe(403);
      expect(await mensajeDe(respuesta)).toBe(MENSAJE_SOLO_AXS_ARMA);
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  it("no quita la portada que armó Axs: guardar el sitio sin ella es 403 y queda como estaba", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const titular = await crearDuena(clienta);
      const antes = await estadoDe(sitio);
      const secciones = (await seccionesDe(sitio)).filter((bloque) => bloque["blockType"] !== "portada");

      const respuesta = await guardarBorrador(titular, sitio, { secciones });

      expect(respuesta.status).toBe(403);
      expect(await mensajeDe(respuesta)).toBe(MENSAJE_SOLO_AXS_ARMA);
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  it("al restaurar una versión, no pierde el material ni el producto que armó Axs", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta);
      const sitio = await sitioConGiro(clienta, producto);
      const titular = await crearDuena(clienta);
      expect((await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { titulo: "Hola, soy de Formosa y vendo decants." }) })).status).toBe(200);
      const [primera] = await versionesDe(sitio);

      const respuesta = await restaurar(titular, primera!, true);

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({ titulo: "Hola, soy de Formosa.", material: MATERIAL, producto: producto.id });
    });
  });
});

describe("lo que hace quien arma la portada con giro", () => {
  it("Axs cambia el material y el producto, y lo guardado lo trae", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const otro = await crearProducto(clienta, { nombre: "Otro perfume" });
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const axs = await crearAdministradorAxs();

      const respuesta = await guardarBorrador(axs, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { material: OTRO_MATERIAL, producto: otro.id }) });

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({ material: OTRO_MATERIAL, producto: otro.id });
    });
  });

  it("una persona con un perfil propio que tiene clientas.editar también: el permiso, no el rol", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const persona = await axsConPerfilPropio();

      const respuesta = await guardarBorrador(persona, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { material: OTRO_MATERIAL }) });

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({ material: OTRO_MATERIAL });
    });
  });

  it("un material que está en el molde se guarda", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));

      expect(await portadaDe(sitio)).toMatchObject({ variante: "giro", material: MATERIAL });
    });
  });

  it("un material que no está en el molde se rechaza, también en un borrador: Ese material no existe para este sitio.", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const axs = await crearAdministradorAxs();
      const antes = await estadoDe(sitio);

      const respuesta = await guardarBorrador(axs, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { material: "oud-de-otra-casa" }) });

      expect(respuesta.status).toBe(400);
      expect((await erroresDe(respuesta)).map(({ message, path }) => ({ message, path }))).toEqual([{ message: MENSAJE_MATERIAL, path: "secciones.0.material" }]);
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  it("un molde sin material de portada rechaza cualquier material, también el de otra sección de lujo", async () => {
    const clienta = await crearClienta();
    const base = await contenidoMinimoDeMarcaPersonal(clienta);
    const sitio = await crearSitio(clienta, { publicado: false, datos: base });
    const axs = await crearAdministradorAxs();
    const antes = await estadoDe(sitio);

    const respuesta = await guardarBorrador(axs, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { material: "zahir-noir-secuencia" }) });

    expect(respuesta.status).toBe(400);
    expect((await erroresDe(respuesta)).map(({ message, path }) => ({ message, path }))).toEqual([{ message: MENSAJE_MATERIAL, path: "secciones.0.material" }]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("una persona del cliente cambia una portada común, que no tiene material: Rocío y Acosta siguen como estaban", async () => {
    const clienta = await crearClienta();
    const sitio = await crearSitio(clienta, { publicado: false, datos: await contenidoMinimoDeMarcaPersonal(clienta) });
    const titular = await crearDuena(clienta);

    const respuesta = await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { titulo: "Hola, soy de Clorinda." }) });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
    expect(await portadaDe(sitio)).toMatchObject({ titulo: "Hola, soy de Clorinda.", variante: "retratoAlCostado" });
  });
});

describe("el énfasis de la portada", () => {
  it("uno que no está en el título se rechaza con su mensaje, también en un borrador", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const titular = await crearDuena(clienta);
      const antes = await estadoDe(sitio);

      // «formosa» en minúscula no es una parte del título escrita igual.
      for (const enfasis of ["Clorinda", "formosa"]) {
        const respuesta = await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { enfasis }) });
        expect(respuesta.status).toBe(400);
        expect((await erroresDe(respuesta)).map(({ message, path }) => ({ message, path }))).toEqual([{ message: MENSAJE_ENFASIS, path: "secciones.0.enfasis" }]);
      }
      expect(await estadoDe(sitio)).toEqual(antes);
    });
  });

  it("uno que está en el título se guarda, y lo publicado lo trae; si el título cambia y ya no lo lleva, se rechaza", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const titular = await crearDuena(clienta);

      const bien = await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { enfasis: "soy de" }) });
      expect(bien.status, await bien.clone().text()).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({ enfasis: "soy de" });

      const mal = await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { titulo: "Hola, vendo decants." }) });
      expect(mal.status).toBe(400);
      expect((await erroresDe(mal)).map(({ message }) => message)).toEqual([MENSAJE_ENFASIS]);
    });
  });

  it("fuera de la variante giro no se exige: con un énfasis guardado, pasar a retratoAlCostado y cambiar el título sin esa palabra se guarda", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      const titular = await crearDuena(clienta);

      const respuesta = await guardarBorrador(titular, sitio, {
        secciones: conLaPortada(await seccionesDe(sitio), { variante: "retratoAlCostado", titulo: "Hola, vendo decants." }),
      });

      expect(respuesta.status, await respuesta.clone().text()).toBe(200);
      // El valor guardado se queda: vuelve si la variante vuelve a ser giro (y entonces la regla lo vuelve a exigir).
      expect(await portadaDe(sitio)).toMatchObject({ variante: "retratoAlCostado", titulo: "Hola, vendo decants.", enfasis: "Formosa" });
      const vuelta = await guardarBorrador(titular, sitio, { secciones: conLaPortada(await seccionesDe(sitio), { variante: "giro" }) });
      expect(vuelta.status).toBe(400);
      expect((await erroresDe(vuelta)).map(({ message }) => message)).toEqual([MENSAJE_ENFASIS]);
    });
  });

  it("en lo publicado, una portada que no es giro llega con énfasis nulo aunque lo tenga guardado", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta), { variante: "retratoAlCostado" });
      expect((await publicar(await crearAdministradorAxs(), sitio)).status).toBe(200);
      expect(await portadaDe(sitio)).toMatchObject({ enfasis: "Formosa" });

      expect(laPortada(await contenidoPublicado(clienta)).enfasis).toBeNull();
    });
  });

  it("vacío se guarda y llega nulo", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta), { enfasis: "" });
      const axs = await crearAdministradorAxs();
      expect((await publicar(axs, sitio)).status).toBe(200);

      expect(laPortada(await contenidoPublicado(clienta)).enfasis).toBeNull();
    });
  });
});

describe("la portada con giro en lo publicado", () => {
  it("la variante giro con su producto llega con giro, énfasis y textos, sin ninguna leyenda", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta, { nombre: "Amber Oud Gold Edition", casa: "Al Haramain" });
      const sitio = await sitioConGiro(clienta, producto);
      expect((await publicar(await crearAdministradorAxs(), sitio)).status).toBe(200);

      const portada = laPortada(await contenidoPublicado(clienta));

      expect(portada.variante).toBe("giro");
      expect(portada.enfasis).toBe("Formosa");
      expect(portada.giro).toMatchObject({ material: MATERIAL, producto: { id: producto.id, nombre: "Amber Oud Gold Edition", casa: "Al Haramain" } });
      expect(portada.textos).toEqual(TEXTOS_DE_LA_PORTADA);
      // D8 y G6: decants no tiene leyenda de imagen ilustrativa, ni como campo ni como texto.
      expect(Object.keys(portada.textos).sort()).toEqual(["pausar", "seguir", "verElGiro"]);
    });
  });

  it("con su producto inactivo llega con giro nulo", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta, { nombre: "Que se apaga" });
      const sitio = await sitioConGiro(clienta, producto);
      expect((await publicar(await crearAdministradorAxs(), sitio)).status).toBe(200);
      await payload.update({ collection: "productos", id: producto.id, data: { activo: false }, overrideAccess: true, user: ACTOR_DE_SISTEMA });

      const portada = laPortada(await contenidoPublicado(clienta));

      expect(portada.variante).toBe("giro");
      expect(portada.giro).toBeNull();
    });
  });

  it("con el producto de otro cliente llega con giro nulo", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const ajeno = await crearProducto(await crearClienta(), { nombre: "De otro cliente" });
      const sitio = await sitioConGiro(clienta, await crearProducto(clienta));
      expect((await publicar(await crearAdministradorAxs(), sitio)).status).toBe(200);
      // Un dato guardado saltando la regla de los productos: el contrato igual no lo trae.
      await payload.db.drizzle.execute(sql`UPDATE sitios_blocks_portada SET producto_id = ${ajeno.id} WHERE _parent_id = ${sitio.id}`);

      expect(laPortada(await contenidoPublicado(clienta)).giro).toBeNull();
    });
  });

  it("en retratoAlCostado llega con giro nulo aunque tenga material y producto, y el producto esté entre los que el sitio muestra", async () => {
    await conLaPortadaConGiro(async () => {
      const clienta = await crearClienta();
      const producto = await crearProducto(clienta);
      // Un catálogo en el sitio: sus productos son todos los del cliente, así el de la portada está entre los disponibles aunque el
      // endpoint no lo busque para una portada que no es `giro`. Sin él, esa barrera sola ocultaba la regla del armado del contrato.
      const sitio = await sitioConGiro(clienta, producto, { variante: "retratoAlCostado" }, false, [CATALOGO]);
      expect((await publicar(await crearAdministradorAxs(), sitio)).status).toBe(200);

      const contenido = await contenidoPublicado(clienta);
      const portada = laPortada(contenido);

      expect(contenido.secciones.some((seccion) => seccion.tipo === "catalogo" && seccion.productos.some((visto) => visto.id === producto.id))).toBe(true);
      expect(portada.variante).toBe("retratoAlCostado");
      expect(portada.giro).toBeNull();
    });
  });

  it("una portada común llega con giro y énfasis nulos y con los textos de partida: Rocío y Acosta no cambian", async () => {
    const clienta = await crearClienta();
    await crearSitio(clienta, { datos: await contenidoMinimoDeMarcaPersonal(clienta) });

    const portada = laPortada(await contenidoPublicado(clienta));

    expect(portada).toMatchObject({ variante: "retratoAlCostado", giro: null, enfasis: null, textos: TEXTOS_DE_LA_PORTADA });
  });
});
