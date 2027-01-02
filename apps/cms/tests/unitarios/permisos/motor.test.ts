import { describe, expect, it } from "vitest";
import { armarCatalogo, CATALOGO, type ClavePermiso } from "@/permisos/catalogo";
import {
  completarPermisos,
  cubreClientas,
  cubrePersona,
  esDuenaDeClienta,
  esDuenoDeAxs,
  estaActiva,
  filtroDeClientas,
  permisosEfectivos,
  permisosQueSobran,
  puede,
  puedeAdministrar,
  puedeRepartir,
  reservadosDelPerfil,
  tieneReservados,
} from "@/permisos/motor";
import { PERMISOS_CLIENTAS } from "@/permisos/modulos/clientas";
import { PERMISOS_FOTOS } from "@/permisos/modulos/fotos";
import { PERMISOS_PERFILES } from "@/permisos/modulos/perfiles";
import { PERMISOS_PERSONAS } from "@/permisos/modulos/personas";
import { PERMISOS_REGISTRO } from "@/permisos/modulos/registro";
import { PERMISOS_SITIO } from "@/permisos/modulos/sitio";
import { PERMISOS_VIDEOS } from "@/permisos/modulos/videos";
import { CLAVE_DUENA_CLIENTA, CLAVE_DUENO_AXS, TIPO_DEL_DUENO } from "@/permisos/perfilesDuenos";
import type { Permiso, Persona, PerfilDePersona, TipoDePersona } from "@/permisos/tipos";

/** Un perfil armado en código; `id` null como el de un perfil que no viene de la base. */
function perfil(tipo: TipoDePersona, permisos: readonly string[], clave: string | null = null): PerfilDePersona {
  return { id: null, tipo, clave, permisos };
}

/** Una persona de tipo `clienta` con alcance `asignadas`, salvo que se pida otra cosa. */
function persona(sobre: Partial<Persona> = {}): Persona {
  return { id: 1, tipo: "clienta", alcance: "asignadas", clientas: [1], perfiles: [], ...sobre };
}

function personaDeAxs(sobre: Partial<Persona> = {}): Persona {
  return persona({ tipo: "axs", alcance: "todas", clientas: [], ...sobre });
}

const PERFIL_DUENO_AXS = perfil("axs", [], CLAVE_DUENO_AXS);
const PERFIL_DUENA = perfil("clienta", [], CLAVE_DUENA_CLIENTA);
const PERMISOS_DE_CONTENIDO = [
  "clientas.ver",
  "fotos.borrar",
  "fotos.editar",
  "fotos.subir",
  "fotos.ver",
  "sitio.editar",
  "sitio.ver",
  "videos.borrar",
  "videos.editar",
  "videos.subir",
  "videos.ver",
];

const dueno = () => personaDeAxs({ id: 10, perfiles: [PERFIL_DUENO_AXS] });
const duena = (clientas: readonly number[] = [1]) => persona({ id: 20, clientas, perfiles: [PERFIL_DUENA] });
const conContenido = (clientas: readonly number[] = [1]) =>
  persona({ id: 30, clientas, perfiles: [perfil("clienta", PERMISOS_DE_CONTENIDO)] });

const TODAS_LAS_CLAVES = CATALOGO.claves() as ClavePermiso[];

