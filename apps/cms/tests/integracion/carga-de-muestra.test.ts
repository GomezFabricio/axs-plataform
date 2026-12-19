import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import { ContenidoDeSitioSchema, PLANTILLA_MARCA_PERSONAL, aplicarPlantilla } from "@axs/cms-client";
import { contenidoDeRocio } from "@axs/cms-client/fixtures";
import type { Clienta, Sitio } from "@/payload-types";
import { LUGARES_INICIALES } from "@/globals/Parametros";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { cargarSitiosDeMuestra } from "@/seed/muestra";
import { obtenerPayloadDeTest, publicadoDe, ultimaVersionDe } from "../soporte/fabricas";
import { pedir } from "../soporte/http";

/**
 * La carga de los sitios de muestra del molde de marca personal (diseño, sección 13): el de Rocío Villalba, publicado, para
 * las capturas de punta a punta y la vidriera, y uno «en blanco», recién nacido de la plantilla, para capturar la vista
 * previa del alta. Corre como el actor de sistema y pasa por las mismas reglas que cualquier guardado. Repetirla vuelve los
 * dos al contenido de referencia sin duplicar nada, como la de Sabrina (`carga-inicial.test.ts`).
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

async function clientaDe(slug: string): Promise<Clienta> {
  const { docs } = await payload.find({ collection: "clientas", where: { slug: { equals: slug } }, limit: 2, depth: 0, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function sitioDe(clienta: Clienta): Promise<Sitio> {
  const { docs } = await payload.find({ collection: "sitios", where: { clienta: { equals: clienta.id } }, limit: 2, depth: 0, draft: true, overrideAccess: true });
  expect(docs).toHaveLength(1);
  return docs[0]!;
}

async function contar(): Promise<Record<"clientas" | "medios" | "sitios", number>> {
  const cuantos = async (collection: "clientas" | "medios" | "sitios") => (await payload.count({ collection, overrideAccess: true })).totalDocs;
  return { clientas: await cuantos("clientas"), medios: await cuantos("medios"), sitios: await cuantos("sitios") };
}

/** Lo guardado sin lo que Payload regenera en cada guardado (fechas e ids de filas). */
function sinLoRegenerado(valor: unknown): unknown {
  if (Array.isArray(valor)) return valor.map(sinLoRegenerado);
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(Object.entries(valor).filter(([clave]) => !["id", "createdAt", "updatedAt"].includes(clave)).map(([clave, hijo]) => [clave, sinLoRegenerado(hijo)]));
}

const VISIBLES_DE_ROCIO = contenidoDeRocio.secciones.length;

