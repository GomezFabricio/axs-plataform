import { ValidationError } from "payload";
import type { Payload } from "payload";
import { beforeAll, describe, expect, it } from "vitest";
import type { Clienta } from "@/payload-types";
import { ACTOR_DE_SISTEMA } from "@/permisos/actorDeSistema";
import { anotarEfecto, exigirPermisoDePublicar, rechazarDespublicarSinPedirlo } from "@/secciones/publicacion";
import { reglasDeCadaGuardado, reglasDePublicacion } from "@/secciones/reglas/hooks";
import { contenidoMinimoDeSitio, crearClienta, obtenerPayloadDeTest, publicadoDe, subirMedio, ultimaVersionDe } from "../soporte/fabricas";
import {
  clienteConSitio,
  erroresDe,
  esperarRechazo,
  estadoDe,
  guardarBorrador,
  publicar,
  seccionesDe,
  type ErrorDeCampo,
  type Seccion,
} from "../soporte/guardadoDeSitios";
import { sinElHook } from "../soporte/sinElHook";

/**
 * Las reglas de publicación (2 a 6 y 10, las obligatorias y el mínimo y las acciones hacia una sección) valen
 * solo cuando el sitio queda publicado: un borrador que las incumple se guarda y publicarlo se rechaza, con la
 * ruta y el mensaje de la tabla del plan. Cada rechazo comprueba que lo guardado no cambió. Las secciones del sitio de prueba son, en orden: la portada (0), el propósito (1), las
 * marcas (2) y las preguntas (3).
 *
 * La regla 5 (no más de dos seguidas con el mismo diseño) no se prueba por acá: hoy ningún molde tiene tres
 * tipos de la misma familia y un tipo de molde de prueba no cabe en el `select` de `molde`. Alcanza con la
 * prueba unitaria (`reglasDePublicacion.test.ts`), que arma el molde con `armarMolde`.
 */

let payload: Payload;

beforeAll(async () => {
  payload = await obtenerPayloadDeTest();
});

/** Una copia sin los `id` de las filas: Payload los genera, y repetirlos chocaría con la clave de la tabla. */
function sinIds<T>(valor: T): T {
  if (Array.isArray(valor)) return valor.map(sinIds) as T;
  if (typeof valor !== "object" || valor === null) return valor;
  return Object.fromEntries(
    Object.entries(valor).filter(([nombre]) => nombre !== "id").map(([nombre, hijo]) => [nombre, sinIds(hijo)]),
  ) as T;
}

function opiniones(destacados: boolean[]): Seccion {
  return {
    blockType: "testimonios",
    variante: "destacadoYLista",
    visible: true,
    titulo: "Opiniones",
    testimonios: destacados.map((destacado, indice) => ({ cita: `Cita ${indice}`, nombre: `Nombre ${indice}`, rol: "Clienta", destacado })),
  };
}

function pilares(lugares: string[], visible = true): Seccion {
  return {
    blockType: "sabrinaPilares",
    variante: "mosaico",
    visible,
    titulo: "Lo que hago",
    copete: "Tres cosas",
    pilares: lugares.map((lugar, indice) => ({ icono: "heart", titulo: `Pilar ${indice}`, descripcion: "Una descripción", lugar })),
  };
}

async function pack(clienta: Clienta, boton: unknown): Promise<Seccion> {
  const foto = await subirMedio(clienta, "Foto del pack");
  return {
    blockType: "sabrinaPack",
    variante: "destacado",
    visible: true,
    etiqueta: "Pack",
    titulo: "Pack de inicio",
    descripcion: "Lo que incluye.",
    incluye: [{ texto: "Una sesión" }],
    cita: "Lo mejor que hice",
    imagen: foto.id,
    // Sin la clave: Payload responde 500 a un grupo mandado como `null`.
    ...(boton === undefined ? {} : { boton }),
  };
}

/** Cambia la acción del botón secundario de la portada. */
function conBotonSecundarioHacia(secciones: Seccion[], destino: string): Seccion[] {
  const portada = secciones[0] as { botonSecundario: Record<string, unknown> };
  return [{ ...portada, botonSecundario: { ...portada.botonSecundario, accion: { tipo: "seccion", destino } } }, ...secciones.slice(1)];
}