describe("puede", () => {
  it("sin perfiles no puede nada", () => {
    const sinPerfiles = persona();
    for (const clave of TODAS_LAS_CLAVES) expect(puede(sinPerfiles, clave), clave).toBe(false);
  });

  it("sin persona no puede nada", () => {
    for (const clave of TODAS_LAS_CLAVES) expect(puede(null, clave), clave).toBe(false);
  });

  it("una persona con el perfil pero sin clientas no puede nada", () => {
    const sinClientas = persona({ clientas: [], perfiles: [perfil("clienta", ["fotos.ver"])] });
    expect(permisosEfectivos(sinClientas).has("fotos.ver")).toBe(true);
    expect(puede(sinClientas, "fotos.ver")).toBe(false);
    expect(puede({ ...duena(), clientas: [] }, "fotos.ver")).toBe(false);
  });

  it("una persona con clientas pero sin perfiles no puede nada", () => {
    for (const clave of TODAS_LAS_CLAVES) expect(puede(persona({ clientas: [1, 2], perfiles: [] }), clave), clave).toBe(false);
    for (const clave of TODAS_LAS_CLAVES) expect(puede(personaDeAxs({ perfiles: [] }), clave), clave).toBe(false);
  });

  it("los permisos de varios perfiles se suman", () => {
    const p = persona({ perfiles: [perfil("clienta", ["fotos.ver"]), perfil("clienta", ["videos.ver"])] });
    expect(puede(p, "fotos.ver")).toBe(true);
    expect(puede(p, "videos.ver")).toBe(true);
    expect(puede(p, "sitio.ver")).toBe(false);
  });

  it("subir una foto suma verlas", () => {
    const p = persona({ perfiles: [perfil("clienta", ["fotos.subir"])] });
    expect(puede(p, "fotos.ver")).toBe(true);
    expect(puede(p, "fotos.editar")).toBe(false);
  });

  it("editar el sitio suma ver el sitio, las fotos y los videos", () => {
    const p = persona({ perfiles: [perfil("clienta", ["sitio.editar"])] });
    expect([...permisosEfectivos(p)].sort()).toEqual(["fotos.ver", "sitio.editar", "sitio.ver", "videos.ver"]);
  });

  it("un permiso de plataforma exige alcance todas", () => {
    const perfiles = [perfil("axs", ["clientas.crear"])];
    expect(puede(personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles }), "clientas.crear")).toBe(false);
    expect(puede(personaDeAxs({ alcance: "todas", perfiles }), "clientas.crear")).toBe(true);
  });

  it("un permiso de plataforma de alguien con clientas asignadas no deja nada de plataforma por el cierre", () => {
    const p = personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles: [PERFIL_DUENO_AXS] });
    const efectivos = permisosEfectivos(p);
    expect(efectivos.size).toBe(CATALOGO.delNivel("clienta").length);
    for (const clave of CATALOGO.delNivel("plataforma")) expect(efectivos.has(clave as ClavePermiso), clave).toBe(false);
  });
});