describe("la carga de los sitios de muestra", () => {
  it("la carga inicial deja publicado el sitio de muestra", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("rocio-villalba");
    const sitio = await sitioDe(clienta);
    const publicado = await publicadoDe(sitio);
    expect(publicado).not.toBeNull();
    expect(publicado!.molde).toBe("marcaPersonal");
    expect(publicado!.nombre).toBe(contenidoDeRocio.ajustes.nombre);
    expect((publicado!.secciones ?? []).map((seccion) => [seccion.blockType, seccion.visible])).toEqual(
      contenidoDeRocio.secciones.map((seccion) => [seccion.tipo, true]),
    );

    // Lo que sirve el endpoint público: el contrato entero, con cada foto subida a los archivos del cliente.
    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    expect(contenido.ajustes.molde).toBe("marcaPersonal");
    expect(contenido.secciones.map((seccion) => seccion.tipo)).toEqual(contenidoDeRocio.secciones.map((seccion) => seccion.tipo));
    const sobreMi = contenido.secciones.find((seccion) => seccion.tipo === "sobreMi");
    expect(sobreMi && "imagen" in sobreMi ? sobreMi.imagen?.url : null).toMatch(/foto-1/);
    const medios = await payload.find({ collection: "medios", where: { clienta: { equals: clienta.id } }, depth: 0, overrideAccess: true });
    expect(medios.totalDocs).toBeGreaterThan(0);
  });

  it("el sitio de muestra se publica con portada y galería", async () => {
    await cargarSitiosDeMuestra(payload);

    const respuesta = await pedir("GET", "/api/sitios/rocio-villalba/contenido");
    expect(respuesta.status).toBe(200);
    const contenido = ContenidoDeSitioSchema.parse(await respuesta.json());
    // La portada abre la página (es obligatoria y va primera en el molde) y la galería se ve, con cada foto subida.
    expect(contenido.secciones[0]?.tipo).toBe("portada");
    const portada = contenido.secciones[0]!;
    expect(portada.tipo === "portada" ? portada.imagen?.url : null).toMatch(/foto-2/);
    const galeria = contenido.secciones.find((seccion) => seccion.tipo === "galeria");
    expect(galeria).toBeDefined();
    const fotos = galeria?.tipo === "galeria" ? galeria.fotos : [];
    expect(fotos.length).toBeGreaterThanOrEqual(3);
    for (const foto of fotos) expect(foto.imagen?.url).toMatch(/\/foto-\d/);
  });

  it("el cliente de muestra tiene los lugares que su sitio muestra", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("rocio-villalba");
    expect(clienta.nombre).toBe(contenidoDeRocio.ajustes.nombre);
    expect(clienta.lugaresAdicionales).toBe(Math.max(0, VISIBLES_DE_ROCIO - LUGARES_INICIALES.marcaPersonal));
  });

  it("deja en borrador el sitio en blanco", async () => {
    await cargarSitiosDeMuestra(payload);

    const clienta = await clientaDe("muestra-en-blanco");
    expect(clienta.nombre).toBe("Lucía Benítez");
    const sitio = await sitioDe(clienta);
    expect(await publicadoDe(sitio)).toBeNull();
    const borrador = await ultimaVersionDe(sitio);
    expect(borrador._status).toBe("draft");
    expect(borrador.molde).toBe("marcaPersonal");
    expect(borrador.generacion).toEqual({ nombre: "Lucía Benítez", marca: "Lucía Benítez" });
    // Nació de la plantilla: sus secciones, en su orden, y sus textos de ejemplo con el nombre puesto.
    const ejemplo = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, { nombre: "Lucía Benítez", marca: "Lucía Benítez" });
    expect((borrador.secciones ?? []).map((seccion) => seccion.blockType)).toEqual(ejemplo.secciones.map((seccion) => seccion.tipo));
    expect(borrador.seo?.titulo).toBe(ejemplo.ajustes.seo.titulo);
  });

  it("repetirla no duplica nada y vuelve los dos sitios al contenido de referencia", async () => {
    await cargarSitiosDeMuestra(payload);
    const antes = await contar();
    const rocio = await sitioDe(await clientaDe("rocio-villalba"));
    const enBlanco = await sitioDe(await clientaDe("muestra-en-blanco"));
    const rocioAntes = sinLoRegenerado(await publicadoDe(rocio));
    const enBlancoAntes = sinLoRegenerado(await ultimaVersionDe(enBlanco));

    // Alguien los tocó en el panel.
    const opciones = { depth: 0, overrideAccess: true, user: ACTOR_DE_SISTEMA } as const;
    await payload.update({ collection: "sitios", id: rocio.id, data: { nombre: "Editado en el panel" }, ...opciones });
    await payload.update({ collection: "sitios", id: enBlanco.id, draft: true, data: { nombre: "Borrador del panel" }, ...opciones });

    await cargarSitiosDeMuestra(payload);

    expect(await contar()).toEqual(antes);
    expect(sinLoRegenerado(await publicadoDe(rocio))).toEqual(rocioAntes);
    expect(sinLoRegenerado(await ultimaVersionDe(enBlanco))).toEqual(enBlancoAntes);
    expect(await publicadoDe(enBlanco)).toBeNull();
  });

  it("la barrera del texto de ejemplo también mira el sitio de muestra", async () => {
    // El sitio de muestra se carga con secciones, así que no nace de la plantilla: sin `generacion` la regla no tendría con
    // qué comparar (revisión de la tarea 6, M4). La carga le pone su nombre y su marca, y un texto de la plantilla no pasa.
    await cargarSitiosDeMuestra(payload);
    const sitio = await sitioDe(await clientaDe("rocio-villalba"));
    const generacion = { nombre: contenidoDeRocio.ajustes.nombre, marca: contenidoDeRocio.ajustes.pie.nombre };
    expect(sitio.generacion).toEqual(generacion);

    const ejemplo = aplicarPlantilla(PLANTILLA_MARCA_PERSONAL, generacion);
    const rechazo = await payload
      .update({
        collection: "sitios",
        id: sitio.id,
        data: { seo: { ...sitio.seo, titulo: ejemplo.ajustes.seo.titulo }, _status: "published" },
        depth: 0,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      })
      .then(
        () => null,
        (error: unknown) => error as { data?: { errors?: Array<{ message: string; path: string }> } },
      );
    expect(rechazo?.data?.errors).toEqual([{ message: "«Buscadores» todavía tiene el texto de ejemplo en «Título».", path: "seo.titulo" }]);
  });
});
