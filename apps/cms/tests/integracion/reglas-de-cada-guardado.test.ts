import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { archivosDeLaClientaDelSitio, reglasDeCadaGuardado } from "@/secciones/reglas/hooks";
import {
  crearClienta,
  crearDuena,
  crearSitio,
  obtenerPayloadDeTest,
  subirMedio,
  subirVideo,
  ultimaVersionDe,
} from "../soporte/fabricas";
import type { UsuarioDeTest } from "../soporte/fabricas";
import { pedir } from "../soporte/http";
import { conElEstiloFueraDelMolde, conElTipoFueraDelMolde, conLaPaletaFueraDelMolde, conLaVarianteFueraDelMolde } from "../soporte/moldeSinTipo";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Las reglas que protegen el dato se comprueban en cada guardado, también en borrador (Payload no
 * valida los campos de un borrador), por la API de Payload y por la API local. Cada rechazo
 * comprueba además que lo guardado no cambió. Las secciones del sitio de prueba son, en orden: la
 * portada (0), el propósito (1), las marcas (2) y las preguntas (3).
 */

type Seccion = Record<string, unknown>;
type ErrorDeCampo = { message: string; path: string; label?: string };

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Un cliente con su sitio publicado y su Titular. */
async function clienteConSitio(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest }> {
  const clienta = await crearClienta();
  return { clienta, sitio: await crearSitio(clienta), titular: await crearDuena(clienta) };
}

/** Las secciones del último borrador, para armar un cambio sobre ellas. */
async function seccionesDe(sitio: Pick<Sitio, "id">): Promise<Seccion[]> {
  return structuredClone((await ultimaVersionDe(sitio)).secciones ?? []) as unknown as Seccion[];
}

/** Lo guardado de un sitio que cambiaría si alguien lo tocara. */
async function estadoDe(sitio: Pick<Sitio, "id">) {
  const ultima = await ultimaVersionDe(sitio);
  const { totalDocs } = await payload.countVersions({
    collection: "sitios",
    where: { parent: { equals: sitio.id } },
    overrideAccess: true,
  });
  return { actualizado: ultima.updatedAt, versiones: totalDocs, contenido: JSON.stringify(ultima) };
}

/** Guarda un borrador por la API REST como esa persona. */
function guardarBorrador(titular: UsuarioDeTest, sitio: Pick<Sitio, "id">, datos: Record<string, unknown>) {
  return pedir("PATCH", `/api/sitios/${sitio.id}?draft=true`, { como: titular, json: datos });
}

/** Lo que dice Payload de cada campo inválido. */
async function erroresDe(respuesta: Response): Promise<ErrorDeCampo[]> {
  const cuerpo = (await respuesta.json()) as { errors?: Array<{ data?: { errors?: ErrorDeCampo[] } }> };
  return (cuerpo.errors ?? []).flatMap((error) => error.data?.errors ?? []);
}

/** Espera un 400 con exactamente esos errores y comprueba que el sitio quedó como estaba. */
async function esperarRechazo(
  sitio: Pick<Sitio, "id">,
  pedido: () => Promise<Response>,
  esperados: ErrorDeCampo[],
): Promise<void> {
  const antes = await estadoDe(sitio);

  const respuesta = await pedido();

  expect(respuesta.status).toBe(400);
  expect(await erroresDe(respuesta)).toEqual(esperados);
  expect(await estadoDe(sitio)).toEqual(antes);
}

/** Una sección de reels con un reel de ese cliente. */
async function seccionDeReels(clienta: Clienta, accion?: unknown): Promise<Seccion> {
  const video = await subirVideo(clienta);
  const portada = await subirMedio(clienta, "Portada del reel");
  return {
    blockType: "sabrinaReels",
    variante: "pasarela",
    visible: true,
    titulo: "Reels",
    // Sin `accion` el reel no la trae: Payload responde 500 a un grupo mandado como `null`.
    reels: [{ titulo: "Un reel", video: video.id, imagen: portada.id, ...(accion ? { accion } : {}) }],
  };
}