describe("permisosEfectivos", () => {
  it("un perfil de otro tipo que la persona se ignora", () => {
    const p = persona({ perfiles: [perfil("axs", ["fotos.ver"]), perfil("clienta", ["videos.ver"])] });
    expect([...permisosEfectivos(p)]).toEqual(["videos.ver"]);
  });

  it("un perfil de tipo clienta solo aporta permisos de nivel clienta", () => {
    const p = persona({ perfiles: [perfil("clienta", ["clientas.crear", "fotos.ver"])] });
    expect([...permisosEfectivos(p)]).toEqual(["fotos.ver"]);
  });

  it("una clave que el código no tiene se ignora sin fallar", () => {
    const p = persona({ perfiles: [perfil("clienta", ["tienda.vender", "fotos.ver"])] });
    expect([...permisosEfectivos(p)]).toEqual(["fotos.ver"]);
  });

  it("el perfil dueño de Axs tiene todos los permisos del catálogo", () => {
    expect(permisosEfectivos(dueno()).size).toBe(CATALOGO.claves().length);
    for (const clave of TODAS_LAS_CLAVES) expect(puede(dueno(), clave), clave).toBe(true);
  });

  it("el perfil dueña tiene todos los de nivel clienta y ninguno de plataforma", () => {
    const efectivos = permisosEfectivos(duena());
    expect(efectivos.size).toBe(CATALOGO.delNivel("clienta").length);
    for (const clave of CATALOGO.delNivel("clienta")) expect(efectivos.has(clave as ClavePermiso), clave).toBe(true);
    for (const clave of CATALOGO.delNivel("plataforma")) expect(efectivos.has(clave as ClavePermiso), clave).toBe(false);
  });

  it("un permiso nuevo llega solo a los dueños", () => {
    const catalogo = armarCatalogo([
      PERMISOS_CLIENTAS,
      PERMISOS_PERSONAS,
      PERMISOS_PERFILES,
      PERMISOS_FOTOS,
      PERMISOS_VIDEOS,
      PERMISOS_SITIO,
      PERMISOS_REGISTRO,
      [
        {
          clave: "tienda.vender",
          etiqueta: "Vender",
          descripcion: "Cobrar una venta en la tienda.",
          nivel: "clienta",
          requiere: [],
          reservado: false,
        },
      ],
    ]);
    const tienda = "tienda.vender" as ClavePermiso;
    expect(permisosEfectivos(duena(), catalogo).has(tienda)).toBe(true);
    const conLista = persona({ perfiles: [perfil("clienta", ["fotos.ver"])] });
    expect(permisosEfectivos(conLista, catalogo).has(tienda)).toBe(false);
    // Con el catálogo real, que no conoce esa clave, ni la dueña la tiene.
    expect(permisosEfectivos(duena(), CATALOGO).has(tienda)).toBe(false);
  });

  it("un permiso nuevo de plataforma llega solo al dueño de Axs con alcance todas", () => {
    const catalogo = armarCatalogo([
      PERMISOS_FOTOS,
      PERMISOS_CLIENTAS.filter((p) => p.clave === "clientas.ver"),
      [
        {
          clave: "tienda.configurar",
          etiqueta: "Configurar la tienda",
          descripcion: "Cambiar los medios de pago de la tienda.",
          nivel: "plataforma",
          requiere: [],
          reservado: false,
        },
      ],
    ]);
    const configurar = "tienda.configurar" as ClavePermiso;
    expect(permisosEfectivos(dueno(), catalogo).has(configurar)).toBe(true);
    const conLista = personaDeAxs({ perfiles: [perfil("axs", ["fotos.ver"])] });
    expect(permisosEfectivos(conLista, catalogo).has(configurar)).toBe(false);
    const conClientas = personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles: [PERFIL_DUENO_AXS] });
    expect(permisosEfectivos(conClientas, catalogo).has(configurar)).toBe(false);
    expect(permisosEfectivos(duena(), catalogo).has(configurar)).toBe(false);
  });

  it("la clave de dueño en un perfil del otro tipo no da nada extra", () => {
    const sinLista = persona({ perfiles: [perfil("clienta", [], CLAVE_DUENO_AXS)] });
    expect(permisosEfectivos(sinLista).size).toBe(0);
    const conLista = persona({ perfiles: [perfil("clienta", ["fotos.ver"], CLAVE_DUENO_AXS)] });
    expect([...permisosEfectivos(conLista)]).toEqual(["fotos.ver"]);
    const deAxs = personaDeAxs({ perfiles: [perfil("axs", [], CLAVE_DUENA_CLIENTA)] });
    expect(permisosEfectivos(deAxs).size).toBe(0);
  });
});

describe("filtroDeClientas", () => {
  it("una persona de Axs con alcance todas no tiene filtro", () => {
    expect(filtroDeClientas(personaDeAxs())).toEqual({ todas: true });
  });

  it("una persona con alcance asignadas tiene la lista", () => {
    expect(filtroDeClientas(personaDeAxs({ alcance: "asignadas", clientas: [3, 5] }))).toEqual({
      todas: false,
      ids: [3, 5],
    });
  });

  it("una persona de tipo clienta con alcance todas en el dato da la lista", () => {
    expect(filtroDeClientas(persona({ alcance: "todas", clientas: [2] }))).toEqual({ todas: false, ids: [2] });
  });

  it("con o sin perfiles dueños da el mismo resultado", () => {
    const asignadas = { alcance: "asignadas", clientas: [4] } as const;
    const esperado = { todas: false, ids: [4] };
    expect(filtroDeClientas(personaDeAxs({ ...asignadas, perfiles: [] }))).toEqual(esperado);
    expect(filtroDeClientas(personaDeAxs({ ...asignadas, perfiles: [PERFIL_DUENO_AXS] }))).toEqual(esperado);
    expect(filtroDeClientas(persona({ ...asignadas, perfiles: [PERFIL_DUENA] }))).toEqual(esperado);
    expect(filtroDeClientas(personaDeAxs({ perfiles: [] }))).toEqual({ todas: true });
  });
});

