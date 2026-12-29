import { describe, expect, it } from "vitest";
import { MOLDES, PLANTILLAS, type ClaveMoldeVigente } from "@axs/cms-client";
import { CLAVES_DE_PASO, PASO_DE_LA_REGLA, pasosDelSitio, type ClaveDePaso, type Paso } from "@/altas/dominio/primerosPasos";
import { REGLAS_DE_PUBLICACION, type Incumplimiento } from "@/secciones/reglas/cadaGuardado";
import type { ContextoDePublicacion } from "@/secciones/reglas/contexto";
import { incumplimientosDePublicacion } from "@/secciones/reglas/publicacion";
import { datosDeLaPlantilla } from "@/secciones/plantilla";
import { rutaDelPaso } from "@/panel/primerosPasos";

/**
 * «Primeros pasos» (diseño del alta con vista previa, sección 11): `pasosDelSitio` agrupa lo que ya calculan las reglas de publicación. Es
 * pura. Lo que se prueba acá es que agrupa sin perder nada (cada incumplimiento cae en un paso y los pasos cuentan lo mismo que cuenta quien
 * publica) y lo que dice cada paso de un sitio recién generado; la pantalla, los permisos y la tarjeta del inicio, en la prueba de integración.
 */

const GENERACION = { nombre: "Ana Benítez", marca: "Ana en Movimiento" };

type Registro = Record<string, unknown>;

interface SitioGenerado {
  datos: Registro;
  contexto: ContextoDePublicacion;
  molde: (typeof MOLDES)[ClaveMoldeVigente];
}

/** Un sitio recién generado con la plantilla de su molde, con el contexto que arma el CMS (los productos de ejemplo son activos y no cuentan). */
async function sitioGenerado(clave: "marcaPersonal" | "perfumes"): Promise<SitioGenerado> {
  const plantilla = PLANTILLAS[clave]!;
  const datos = { molde: clave, nombre: GENERACION.nombre, ...structuredClone(await datosDeLaPlantilla(plantilla, GENERACION)) };
  const productos = plantilla.productosDeEjemplo ?? [];
  const contexto: ContextoDePublicacion = {
    lugares: 8,
    plantilla,
    generacion: GENERACION,
    productosActivos: 0,
    productosDeEjemplo: productos.map(({ nombre }) => nombre),
  };
  return { datos, contexto, molde: MOLDES[clave] };
}

function incumplimientosDe({ datos, contexto, molde }: SitioGenerado): Incumplimiento[] {
  return incumplimientosDePublicacion(datos, molde, contexto);
}

const SIN_LOGO = { cabecera: null, publicadoAlgunaVez: false };

function claves(pasos: readonly Paso[]): ClaveDePaso[] {
  return pasos.map(({ clave }) => clave);
}

function paso(pasos: readonly Paso[], clave: ClaveDePaso): Paso {
  const encontrado = pasos.find((candidato) => candidato.clave === clave);
  if (!encontrado) throw new Error(`No hay un paso «${clave}».`);
  return encontrado;
}