describe("las reglas de cada guardado, en un borrador", () => {
  it("un borrador no puede usar una sección que el molde no tiene", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.push({ blockType: "testimonios", variante: "destacadoYLista", visible: true, titulo: "Opiniones", testimonios: [] });

    await conElTipoFueraDelMolde("testimonios", () =>
      esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
        { path: "secciones.4", message: "«Opiniones» no se puede usar en este sitio." },
      ]),
    );
  });

  it("un borrador no puede usar una variante que el molde no ofrece", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[3] = { ...secciones[3], variante: "abierta" };

    // Es un PATCH parcial (sin `molde`): se juzga contra el molde guardado, no contra lo que llega. El molde de Sabrina
    // ofrece las dos variantes de las preguntas: se prueba con un molde que solo ofrece la plegada.
    await conLaVarianteFueraDelMolde("faq", "abierta", () =>
      esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
        { path: "secciones.3.variante", message: "Esa variante no está disponible para «Preguntas frecuentes»." },
      ]),
    );
  });

  it("un borrador no puede usar una paleta que el molde no ofrece", async () => {
    const { sitio, titular } = await clienteConSitio();

    // El molde de Sabrina ofrece sus dos paletas: se prueba con un molde que solo ofrece la rosa.
    await conLaPaletaFueraDelMolde("sabrinaAlternativa", () =>
      esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { paleta: "sabrinaAlternativa" }), [
        { path: "paleta", message: "Esa paleta no está disponible para este sitio." },
      ]),
    );
  });

  it("un borrador no puede usar un estilo que el molde no ofrece", async () => {
    const { sitio, titular } = await clienteConSitio();

    // El molde de Sabrina ofrece los dos estilos: se prueba con un molde que solo ofrece `suave`.
    await conElEstiloFueraDelMolde("sin-animacion", () =>
      esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { estiloDeAnimacion: "sin-animacion" }), [
        { path: "estiloDeAnimacion", message: "Ese estilo de animación no está disponible para este sitio." },
      ]),
    );
  });

  it("un borrador puede usar los dos estilos de animación que el molde ofrece", async () => {
    const { sitio, titular } = await clienteConSitio();

    for (const estilo of ["sin-animacion", "suave"] as const) {
      const respuesta = await guardarBorrador(titular, sitio, { estiloDeAnimacion: estilo });

      expect(respuesta.status).toBe(200);
      expect((await ultimaVersionDe(sitio)).estiloDeAnimacion).toBe(estilo);
    }
  });

  it("un borrador puede usar las dos paletas y las dos variantes de preguntas que el molde ofrece", async () => {
    const { sitio, titular } = await clienteConSitio();

    for (const [paleta, variante] of [["sabrinaAlternativa", "abierta"], ["sabrinaRosa", "acordeon"]] as const) {
      const secciones = (await seccionesDe(sitio)).map((seccion) => (seccion["blockType"] === "faq" ? { ...seccion, variante } : seccion));
      const respuesta = await guardarBorrador(titular, sitio, { paleta, secciones });

      expect(respuesta.status).toBe(200);
      const guardada = await ultimaVersionDe(sitio);
      expect(guardada.paleta).toBe(paleta);
      expect(guardada.secciones?.find((seccion) => seccion.blockType === "faq")).toMatchObject({ variante });
    }
  });

  it("un borrador no puede usar un ícono fuera de la lista", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[1] = { ...secciones[1], icono: "no-existe" };

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: "secciones.1.icono", message: "Ese ícono no está en la lista." },
    ]);
  });

  it("un borrador no puede guardar un enlace que no es https:// (pie, reel y acción)", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const malo = "javascript:alert(1)";
    const mensaje = "El enlace tiene que empezar con https://";
    const secciones = await seccionesDe(sitio);

    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { pie: { nombre: "N", descripcion: "D", nota: "N", enlaces: [{ texto: "Red", icono: "link", url: malo }] } }),
      [{ path: "pie.enlaces.0.url", message: mensaje }],
    );
    await esperarRechazo(
      sitio,
      async () =>
        guardarBorrador(titular, sitio, { secciones: [...secciones, await seccionDeReels(clienta, { tipo: "enlace", url: malo })] }),
      [{ path: "secciones.4.reels.0.accion.url", message: mensaje }],
    );
    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { cabecera: { boton: { texto: "Hola", accion: { tipo: "enlace", url: malo } } } }),
      [{ path: "cabecera.boton.accion.url", message: mensaje }],
    );
  });

  it("un borrador no puede pasar el largo máximo de un texto", async () => {
    const { sitio, titular } = await clienteConSitio();

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { nombre: "a".repeat(31) }), [
      { path: "nombre", message: "Este texto admite hasta 30 caracteres." },
    ]);
  });

  it("el texto del enlace de los reels también tiene su largo máximo: 40 caracteres", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    const reels = (texto: string) => seccionDeReels(clienta).then((seccion) => ({ ...seccion, textoDelEnlace: texto }));

    await esperarRechazo(sitio, async () => guardarBorrador(titular, sitio, { secciones: [...secciones, await reels("a".repeat(41))] }), [
      { path: "secciones.4.textoDelEnlace", message: "Este texto admite hasta 40 caracteres." },
    ]);
    const respuesta = await guardarBorrador(titular, sitio, { secciones: [...secciones, await reels("a".repeat(40))] });
    expect(respuesta.status).toBe(200);
  });

  it("un borrador que cumple las reglas se guarda (control de los rechazos de arriba)", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[1] = { ...secciones[1], icono: "star" };

    const respuesta = await guardarBorrador(titular, sitio, {
      nombre: "a".repeat(30),
      secciones: [...secciones, await seccionDeReels(clienta, { tipo: "enlace", url: "https://instagram.com/sitio" })],
    });

    expect(respuesta.status).toBe(200);
    expect((await ultimaVersionDe(sitio)).nombre).toBe("a".repeat(30));
  });
});

