import { describe, expect, it } from "vitest";
import type { Clienta, Sitio } from "@/payload-types";
import { clienteConSitio, esperarRechazo, guardarBorrador, publicar, seccionesDe, type Seccion } from "../soporte/guardadoDeSitios";
import { crearClienta, crearDuena, crearSitio, subirMedio, subirVideo, type UsuarioDeTest } from "../soporte/fabricas";
import { FAQ, PROPOSITO, aMedida, cierre, contenidoMinimoDeAxs, legales, lujo, panel, planes, portada, rubros } from "../soporte/seccionesDeAxs";

/**
 * Las reglas del sitio de Axs por la API (sección 13 del diseño del sitio de Axs): lo que rechaza cada guardado, también el de un
 * borrador, y lo que impide publicar. Las funciones puras están en `unitarios/secciones/reglas-de-axs`. Cada test crea su cliente y su
 * sitio del molde `axs`, así los que editan no tocan los de otro.
 */

async function sitioDeAxs(): Promise<{ clienta: Clienta; sitio: Sitio; titular: UsuarioDeTest; foto: number }> {
  const clienta = await crearClienta();
  const datos = await contenidoMinimoDeAxs(clienta);
  const foto = (await subirMedio(clienta, "Otra foto de muestra")).id;
  return { clienta, sitio: await crearSitio(clienta, { datos }), titular: await crearDuena(clienta), foto };
}

function lugarDe(secciones: Seccion[], tipo: string): number {
  const lugar = secciones.findIndex((seccion) => seccion["blockType"] === tipo);
  if (lugar < 0) throw new Error(`El sitio no tiene la sección ${tipo}`);
  return lugar;
}

function lista(seccion: Seccion, campo: string): Seccion[] {
  return seccion[campo] as Seccion[];
}

describe("lo que rechaza cada guardado, también un borrador", () => {
  it("una marca de otro campo se rechaza con su mensaje y el sitio queda como estaba", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const lugar = lugarDe(secciones, "axsRubros");
    lista(secciones[lugar]!, "rubros")[0]!["textoDeLugares"] = "Hasta {monto} secciones a la vez.";

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: `secciones.${lugar}.rubros.0.textoDeLugares`, message: "La marca {monto} no existe en este texto. Se puede usar {lugares}." },
    ]);
  });

  it("una marca inventada se rechaza también al publicar, y la de su campo se guarda", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const lugar = lugarDe(secciones, "axsPlanes");
    const textos = secciones[lugar]!["textos"] as Seccion;
    textos["conPagoInicial"] = "Pago inicial de {importe}, en hasta {cuotas} cuotas.";

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: `secciones.${lugar}.textos.conPagoInicial`, message: "La marca {importe} no existe en este texto. Se puede usar {monto} y {cuotas}." },
    ]);

    textos["conPagoInicial"] = "Pago inicial de {monto}, en hasta {cuotas} cuotas.";
    const respuesta = await publicar(titular, sitio, { secciones });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("un rubro, un plan y un documento repetidos se rechazan", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const losRubros = lista(secciones[lugarDe(secciones, "axsRubros")]!, "rubros");
    losRubros[1]!["rubro"] = "marcaPersonal";
    losRubros[1]!["muestras"] = structuredClone(losRubros[0]!["muestras"]);
    lista(secciones[lugarDe(secciones, "axsPlanes")]!, "planes")[1]!["plan"] = "generico";
    lista(secciones[lugarDe(secciones, "axsLegales")]!, "documentos")[1]!["documento"] = "privacidad";

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      { path: `secciones.${lugarDe(secciones, "axsRubros")}.rubros.1.rubro`, message: "Ese rubro ya está en la lista." },
      { path: `secciones.${lugarDe(secciones, "axsPlanes")}.planes.1.plan`, message: "Cada plan va una sola vez." },
      { path: `secciones.${lugarDe(secciones, "axsLegales")}.documentos.1.documento`, message: "Ese documento ya está en la lista." },
    ]);
  });

  it("la paleta de otro rubro en las muestras se rechaza en un borrador, como al publicar (D79)", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const lugar = lugarDe(secciones, "axsRubros");
    lista(lista(secciones[lugar]!, "rubros")[0]!, "muestras")[0]!["paleta"] = "azahar";

    await esperarRechazo(sitio, () => guardarBorrador(titular, sitio, { secciones }), [
      {
        path: `secciones.${lugar}.rubros.0.muestras`,
        message: "La paleta «Azahar» no es de este rubro. Las de este rubro son Lapacho, Bañado, Laguna y Noche.",
      },
    ]);
  });

  it("un sitio de otro molde con una llave en un texto se guarda y se publica igual", async () => {
    const { sitio, titular } = await clienteConSitio();

    const respuesta = await publicar(titular, sitio, { pie: { nombre: "Sitio", descripcion: "Cuesta {monto} por {cuotas}.", enlaces: [], nota: "Hecho con cariño." } });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});