describe("estaActiva", () => {
  it("es falsa sin perfiles", () => {
    expect(estaActiva(persona({ perfiles: [] }))).toBe(false);
  });

  it("es falsa con perfiles y la lista de clientas vacía", () => {
    expect(estaActiva(persona({ clientas: [], perfiles: [PERFIL_DUENA] }))).toBe(false);
  });

  it("es verdadera con perfiles y al menos una clienta", () => {
    expect(estaActiva(persona({ clientas: [1], perfiles: [PERFIL_DUENA] }))).toBe(true);
  });

  it("es verdadera con alcance todas aunque la lista esté vacía", () => {
    expect(estaActiva(personaDeAxs({ clientas: [], perfiles: [PERFIL_DUENO_AXS] }))).toBe(true);
  });

  it("es falsa para una persona de clienta con alcance todas en el dato y sin clientas", () => {
    expect(estaActiva(persona({ alcance: "todas", clientas: [], perfiles: [PERFIL_DUENA] }))).toBe(false);
  });

  it("es falsa con alcance todas y sin perfiles", () => {
    expect(estaActiva(personaDeAxs({ perfiles: [] }))).toBe(false);
  });
});

describe("completarPermisos", () => {
  it("suma lo que se requiere, sin repetidos, ordenado, y descarta lo que el código no tiene", () => {
    expect(completarPermisos(["sitio.editar", "tienda.vender"])).toEqual([
      "fotos.ver",
      "sitio.editar",
      "sitio.ver",
      "videos.ver",
    ]);
    expect(completarPermisos(["fotos.subir", "fotos.ver", "fotos.subir"])).toEqual(["clientas.ver", "fotos.subir", "fotos.ver"]);
  });

  it("tolera un ciclo en los requisitos", () => {
    const catalogo = armarCatalogo([
      [
        { clave: "a.uno", etiqueta: "A", descripcion: "A", nivel: "clienta", requiere: ["b.dos"], reservado: false },
        { clave: "b.dos", etiqueta: "B", descripcion: "B", nivel: "clienta", requiere: ["a.uno"], reservado: false },
      ],
    ]);
    expect(completarPermisos(["a.uno"], catalogo)).toEqual(["a.uno", "b.dos"]);
  });
});

describe("permisosQueSobran", () => {
  it("devuelve lo que el actor no tiene, con lo que eso requiere", () => {
    expect(permisosQueSobran(conContenido(), ["personas.borrar", "fotos.ver"])).toEqual(["personas.borrar", "personas.ver"]);
  });

  it("no devuelve nada si el actor tiene todo", () => {
    expect(permisosQueSobran(duena(), ["fotos.ver", "personas.borrar"])).toEqual([]);
  });
});

describe("cubreClientas", () => {
  it("un actor con alcance todas cubre todo", () => {
    expect(cubreClientas(dueno(), "todas", [])).toBe(true);
    expect(cubreClientas(dueno(), "asignadas", [7, 8])).toBe(true);
  });

  it("un actor con una lista cubre una lista incluida en la suya", () => {
    const actor = persona({ clientas: [1, 2] });
    expect(cubreClientas(actor, "asignadas", [1])).toBe(true);
    expect(cubreClientas(actor, "asignadas", [1, 2])).toBe(true);
  });

  it("un actor con una lista no cubre una que se sale de la suya ni el alcance todas", () => {
    const actor = persona({ clientas: [1, 2] });
    expect(cubreClientas(actor, "asignadas", [1, 3])).toBe(false);
    expect(cubreClientas(actor, "todas", [])).toBe(false);
    expect(cubreClientas(actor, "todas", [1])).toBe(false);
  });

  it("un actor con una lista nunca cubre una lista vacía", () => {
    expect(cubreClientas(persona({ clientas: [1, 2] }), "asignadas", [])).toBe(false);
    expect(cubreClientas(personaDeAxs({ alcance: "asignadas", clientas: [1] }), "asignadas", [])).toBe(false);
  });

  it("un actor con alcance todas cubre una lista vacía", () => {
    expect(cubreClientas(dueno(), "asignadas", [])).toBe(true);
  });

  it("un actor de clienta con alcance todas en el dato solo cubre su lista", () => {
    const actor = persona({ alcance: "todas", clientas: [1] });
    expect(cubreClientas(actor, "asignadas", [1])).toBe(true);
    expect(cubreClientas(actor, "asignadas", [2])).toBe(false);
    expect(cubreClientas(actor, "todas", [])).toBe(false);
  });
});