describe("los archivos de un sitio son del cliente del sitio, también en un borrador", () => {
  const MENSAJE = "Ese archivo no es del cliente de este sitio.";

  it("un borrador no puede usar una foto de otra clienta", async () => {
    const { sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto ajena");
    const secciones = await seccionesDe(sitio);
    const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
    portada.escenas[0] = { ...portada.escenas[0], imagen: ajena.id };

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: "secciones.0.escenas.0.imagen", message: MENSAJE },
    ]);
  });

  it("ni la imagen para buscadores", async () => {
    const { sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto ajena");

    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { seo: { titulo: "T", descripcion: "D", imagen: ajena.id } }),
      [{ path: "seo.imagen", message: MENSAJE }],
    );
  });

  it("ni un video de otra clienta", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const ajeno = await subirVideo(await crearClienta());
    const reels = await seccionDeReels(clienta);
    (reels["reels"] as Array<Record<string, unknown>>)[0] = { ...(reels["reels"] as Seccion[])[0], video: ajeno.id };
    const secciones = [...(await seccionesDe(sitio)), reels];

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: "secciones.4.reels.0.video", message: MENSAJE },
    ]);
  });

  it("ni un archivo que no existe: el mismo mensaje que uno ajeno, para no decir cuáles existen", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
    portada.escenas[0] = { ...portada.escenas[0], imagen: 999_999_999 };

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: "secciones.0.escenas.0.imagen", message: MENSAJE },
    ]);
  });

  it("un sitio sin cliente no puede apuntar a ningún archivo: no hay de quién sea", async () => {
    const foto = await subirMedio(await crearClienta(), "Foto de otro cliente");

    // Es un alta de Axs (el sistema) que se olvidó del cliente: sin la regla, el archivo pasaría y la base
    // fallaría después, con un error que no dice qué campo está mal.
    const intento = payload.create({
      collection: "sitios",
      data: { molde: "sabrina", nombre: "Sin cliente", seo: { titulo: "T", descripcion: "D", imagen: foto.id } } as never,
      draft: true,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await expect(intento).rejects.toBeInstanceOf(ValidationError);
  });

  it("un borrador con archivos del propio cliente se guarda", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const propia = await subirMedio(clienta, "Otra foto propia");
    const secciones = await seccionesDe(sitio);
    const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
    portada.escenas[0] = { ...portada.escenas[0], imagen: propia.id };

    const respuesta = await guardarBorrador(titular, sitio, {
      secciones: [...secciones, await seccionDeReels(clienta)],
      seo: { titulo: "T", descripcion: "D", imagen: propia.id },
    });

    expect(respuesta.status).toBe(200);
  });
});