interface Caso {
  nombre: string;
  /** Lo que se guarda (el sitio de prueba más el cambio que incumple). */
  cambios: (clienta: Clienta, secciones: Seccion[]) => Promise<Record<string, unknown>> | Record<string, unknown>;
  esperados: ErrorDeCampo[];
}

const MINIMO = { path: "secciones", message: "El sitio tiene que mostrar al menos 4 secciones." };
const PORTADA_FIJA = { path: "secciones", message: "«Portada» no se puede quitar ni ocultar." };

const CASOS: Caso[] = [
  {
    nombre: "regla 2: una sección repetida",
    cambios: (_c, s) => ({ secciones: [...s, sinIds(s[3])] }),
    esperados: [{ path: "secciones.4", message: "«Preguntas frecuentes» ya está en el sitio: cada sección va una sola vez." }],
  },
  {
    nombre: "regla 3: la portada oculta",
    cambios: (_c, s) => ({ secciones: [{ ...s[0], visible: false }, ...s.slice(1)] }),
    esperados: [PORTADA_FIJA, MINIMO],
  },
  {
    nombre: "regla 3: la portada quitada",
    cambios: (_c, s) => ({ secciones: s.slice(1) }),
    esperados: [PORTADA_FIJA, MINIMO],
  },
  {
    nombre: "regla 3: menos secciones visibles que el mínimo del molde",
    cambios: (_c, s) => ({ secciones: [s[0], s[1], { ...s[2], visible: false }, s[3]] }),
    esperados: [MINIMO],
  },
  {
    nombre: "regla 4: la portada fuera de su lugar",
    cambios: (_c, s) => ({ secciones: [s[1], s[2], s[0], s[3]] }),
    esperados: [{ path: "secciones.2", message: "«Portada» tiene que ir al principio." }],
  },
  {
    nombre: "regla 6: dos testimonios destacados",
    cambios: (_c, s) => ({ secciones: [...s, opiniones([true, true])] }),
    esperados: [{ path: "secciones.4.testimonios", message: "Solo un testimonio puede ir destacado." }],
  },
  {
    nombre: "regla 6: dos pilares en el lugar grande",
    cambios: (_c, s) => ({ secciones: [...s, pilares(["grande", "grande", "compacto"])] }),
    esperados: [{ path: "secciones.4.pilares", message: "Solo un pilar puede ocupar el lugar grande." }],
  },
  {
    nombre: "regla 6: dos pilares en la banda",
    cambios: (_c, s) => ({ secciones: [...s, pilares(["banda", "banda", "compacto"])] }),
    esperados: [{ path: "secciones.4.pilares", message: "Solo un pilar puede ocupar la banda." }],
  },
  {
    nombre: "regla 10: una lista sin elementos",
    cambios: (_c, s) => ({ secciones: [...s, opiniones([])] }),
    esperados: [{ path: "secciones.4.testimonios", message: "Esta lista necesita al menos un elemento." }],
  },
  {
    nombre: "acción: un botón que lleva a una sección quitada",
    cambios: (_c, s) => ({ secciones: conBotonSecundarioHacia(s, "sabrinaPilares") }),
    esperados: [{ path: "secciones.0.botonSecundario.accion", message: "El botón lleva a «Lo que hago», que no está visible en el sitio." }],
  },
  {
    nombre: "acción: un botón que lleva a una sección oculta",
    cambios: (_c, s) => ({ secciones: [...conBotonSecundarioHacia(s, "sabrinaPilares"), pilares(["grande", "compacto"], false)] }),
    esperados: [{ path: "secciones.0.botonSecundario.accion", message: "El botón lleva a «Lo que hago», que no está visible en el sitio." }],
  },
  {
    nombre: "acción: la de la bandera, que no es una sección",
    cambios: (_c, s) => ({
      secciones: [...s.slice(0, 2), { ...s[2], visible: false }, ...s.slice(3), opiniones([false])],
      bandera: { texto: "Última semana", accion: { tipo: "seccion", destino: "marcas" } },
    }),
    esperados: [{ path: "bandera.accion", message: "El botón lleva a «Marcas», que no está visible en el sitio." }],
  },
];