describe("cubrePersona", () => {
  it("un actor de clienta con solo personas.editar cubre a una dueña de su clienta, aunque no la administra", () => {
    const actor = persona({ clientas: [1], perfiles: [perfil("clienta", ["personas.editar"])] });
    expect(cubrePersona(actor, duena([1]))).toBe(true);
    expect(puedeAdministrar(actor, duena([1]))).toBe(false);
  });

  it("no cubre a quien también trabaja para otra clienta", () => {
    const actor = persona({ clientas: [1], perfiles: [perfil("clienta", ["personas.editar"])] });
    expect(cubrePersona(actor, duena([1, 2]))).toBe(false);
  });

  it("una persona de clienta no cubre a alguien de Axs", () => {
    const actor = duena([1]);
    const deAxs = personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles: [perfil("axs", ["fotos.ver"])] });
    expect(cubrePersona(actor, deAxs)).toBe(false);
  });

  it("una persona de clienta no cubre a alguien con alcance todas", () => {
    expect(cubrePersona(duena([1]), persona({ alcance: "todas", clientas: [1] }))).toBe(false);
  });

  it("una dueña no cubre a una persona de clienta sin clientas, el dueño de Axs sí", () => {
    const huerfana = conContenido([]);
    expect(cubrePersona(duena([1]), huerfana)).toBe(false);
    expect(cubrePersona(dueno(), huerfana)).toBe(true);
  });

  it("no mira los permisos: alguien sin ninguno cubre igual", () => {
    expect(cubrePersona(persona({ clientas: [1], perfiles: [] }), conContenido([1]))).toBe(true);
  });

  it("alguien de Axs con clientas asignadas cubre a una persona de esas clientas", () => {
    const actor = personaDeAxs({ alcance: "asignadas", clientas: [1, 2] });
    expect(cubrePersona(actor, conContenido([2]))).toBe(true);
    expect(cubrePersona(actor, conContenido([3]))).toBe(false);
  });
});

describe("puedeAdministrar", () => {
  it("la dueña administra a una conContenido de su clienta", () => {
    expect(puedeAdministrar(duena([1]), conContenido([1]))).toBe(true);
  });

  it("la dueña no administra a quien también trabaja para otra clienta", () => {
    expect(puedeAdministrar(duena([1]), conContenido([1, 2]))).toBe(false);
  });

  it("una persona de clienta no administra a alguien de Axs aunque tenga menos permisos", () => {
    const deAxs = personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles: [perfil("axs", ["fotos.ver"])] });
    expect(puedeAdministrar(duena([1]), deAxs)).toBe(false);
  });

  it("quien tiene solo los permisos de contenido no administra a una dueña", () => {
    expect(puedeAdministrar(conContenido([1]), duena([1]))).toBe(false);
  });

  it("solo un actor con todas administra a alguien con todas", () => {
    const perfiles = [perfil("axs", ["fotos.ver"])];
    const objetivo = personaDeAxs({ id: 40, perfiles });
    const conLista = personaDeAxs({ id: 41, alcance: "asignadas", clientas: [1], perfiles });
    const conTodas = personaDeAxs({ id: 42, perfiles });
    expect(puedeAdministrar(conLista, objetivo)).toBe(false);
    expect(puedeAdministrar(conTodas, objetivo)).toBe(true);
  });

  it("la dueña no administra a una persona de clienta sin clientas, el dueño de Axs sí", () => {
    const huerfana = conContenido([]);
    expect(puedeAdministrar(duena([1]), huerfana)).toBe(false);
    expect(puedeAdministrar(dueno(), huerfana)).toBe(true);
  });

  it("con todas las claves de su tipo, sin ser dueño, no administra a un dueño: ser dueño cuenta como poder más", () => {
    const todasDeAxs = personaDeAxs({ id: 50, perfiles: [perfil("axs", CATALOGO.claves())] });
    const todasDeClienta = persona({ id: 51, clientas: [1], perfiles: [perfil("clienta", CATALOGO.delNivel("clienta"))] });
    // Tienen los mismos permisos que el dueño de cada nivel: lo único que les falta es ser dueño.
    expect(permisosEfectivos(todasDeAxs)).toEqual(permisosEfectivos(dueno()));
    expect(permisosEfectivos(todasDeClienta)).toEqual(permisosEfectivos(duena([1])));
    expect(puedeAdministrar(todasDeAxs, dueno())).toBe(false);
    expect(puedeAdministrar(todasDeClienta, duena([1]))).toBe(false);
    // A quien no es dueño lo siguen administrando.
    expect(puedeAdministrar(todasDeClienta, conContenido([1]))).toBe(true);
  });

  it("alguien de Axs con alcance todas y todas las claves, sin ser dueño, no administra a una Dueña", () => {
    const todasDeAxs = personaDeAxs({ id: 52, perfiles: [perfil("axs", CATALOGO.claves())] });
    expect(puedeAdministrar(todasDeAxs, duena([1]))).toBe(false);
  });

  it("una dueña administra a otra dueña de sus clientas, y el dueño de Axs a otro dueño de Axs", () => {
    expect(puedeAdministrar(duena([1]), persona({ id: 21, clientas: [1], perfiles: [PERFIL_DUENA] }))).toBe(true);
    expect(puedeAdministrar(dueno(), personaDeAxs({ id: 12, perfiles: [PERFIL_DUENO_AXS] }))).toBe(true);
  });

  it("el dueño de Axs administra a todos", () => {
    expect(puedeAdministrar(dueno(), duena([1, 2]))).toBe(true);
    expect(puedeAdministrar(dueno(), conContenido([3]))).toBe(true);
    expect(puedeAdministrar(dueno(), personaDeAxs({ id: 11, perfiles: [PERFIL_DUENO_AXS] }))).toBe(true);
  });
});