describe("pasosDelSitio", () => {
  it("un sitio recién generado tiene todos los pasos sin hacer salvo el logo opcional", async () => {
    const sitio = await sitioGenerado("marcaPersonal");
    const pasos = pasosDelSitio(incumplimientosDe(sitio), SIN_LOGO, sitio.molde);

    // Lo que pide contenido y publicar están sin hacer; el logo es opcional y no frena nada; lo de las secciones ya está bien: la plantilla entra en sus lugares.
    for (const clave of ["textos", "ajustes", "fotos", "publicar"] as const) expect(paso(pasos, clave)).toMatchObject({ hecho: false });
    expect(paso(pasos, "logo")).toMatchObject({ hecho: false, opcional: true });
    expect(paso(pasos, "secciones")).toMatchObject({ hecho: true, pendientes: 0, primero: null });
    expect(pasos.filter(({ opcional }) => opcional).map(({ clave }) => clave)).toEqual(["logo"]);
  });

  it("los pasos van en el orden de la tabla del diseño, y cada uno dice a qué parte del editor lleva", async () => {
    const sitio = await sitioGenerado("perfumes");
    const pasos = pasosDelSitio(incumplimientosDe(sitio), SIN_LOGO, sitio.molde);

    expect(claves(pasos)).toEqual(["textos", "ajustes", "fotos", "productos", "secciones", "logo", "publicar"]);
    expect(Object.fromEntries(pasos.map(({ clave, parte }) => [clave, parte]))).toEqual({
      textos: "secciones",
      ajustes: expect.stringMatching(/^(contacto|buscadores)$/),
      fotos: "secciones",
      productos: null,
      secciones: "secciones",
      logo: "contacto",
      publicar: null,
    });
  });

  it("cada paso cuenta lo que le falta y dice la primera de esas cosas", async () => {
    const sitio = await sitioGenerado("marcaPersonal");
    const incumplimientos = incumplimientosDe(sitio);
    const pasos = pasosDelSitio(incumplimientos, SIN_LOGO, sitio.molde);

    const deTextos = incumplimientos.filter(({ regla, ruta }) => regla === "textoDeEjemplo" && ruta.startsWith("secciones."));
    expect(paso(pasos, "textos").pendientes).toBe(deTextos.length);
    expect(paso(pasos, "textos").primero).toBe(deTextos[0]!.mensaje);
    const deAjustes = incumplimientos.filter(({ regla, ruta }) => regla === "textoDeEjemplo" && !ruta.startsWith("secciones."));
    expect(paso(pasos, "ajustes").pendientes).toBe(deAjustes.length);
    expect(paso(pasos, "ajustes").primero).toBe(deAjustes[0]!.mensaje);
    expect(paso(pasos, "fotos").pendientes).toBe(incumplimientos.filter(({ regla }) => regla === "fotoFaltante").length);
  });

  it("cambiar un texto baja el contador", async () => {
    const sitio = await sitioGenerado("marcaPersonal");
    const antes = paso(pasosDelSitio(incumplimientosDe(sitio), SIN_LOGO, sitio.molde), "textos");
    const secciones = sitio.datos["secciones"] as Registro[];
    const testimonios = secciones.find((seccion) => seccion["blockType"] === "testimonios")!["testimonios"] as Registro[];
    testimonios[0]!["cita"] = "Grabó la inauguración del local y esa semana vinieron 230 personas.";

    const despues = paso(pasosDelSitio(incumplimientosDe(sitio), SIN_LOGO, sitio.molde), "textos");

    expect(despues.pendientes).toBe(antes.pendientes - 1);
    expect(despues.hecho).toBe(false);
  });

  it("cambiar todos los textos de ejemplo de las secciones deja el paso hecho", async () => {
    const sitio = await sitioGenerado("marcaPersonal");
    const incumplimientos = incumplimientosDe(sitio).filter(({ regla, ruta }) => !(regla === "textoDeEjemplo" && ruta.startsWith("secciones.")));

    const pasos = pasosDelSitio(incumplimientos, SIN_LOGO, sitio.molde);

    expect(paso(pasos, "textos")).toMatchObject({ hecho: true, pendientes: 0, primero: null });
  });

  it("perfumes suma el paso de productos y marca personal no", async () => {
    const perfumes = await sitioGenerado("perfumes");
    const marcaPersonal = await sitioGenerado("marcaPersonal");

    const deLosPerfumes = pasosDelSitio(incumplimientosDe(perfumes), SIN_LOGO, perfumes.molde);
    const deMarcaPersonal = pasosDelSitio(incumplimientosDe(marcaPersonal), SIN_LOGO, marcaPersonal.molde);

    expect(claves(deLosPerfumes)).toContain("productos");
    expect(claves(deMarcaPersonal)).not.toContain("productos");
    // Lo del catálogo y los productos de ejemplo cuenta en su paso, no en el de los textos.
    expect(paso(deLosPerfumes, "productos")).toMatchObject({ hecho: false });
    expect(paso(deLosPerfumes, "productos").pendientes).toBe(
      incumplimientosDe(perfumes).filter(({ regla }) => ["catalogo", "productoDeEjemplo", "textoDeEjemploDeUnProducto"].includes(regla)).length,
    );
  });

  it("con productos propios, el paso de los productos queda hecho", async () => {
    const sitio = await sitioGenerado("perfumes");
    const propios: ContextoDePublicacion = { ...sitio.contexto, productosActivos: 4, productosDeEjemplo: [] };

    const pasos = pasosDelSitio(incumplimientosDe({ ...sitio, contexto: propios }), SIN_LOGO, sitio.molde);

    expect(paso(pasos, "productos")).toMatchObject({ hecho: true, pendientes: 0 });
  });

  it("el logo cargado deja el paso hecho, y un molde que no ofrece logo no lo tiene", async () => {
    const sitio = await sitioGenerado("marcaPersonal");

    const conLogo = pasosDelSitio([], { cabecera: { logo: 12 }, publicadoAlgunaVez: false }, sitio.molde);
    expect(paso(conLogo, "logo")).toMatchObject({ hecho: true, pendientes: 0, opcional: true });
    expect(paso(pasosDelSitio([], { cabecera: { logo: null }, publicadoAlgunaVez: false }, sitio.molde), "logo")).toMatchObject({ hecho: false });
    expect(claves(pasosDelSitio([], SIN_LOGO, MOLDES.sabrina))).not.toContain("logo");
  });

  it("publicar está hecho cuando el sitio se publicó alguna vez", async () => {
    const sitio = await sitioGenerado("marcaPersonal");

    const pasos = pasosDelSitio([], { cabecera: null, publicadoAlgunaVez: true }, sitio.molde);

    expect(paso(pasos, "publicar")).toMatchObject({ hecho: true, parte: null, opcional: false });
    expect(paso(pasosDelSitio([], SIN_LOGO, sitio.molde), "publicar")).toMatchObject({ hecho: false });
  });

  it("no pierde ninguna cosa: cada incumplimiento cae en un paso y los pasos suman lo que cuenta quien publica", async () => {
    for (const clave of ["marcaPersonal", "perfumes"] as const) {
      const sitio = await sitioGenerado(clave);
      const incumplimientos = incumplimientosDe(sitio);
      const pasos = pasosDelSitio(incumplimientos, SIN_LOGO, sitio.molde);

      const delSitio = pasos.filter(({ clave: delPaso }) => delPaso !== "logo");
      expect(delSitio.reduce((suma, { pendientes }) => suma + pendientes, 0)).toBe(incumplimientos.length);
    }
  });

  it("sin incumplimientos y publicado, todos los pasos de contenido están hechos", async () => {
    const sitio = await sitioGenerado("perfumes");

    const pasos = pasosDelSitio([], { cabecera: { logo: 1 }, publicadoAlgunaVez: true }, sitio.molde);

    expect(pasos.every(({ hecho }) => hecho)).toBe(true);
  });

  it("una regla que ningún paso nombra no se pierde: cae en «publicar»", async () => {
    const sitio = await sitioGenerado("marcaPersonal");

    const pasos = pasosDelSitio([{ ruta: "nombre", mensaje: "Falta el nombre del negocio.", regla: "nombreProvisorio" }], SIN_LOGO, sitio.molde);

    expect(paso(pasos, "publicar")).toMatchObject({ pendientes: 1, primero: "Falta el nombre del negocio." });
  });

  it("toda regla de publicación tiene su paso", () => {
    expect(Object.keys(PASO_DE_LA_REGLA).sort()).toEqual([...REGLAS_DE_PUBLICACION].sort());
    for (const clave of Object.values(PASO_DE_LA_REGLA)) expect(CLAVES_DE_PASO).toContain(clave);
  });

  it("ningún paso oculta una sección: es una lectura, no toca los datos ni ofrece ocultar", async () => {
    const sitio = await sitioGenerado("marcaPersonal");
    const antes = structuredClone(sitio.datos);
    const visibles = (sitio.datos["secciones"] as Registro[]).map((seccion) => seccion["visible"]);
    const incumplimientos = incumplimientosDe(sitio);

    const pasos = pasosDelSitio(incumplimientos, SIN_LOGO, sitio.molde);

    expect(sitio.datos).toEqual(antes);
    expect((sitio.datos["secciones"] as Registro[]).map((seccion) => seccion["visible"])).toEqual(visibles);
    expect(visibles).toContain(true);
    // Una sección con ejemplo se marca para revisar (queda en el paso de los textos): ningún paso lleva una acción de ocultar.
    for (const unPaso of pasos) expect(Object.keys(unPaso).sort()).toEqual(["clave", "hecho", "opcional", "parte", "pendientes", "primero"]);
  });
});