describe.each(CASOS)("$nombre", ({ cambios, esperados }) => {
  it("un borrador que la incumple se guarda", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const datos = await cambios(clienta, await seccionesDe(sitio));
    const publicadoAntes = JSON.stringify(await publicadoDe(sitio));

    const respuesta = await guardarBorrador(titular, sitio, datos);

    expect(respuesta.status).toBe(200);
    expect(JSON.stringify((await ultimaVersionDe(sitio)).secciones)).not.toEqual(JSON.stringify((await publicadoDe(sitio))?.secciones));
    expect(JSON.stringify(await publicadoDe(sitio))).toEqual(publicadoAntes);
  });

  it("publicarlo se rechaza, con la ruta y el mensaje, y lo publicado no cambia", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const datos = await cambios(clienta, await seccionesDe(sitio));

    await esperarRechazo(sitio, () => publicar(titular, sitio, datos), esperados);
  });
});

describe("las reglas de publicación no frenan lo que está bien", () => {
  it("un sitio que cumple todo se publica", async () => {
    const { sitio, titular } = await clienteConSitio();

    const respuesta = await publicar(titular, sitio, { nombre: "Nombre nuevo" });

    expect(respuesta.status).toBe(200);
    expect((await publicadoDe(sitio))?.nombre).toBe("Nombre nuevo");
  });

  it("un botón que lleva a una sección visible se publica, con la sección en cualquier lugar de la lista", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = [...conBotonSecundarioHacia(await seccionesDe(sitio), "sabrinaPilares"), pilares(["grande", "banda", "compacto"])];

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(200);
    expect((await publicadoDe(sitio))?.secciones).toHaveLength(5);
  });

  it("una sección oculta con la lista vacía y dos destacados no impide publicar: lo oculto no se publica", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = [...(await seccionesDe(sitio)), { ...opiniones([]), visible: false }, { ...pilares(["grande", "grande"]), visible: false }];

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(200);
  });

  it("un pack con botón se publica (DP7 se quitó en la tarea 18), y lo publicado guarda el botón", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const boton = { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: "Hola, quiero el pack" } };
    const secciones = [...(await seccionesDe(sitio)), await pack(clienta, boton)];

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(200);
    const publicado = (await publicadoDe(sitio))?.secciones?.find((seccion) => seccion.blockType === "sabrinaPack");
    expect(publicado).toMatchObject({ boton: { texto: "Quiero el pack", accion: { tipo: "whatsapp", mensaje: "Hola, quiero el pack" } } });
  });

  it("un pack sin botón se publica", async () => {
    const { clienta, sitio, titular } = await clienteConSitio();
    const secciones = [...(await seccionesDe(sitio)), await pack(clienta, undefined)];

    const respuesta = await publicar(titular, sitio, { secciones });

    expect(respuesta.status).toBe(200);
  });
});