describe("esDuenoDeAxs y esDuenaDeClienta", () => {
  it("es dueño de Axs: tipo axs, alcance todas y el perfil dueño de Axs", () => {
    expect(esDuenoDeAxs(dueno())).toBe(true);
  });

  it("no es dueño de Axs con ese perfil y alcance asignadas", () => {
    expect(esDuenoDeAxs(personaDeAxs({ alcance: "asignadas", clientas: [1], perfiles: [PERFIL_DUENO_AXS] }))).toBe(false);
  });

  it("no es dueño de Axs una persona de clienta con un perfil de clave duenoAxs", () => {
    expect(esDuenoDeAxs(persona({ alcance: "todas", perfiles: [perfil("clienta", [], CLAVE_DUENO_AXS)] }))).toBe(false);
    expect(esDuenoDeAxs(persona({ alcance: "todas", perfiles: [PERFIL_DUENO_AXS] }))).toBe(false);
  });

  it("no es dueño de Axs una persona de Axs sin el perfil dueño", () => {
    expect(esDuenoDeAxs(personaDeAxs({ perfiles: [perfil("axs", ["fotos.ver"])] }))).toBe(false);
    expect(esDuenoDeAxs(personaDeAxs({ perfiles: [perfil("clienta", [], CLAVE_DUENO_AXS)] }))).toBe(false);
  });

  it("es dueña de clienta con el perfil dueña", () => {
    expect(esDuenaDeClienta(duena())).toBe(true);
  });

  it("no es dueña de clienta una conContenido", () => {
    expect(esDuenaDeClienta(conContenido())).toBe(false);
  });

  it("no es dueña de clienta una persona de clienta con un perfil de Axs de clave duenaClienta", () => {
    expect(esDuenaDeClienta(persona({ perfiles: [perfil("axs", [], CLAVE_DUENA_CLIENTA)] }))).toBe(false);
  });

  it("no es dueña de clienta una persona de Axs con un perfil de clave duenaClienta", () => {
    expect(esDuenaDeClienta(personaDeAxs({ perfiles: [perfil("axs", [], CLAVE_DUENA_CLIENTA)] }))).toBe(false);
    expect(esDuenaDeClienta(personaDeAxs({ perfiles: [PERFIL_DUENA] }))).toBe(false);
  });
});