describe("rutaDelPaso", () => {
  const EDITOR = "/admin/collections/sitios/7";
  const PRODUCTOS = "/admin/collections/productos";
  const destinos = { editor: EDITOR, productos: PRODUCTOS };

  const base: Omit<Paso, "clave" | "parte"> = { hecho: false, pendientes: 1, primero: null, opcional: false };

  it("cada paso abre su parte del editor", () => {
    expect(rutaDelPaso({ ...base, clave: "textos", parte: "secciones" }, destinos)).toBe(`${EDITOR}?parte=secciones`);
    expect(rutaDelPaso({ ...base, clave: "ajustes", parte: "buscadores" }, destinos)).toBe(`${EDITOR}?parte=buscadores`);
    expect(rutaDelPaso({ ...base, clave: "fotos", parte: "secciones" }, destinos)).toBe(`${EDITOR}?parte=secciones`);
    expect(rutaDelPaso({ ...base, clave: "logo", parte: "contacto" }, destinos)).toBe(`${EDITOR}?parte=contacto`);
  });

  it("publicar abre el editor, donde está el botón; los productos, la lista de productos", () => {
    expect(rutaDelPaso({ ...base, clave: "publicar", parte: null }, destinos)).toBe(EDITOR);
    expect(rutaDelPaso({ ...base, clave: "productos", parte: null }, destinos)).toBe(PRODUCTOS);
  });

  it("sin la lista de productos (quien mira no la ve), el paso no lleva a ningún lado", () => {
    expect(rutaDelPaso({ ...base, clave: "productos", parte: null }, { editor: EDITOR, productos: null })).toBeNull();
  });
});