describe("publicar exige los obligatorios", () => {
  it("un borrador con la portada sin título se guarda, y publicarlo da el error de Payload", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    const portada = secciones[0] as { escenas: Array<Record<string, unknown>> };
    portada.escenas[0] = { ...portada.escenas[0], titulo: "" };

    const borrador = await guardarBorrador(titular, sitio, { secciones });
    const antes = await estadoDe(sitio);
    const respuesta = await publicar(titular, sitio, { secciones });

    expect(borrador.status).toBe(200);
    expect(respuesta.status).toBe(400);
    expect(await erroresDe(respuesta)).toEqual([
      { path: "secciones.0.escenas.0.titulo", message: "Este campo es obligatorio.", label: expect.any(String) },
    ]);
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  describe("sin molde", () => {
    /** Un alta de Axs publicada que se olvidó del molde, sin secciones, como el sistema. */
    async function altaSinMolde() {
      const clienta = await crearClienta();
      const { molde: _molde, ...datos } = await contenidoMinimoDeSitio(clienta);
      return payload.create({
        collection: "sitios",
        data: { ...datos, secciones: [], _status: "published" } as never,
        overrideAccess: true,
        user: ACTOR_DE_SISTEMA,
      });
    }

    async function rutasDelRechazo(intento: Promise<unknown>): Promise<string[]> {
      const error = await intento.then(
        () => undefined,
        (causa: unknown) => causa,
      );
      expect(error).toBeInstanceOf(ValidationError);
      return ((error as ValidationError).data as { errors: ErrorDeCampo[] }).errors.map((fallo) => fallo.path);
    }

    it("se rechaza: sin molde ninguna paleta ni estilo vale (regla 1 de cada guardado)", async () => {
      expect(await rutasDelRechazo(altaSinMolde())).toEqual(["paleta", "estiloDeAnimacion"]);
    });

    it("y, sin esa regla, lo rechaza Payload: el molde es obligatorio", async () => {
      const rutas = await rutasDelRechazo(sinElHook(reglasDeCadaGuardado, altaSinMolde));

      expect(rutas).toEqual(["molde"]);
    });

    it("el hook de publicación no tiene con qué comparar y deja la decisión a esas dos barreras", async () => {
      const req = { context: {} } as never;
      const datos = { secciones: [{ blockType: "faq", visible: false }] };

      const resultado = await reglasDePublicacion({ data: datos, operation: "update", originalDoc: {}, req, collection: {} as never, context: {} });

      expect(resultado).toBe(datos);
    });
  });
});

describe("las reglas de publicación valen para todos", () => {
  /** El `ValidationError` que lanza la operación, con el `path` y el mensaje de cada campo inválido. */
  async function erroresDelRechazo(intento: Promise<unknown>): Promise<Array<{ path: string; message: string }>> {
    const error = await intento.then(
      () => undefined,
      (causa: unknown) => causa,
    );
    expect(error).toBeInstanceOf(ValidationError);
    return ((error as ValidationError).data as { errors: ErrorDeCampo[] }).errors.map(({ path, message }) => ({ path, message }));
  }

  it("también para el sistema, con overrideAccess: true", async () => {
    const { sitio } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);
    const antes = await estadoDe(sitio);

    const intento = payload.update({
      collection: "sitios",
      id: sitio.id,
      data: { secciones: [{ ...secciones[0], visible: false }, ...secciones.slice(1)], _status: "published" } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect(await erroresDelRechazo(intento)).toContainEqual({ path: "secciones", message: "«Portada» no se puede quitar ni ocultar." });
    expect(await estadoDe(sitio)).toEqual(antes);
  });

  it("y al crear un sitio ya publicado", async () => {
    const nueva = await crearClienta();
    const datos = await contenidoMinimoDeSitio(nueva);
    const secciones = (datos["secciones"] as Seccion[]).slice(1);

    const intento = payload.create({
      collection: "sitios",
      data: { ...datos, secciones, _status: "published" } as never,
      overrideAccess: true,
      user: ACTOR_DE_SISTEMA,
    });

    expect(await erroresDelRechazo(intento)).toContainEqual({ path: "secciones", message: "«Portada» no se puede quitar ni ocultar." });
    const { totalDocs } = await payload.count({ collection: "sitios", where: { clienta: { equals: nueva.id } }, overrideAccess: true });
    expect(totalDocs).toBe(0);
  });
});

describe("los hooks de la colección", () => {
  it("anotarEfecto es el primer beforeOperation, el permiso de publicar el primero de beforeChange y las reglas de publicación van en beforeChange después de las de cada guardado", () => {
    const { beforeOperation, beforeChange } = payload.collections["sitios"].config.hooks;

    expect(beforeOperation?.[0]).toBe(anotarEfecto);
    expect(beforeOperation).not.toContain(exigirPermisoDePublicar);
    expect(beforeChange?.slice(0, 2)).toEqual([exigirPermisoDePublicar, rechazarDespublicarSinPedirlo]);
    expect(beforeChange).toContain(reglasDePublicacion);
    expect(beforeChange?.indexOf(reglasDePublicacion)).toBeGreaterThan(beforeChange?.indexOf(reglasDeCadaGuardado) ?? Infinity);
  });

  it("sin el hook de publicación, publicar una portada oculta pasa: la regla no la hace cumplir otra barrera", async () => {
    const { sitio, titular } = await clienteConSitio();
    const secciones = await seccionesDe(sitio);

    // Es el control de que el hook es la única barrera de estas reglas (Payload no las conoce).
    const respuesta = await sinElHook(reglasDePublicacion, () =>
      publicar(titular, sitio, { secciones: [{ ...secciones[0], visible: false }, ...secciones.slice(1)] }),
    );

    expect(respuesta.status).toBe(200);
  });
});