describe("reservadosDelPerfil", () => {
  it("de un perfil de clienta, solo los reservados de nivel clienta", () => {
    expect(
      reservadosDelPerfil(perfil("clienta", ["perfiles.crear", "personas.asignarPerfiles", "fotos.ver"])),
    ).toEqual(["personas.asignarPerfiles"]);
  });

  it("de un perfil de Axs, los reservados de plataforma", () => {
    expect(reservadosDelPerfil(perfil("axs", ["clientas.borrar"]))).toEqual(["clientas.borrar"]);
  });

  it("de un perfil sin reservados, nada", () => {
    expect(reservadosDelPerfil(perfil("axs", ["fotos.subir"]))).toEqual([]);
  });

  it("cuenta el cierre de lo requerido y devuelve ordenado", () => {
    expect(reservadosDelPerfil(perfil("axs", ["perfiles.editar", "clientas.borrar"]))).toEqual([
      "clientas.borrar",
      "perfiles.editar",
    ]);
  });

  it("un perfil dueño aporta todos los reservados de su tipo", () => {
    expect(reservadosDelPerfil(PERFIL_DUENO_AXS)).toEqual([
      "clientas.borrar",
      "cobros.administrar",
      "cobros.configurarCredenciales",
      "cobros.confirmarTransferencias",
      "cobros.darDeBaja",
      "cobros.pagar",
      "cobros.ver",
      "cupones.editar",
      "perfiles.borrar",
      "perfiles.crear",
      "perfiles.editar",
      "personas.asignarPerfiles",
      "precios.editar",
    ]);
    expect(reservadosDelPerfil(PERFIL_DUENA)).toEqual(["cobros.darDeBaja", "cobros.pagar", "cobros.ver", "personas.asignarPerfiles"]);
  });

  it("ignora una clave que el código no tiene", () => {
    expect(reservadosDelPerfil(perfil("clienta", ["tienda.vender"]))).toEqual([]);
  });
});

describe("tieneReservados", () => {
  // Las fotos requieren `clientas.ver`; de las clientas va solo esa, que no es reservada.
  const catalogoSinReservados = armarCatalogo([PERMISOS_FOTOS, PERMISOS_CLIENTAS.filter((p) => p.clave === "clientas.ver")]);

  it("los dos perfiles dueños siempre, también con un catálogo sin ningún reservado", () => {
    expect(tieneReservados(PERFIL_DUENO_AXS)).toBe(true);
    expect(tieneReservados(PERFIL_DUENA)).toBe(true);
    expect(tieneReservados(PERFIL_DUENO_AXS, catalogoSinReservados)).toBe(true);
    expect(tieneReservados(PERFIL_DUENA, catalogoSinReservados)).toBe(true);
  });

  it("un perfil con la clave de dueño del otro tipo no cuenta como dueño", () => {
    expect(tieneReservados(perfil("clienta", [], CLAVE_DUENO_AXS))).toBe(false);
  });

  it("un perfil de contenido no", () => {
    expect(tieneReservados(perfil("clienta", PERMISOS_DE_CONTENIDO))).toBe(false);
  });

  it("un perfil con personas.asignarPerfiles sí", () => {
    expect(tieneReservados(perfil("clienta", ["personas.asignarPerfiles"]))).toBe(true);
  });
});

describe("puedeRepartir", () => {
  const conReservados = perfil("clienta", ["personas.asignarPerfiles"]);
  const sinReservados = perfil("clienta", ["fotos.ver"]);

  it("un perfil sin reservados lo reparte cualquiera, también quien no tiene ningún permiso", () => {
    expect(puedeRepartir(persona({ perfiles: [] }), sinReservados, [1])).toBe(true);
    expect(puedeRepartir(conContenido(), sinReservados, [])).toBe(true);
  });

  it("un perfil con reservados lo reparte el dueño de Axs", () => {
    expect(puedeRepartir(dueno(), conReservados, [1, 2])).toBe(true);
    expect(puedeRepartir(dueno(), perfil("axs", ["clientas.borrar"]), [])).toBe(true);
    expect(puedeRepartir(dueno(), PERFIL_DUENA, [])).toBe(true);
  });

  it("una dueña reparte un perfil de clienta con reservados a una persona de sus clientas", () => {
    expect(puedeRepartir(duena([1]), conReservados, [1])).toBe(true);
    expect(puedeRepartir(duena([1, 2]), conReservados, [2, 1])).toBe(true);
  });

  it("una dueña no lo reparte a una persona que también trabaja para otra clienta", () => {
    expect(puedeRepartir(duena([1]), conReservados, [1, 2])).toBe(false);
  });

  it("una dueña no lo reparte a una persona sin clientas", () => {
    expect(puedeRepartir(duena([1]), conReservados, [])).toBe(false);
  });

  it("una dueña no reparte un perfil de tipo axs con reservados", () => {
    expect(puedeRepartir(duena([1]), perfil("axs", ["clientas.borrar"]), [1])).toBe(false);
  });

  it("quien tiene personas.asignarPerfiles sin ser dueño no reparte uno con reservados", () => {
    const actor = persona({ perfiles: [perfil("clienta", ["personas.asignarPerfiles"])] });
    expect(puede(actor, "personas.asignarPerfiles")).toBe(true);
    expect(puedeRepartir(actor, conReservados, [1])).toBe(false);
  });

  it("una persona de Axs sin el perfil dueño no reparte uno con reservados", () => {
    const actor = personaDeAxs({ perfiles: [perfil("axs", ["fotos.ver"])] });
    expect(puedeRepartir(actor, conReservados, [1])).toBe(false);
  });
});