describe("lo que impide publicar", () => {
  it("un ejemplo inventado sin aclaración no se publica; uno real sin aclaración, sí", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const secciones = [...(await seccionesDe(sitio)), aMedida(foto)];
    const lugar = lugarDe(secciones, "axsAMedida");
    const ejemplo = lista(secciones[lugar]!, "ejemplos")[0]!;
    ejemplo["aclaracion"] = "";

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: `secciones.${lugar}.ejemplos.0.aclaracion`, message: "Un ejemplo inventado necesita su aclaración." },
    ]);

    ejemplo["inventado"] = false;
    const respuesta = await publicar(titular, sitio, { secciones });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("el lujo visible sin «A medida» no se publica: ninguna página pública lo dibujaría; con «A medida» visible, sí (D122)", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const sinAMedida = [...(await seccionesDe(sitio)), lujo(foto, video)];

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones: sinAMedida }), [
      { path: `secciones.${lugarDe(sinAMedida, "axsLujo")}`, message: "El lujo se muestra en la página del a medida: mostrá también «A medida» u ocultá el lujo." },
    ]);

    const conAMedida = [...(await seccionesDe(sitio)), aMedida(foto), lujo(foto, video)];
    const respuesta = await publicar(titular, sitio, { secciones: conAMedida });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("el lujo con el enlace a la demo de la plantilla (decants.example) no se publica; con la dirección real, sí (D122)", async () => {
    const { clienta, sitio, titular, foto } = await sitioDeAxs();
    const video = (await subirVideo(clienta)).id;
    const secciones = [...(await seccionesDe(sitio)), aMedida(foto), lujo(foto, video, { enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://decants.example" } })];
    const lugar = lugarDe(secciones, "axsLujo");

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      { path: `secciones.${lugar}.enlaceALaDemo.url`, message: "El enlace a la demo todavía es el de ejemplo (decants.example): poné la dirección real de la sección o ocultá el lujo." },
    ]);

    secciones[lugar]!["enlaceALaDemo"] = { texto: "Ver la sección en Decants", url: "https://decants.com.ar/giros" };
    const respuesta = await publicar(titular, sitio, { secciones });
    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });

  it("una portada sin su foto no se publica, con el mensaje de siempre", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const lugar = lugarDe(secciones, "axsPortada");
    // Quitar una foto es mandar `null`: omitir el campo conserva el valor guardado de la fila.
    secciones[lugar]!["imagen"] = null;

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [{ path: `secciones.${lugar}.imagen`, message: "Falta la foto en «Portada»." }]);
  });

  it("un sitio de Axs con un solo plan no se publica: faltan planes", async () => {
    const { sitio, titular } = await sitioDeAxs();
    const secciones = await seccionesDe(sitio);
    const lugar = lugarDe(secciones, "axsPlanes");
    lista(secciones[lugar]!, "planes").splice(1, 1);

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [{ path: `secciones.${lugar}.planes`, message: "Faltan planes: tienen que estar el genérico y el a medida." }]);
  });

  it("«Rubros», «El panel» y «A medida» con otra sección entre cada una no se publican: las del inicio son tres «imagen y texto» seguidas", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const secciones = [portada(foto), rubros(foto), FAQ, panel(foto), aMedida(foto), planes(), cierre(), legales()];

    await esperarRechazo(sitio, () => publicar(titular, sitio, { secciones }), [
      {
        path: `secciones.${lugarDe(secciones, "axsAMedida")}`,
        message: "En el inicio no pueden ir más de dos secciones seguidas con el mismo diseño: «Rubros», «El panel» y «A medida».",
      },
    ]);
  });

  it("con el propósito entre «El panel» y «A medida», se publica", async () => {
    const { sitio, titular, foto } = await sitioDeAxs();
    const secciones = [portada(foto), rubros(foto), FAQ, panel(foto), PROPOSITO, aMedida(foto), planes(), cierre(), legales()];

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status, await respuesta.clone().text()).toBe(200);
  });
});