describe("lo que llega con otra forma o con una opción que no existe es un 400, nunca un 500", () => {
  const FORMA = "Ese dato no tiene la forma esperada.";
  const OPCION = "Esa opción no está disponible.";

  /** Una sección de pilares y otra de testimonios, para los campos que la de prueba no trae. */
  const conPilaresYTestimonios = async (sitio: Pick<Sitio, "id">, pilar: Seccion, testimonio: Seccion): Promise<Seccion[]> => [
    ...(await seccionesDe(sitio)),
    { blockType: "sabrinaPilares", variante: "mosaico", visible: true, titulo: "T", copete: "C", pilares: [pilar] },
    { blockType: "testimonios", variante: "destacadoYLista", visible: true, titulo: "T", testimonios: [testimonio] },
  ];
  const pilarValido = { icono: "star", titulo: "P", descripcion: "D", lugar: "compacto" };
  const testimonioValido = { cita: "C", nombre: "N", rol: "R", destacado: false };

  it("un grupo con nombre mandado como null: los de los ajustes", async () => {
    const { sitio, titular } = await clienteConSitio();

    for (const grupo of ["seo", "cabecera", "pie", "bandera", "datosDeContacto", "botonFlotante"]) {
      await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { [grupo]: null }), [{ path: grupo, message: FORMA }]);
    }
  });

  it("un grupo mandado como null dentro de una sección: un botón y su acción", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[0] = { ...secciones[0], botonPrincipal: null };
    const conAccionNula = structuredClone(secciones);
    conAccionNula[0] = { ...conAccionNula[0], botonPrincipal: { texto: "Hola", accion: null } };

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [{ path: "secciones.0.botonPrincipal", message: FORMA }]);
    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones: conAccionNula }), [
      { path: "secciones.0.botonPrincipal.accion", message: FORMA },
    ]);
  });

  it("una sección o un elemento de una lista que no es un objeto", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones: [null] }), [{ path: "secciones.0", message: FORMA }]);
    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones: ["x", ...secciones] }), [{ path: "secciones.0", message: FORMA }]);
    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { pie: { nombre: "N", descripcion: "D", nota: "N", enlaces: [null] } }),
      [{ path: "pie.enlaces.0", message: FORMA }],
    );
  });

  it("un checkbox que no es verdadero o falso", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[1] = { ...secciones[1], visible: "si" };

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [{ path: "secciones.1.visible", message: FORMA }]);
    await esperarRechazo(
      sitio,
      async () => guardarBorrador(titular, sitio, { secciones: await conPilaresYTestimonios(sitio, pilarValido, { ...testimonioValido, destacado: "si" }) }),
      [{ path: "secciones.5.testimonios.0.destacado", message: FORMA }],
    );
  });

  it("una fecha que no es una fecha", async () => {
    const { sitio, titular } = await clienteConSitio();

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { bandera: { venceEl: "no es una fecha" } }), [
      { path: "bandera.venceEl", message: FORMA },
    ]);
  });

  it("un texto que no es un texto", async () => {
    const { sitio, titular } = await clienteConSitio();

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { nombre: { a: 1 } }), [{ path: "nombre", message: FORMA }]);
  });

  it("un select con un valor que no es una de sus opciones: el lugar de un pilar y lo que hace una acción", async () => {
    const { sitio, titular } = await clienteConSitio();

    await esperarRechazo(
      sitio,
      async () => guardarBorrador(titular, sitio, { secciones: await conPilaresYTestimonios(sitio, { ...pilarValido, lugar: "enorme" }, testimonioValido) }),
      [{ path: "secciones.4.pilares.0.lugar", message: OPCION }],
    );
    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { cabecera: { boton: { texto: "Hola", accion: { tipo: "zzz" } } } }),
      [{ path: "cabecera.boton.accion.tipo", message: OPCION }],
    );
    await esperarRechazo(
      sitio,
      () => guardarBorrador(titular, sitio, { cabecera: { boton: { texto: "Hola", accion: { tipo: "seccion", destino: "noExiste" } } } }),
      [{ path: "cabecera.boton.accion.destino", message: OPCION }],
    );
  });

  it("un archivo cuyo id no puede existir (1.5 o más que el id más alto de la base) es el mismo error que uno ajeno", async () => {
    const { sitio, titular } = await clienteConSitio();
    for (const id of [1.5, 99_999_999_999]) {
      const secciones = await seccionesDe(sitio);
      const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
      portada.escenas[0] = { ...portada.escenas[0], imagen: id };

      await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
        { path: "secciones.0.escenas.0.imagen", message: "Ese archivo no es del cliente de este sitio." },
      ]);
    }
  });

  it("también lo rechaza para el sistema y con overrideAccess", async () => {
    const { sitio } = await clienteConSitio();
    const antes = await estadoDe(sitio);

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { seo: null } as never,
      draft: true,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await expect(intento).rejects.toBeInstanceOf(ValidationError);
    expect(await estadoDe(sitio)).toEqual(antes);
  });
});