describe("el estado compartido no se puede cambiar", () => {
  it("un permiso del catálogo no se puede alterar y las decisiones no cambian", () => {
    const permiso = CATALOGO.permisos.get("clientas.borrar");
    expect(permiso).toBeDefined();
    expect(() => {
      (permiso as { reservado: boolean }).reservado = false;
    }).toThrow(TypeError);
    expect(() => {
      (permiso as unknown as { requiere: string[] }).requiere.push("fotos.ver");
    }).toThrow(TypeError);
    expect(CATALOGO.reservados()).toContain("clientas.borrar");
    expect(reservadosDelPerfil(perfil("axs", ["clientas.borrar"]))).toEqual(["clientas.borrar"]);
    expect(puedeRepartir(persona(), perfil("axs", ["clientas.borrar"]), [])).toBe(false);
  });

  it("los permisos que declara cada módulo tampoco se pueden alterar", () => {
    expect(() => {
      (PERMISOS_FOTOS[0] as { nivel: string }).nivel = "plataforma";
    }).toThrow(TypeError);
    expect(CATALOGO.delNivel("plataforma")).not.toContain("fotos.ver");
  });

  it("el mapa del catálogo es de solo lectura", () => {
    const cantidad = CATALOGO.claves().length;
    const mapa = CATALOGO.permisos as unknown as Map<string, Permiso>;
    expect(() => mapa.set("fotos.ver", { ...(CATALOGO.permisos.get("fotos.ver") as Permiso), nivel: "plataforma" })).toThrow(
      TypeError,
    );
    expect(() => mapa.delete("fotos.ver")).toThrow(TypeError);
    expect(CATALOGO.permisos.get("fotos.ver")?.nivel).toBe("clienta");
    expect(CATALOGO.permisos.size).toBe(cantidad);
  });

  it("las listas que devuelve el catálogo son copias", () => {
    const cantidad = CATALOGO.permisos.size;
    // Los largos de antes de tocar nada: no son números fijos, crecen con cada módulo nuevo del catálogo.
    const deNivelPlataforma = CATALOGO.delNivel("plataforma").length;
    const reservados = CATALOGO.reservados().length;
    CATALOGO.claves().length = 0;
    CATALOGO.delNivel("plataforma").length = 0;
    CATALOGO.reservados().length = 0;
    expect(CATALOGO.claves()).toHaveLength(cantidad);
    expect(CATALOGO.delNivel("plataforma")).toHaveLength(deNivelPlataforma);
    expect(CATALOGO.reservados()).toHaveLength(reservados);
  });

  it("el tipo de los perfiles dueños no se puede alterar", () => {
    expect(() => {
      (TIPO_DEL_DUENO as Record<string, string>)[CLAVE_DUENO_AXS] = "clienta";
    }).toThrow(TypeError);
    expect(() => {
      (TIPO_DEL_DUENO as Record<string, string>).otroDueno = "axs";
    }).toThrow(TypeError);
    expect(esDuenoDeAxs(dueno())).toBe(true);
    expect(tieneReservados(perfil("axs", [], "otroDueno"))).toBe(false);
  });
});