describe("las reglas valen para todos", () => {
  it("las reglas de cada guardado valen también para el sistema", async () => {
    const { sitio } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.push({ blockType: "testimonios", variante: "destacadoYLista", visible: true, titulo: "Opiniones", testimonios: [] });
    const antes = await estadoDe(sitio);

    const intento = conElTipoFueraDelMolde("testimonios", () =>
      payload.update({
        collection: "sitios",
        id: sitio.id,
        data: { secciones } as never,
        draft: true,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      }),
    );

    await expect(intento).rejects.toBeInstanceOf(ValidationError);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("los archivos de otro cliente tampoco los acepta el sistema", async () => {
    const { sitio } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto ajena");

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { seo: { titulo: "T", descripcion: "D", imagen: ajena.id } },
      draft: true,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    await expect(intento).rejects.toBeInstanceOf(ValidationError);
  });
});

describe("una barrera, un test: al publicar también responde Payload, con su propio mensaje", () => {
  /** Publica por REST (sin `draft`) como la Titular, con el hook de las reglas quitado. */
  async function publicarSinElHook(titular: UsuarioDeTest, sitio: Pick<Sitio, "id">, datos: Record<string, unknown>) {
    return sinElHook(reglasDeCadaGuardado, () => pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: datos }));
  }

  it("el hook de las reglas y el de los archivos están en beforeChange de sitios", () => {
    const hooks = payload.collections["sitios"].config.hooks.beforeChange;

    expect(hooks).toContain(reglasDeCadaGuardado);
    expect(hooks).toContain(archivosDeLaClientaDelSitio);
  });

  it("Payload rechaza un ícono fuera de la lista", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones[1] = { ...secciones[1], icono: "no-existe" };

    const respuesta = await publicarSinElHook(titular, sitio, { secciones });

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toEqual([{ path: "secciones.1.icono", message: "La selección en este campo es inválida.", label: expect.any(String) }]);
  });

  it("Payload rechaza un texto más largo que su máximo", async () => {
    const { sitio, titular } = await clienteConSitio();

    const respuesta = await publicarSinElHook(titular, sitio, { nombre: "a".repeat(31) });

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toEqual([
      { path: "nombre", message: "Este valor debe tener una longitud máxima de 30 caracteres.", label: expect.any(String) },
    ]);
  });

  it("Payload rechaza una sección que el molde no tiene (el filterOptions del campo secciones)", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    secciones.push({ blockType: "testimonios", variante: "destacadoYLista", visible: true, titulo: "Opiniones", testimonios: [{ cita: "C", nombre: "N", rol: "R", destacado: false }] });

    const respuesta = await conElTipoFueraDelMolde("testimonios", () => publicarSinElHook(titular, sitio, { secciones }));

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores).toEqual([{ path: "secciones.4.id", message: 'El bloque "testimonios" no está permitido.', label: expect.any(String) }]);
  });

  it("Payload rechaza una foto de otra clienta (el filterOptions del campo de la foto)", async () => {
    const { sitio, titular } = await clienteConSitio();
    const ajena = await subirMedio(await crearClienta(), "Foto ajena");
    const secciones = await seccionesDe(sitio);
    const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
    portada.escenas[0] = { ...portada.escenas[0], imagen: ajena.id };

    const respuesta = await sinElHook(archivosDeLaClientaDelSitio, () =>
      pedir("PATCH", `/api/sitios/${sitio.id}`, { como: titular, json: { secciones } }),
    );

    expect(respuesta.status).toBe(400);
    const errores = await erroresDe(respuesta);
    expect(errores.map((error) => error.path)).toEqual(["secciones.0.escenas.0.imagen"]);
    expect(errores[0]?.message).toContain("selecciones inválidas");
  });

  it("sin el hook de las reglas, un borrador con un texto demasiado largo se guarda: Payload no valida borradores", async () => {
    const { sitio, titular } = await clienteConSitio();

    // Es el control que justifica el hook: la validación de Payload no corre en un borrador, así que solo
    // el hook cubre ese camino (los tests de los borradores de arriba lo muestran del otro lado).
    const respuesta = await sinElHook(reglasDeCadaGuardado, () => guardarBorrador(titular, sitio, { nombre: "a".repeat(31) }));

    expect(respuesta.status).toBe(200);
    expect((await ultimaVersionDe(sitio)).nombre).toBe("a".repeat(31));
  });
});
