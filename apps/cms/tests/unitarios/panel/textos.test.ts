import { es } from "@payloadcms/translations/languages/es";
import { deepMergeSimple } from "@payloadcms/translations/utilities";
import { describe, expect, it } from "vitest";
import { TEXTOS_DEL_PANEL } from "@/panel/textos";

/**
 * Los textos que Payload muestra en el panel: los suyos en español (`es`) con las sobrescrituras en
 * voseo de `TEXTOS_DEL_PANEL`, tal como los arma Payload al pedir un idioma (`initI18n` mezcla lo
 * de la configuración sobre el diccionario del idioma).
 */

type Hoja = [ruta: string, valor: string];

/** Todos los textos de un diccionario anidado, con la ruta que los nombra ("general.dashboard"). */
function hojas(diccionario: unknown, prefijo = ""): Hoja[] {
  if (typeof diccionario === "string") return [[prefijo, diccionario]];
  if (typeof diccionario !== "object" || diccionario === null) return [];
  return Object.entries(diccionario).flatMap(([clave, valor]) => hojas(valor, prefijo ? `${prefijo}.${clave}` : clave));
}

const COMBINADO = deepMergeSimple(es.translations, TEXTOS_DEL_PANEL);

/**
 * Formas de tuteo que Payload deja en `es`: los cuatro verbos del brief y las que se vieron al revisar
 * el diccionario. Con límites de letra de Unicode: `\b` no ve el borde después de una vocal con tilde.
 */
const TUTEO =
  /(?<!\p{L})(tienes|puedes|puedas|debes|quieres|deseas|recibirás|revisa|introduce|busca|selecciona|elige|haz|tú)(?!\p{L})/iu;

function textoDe(diccionario: unknown, ruta: string): unknown {
  return ruta.split(".").reduce<unknown>((actual, clave) => (actual as Record<string, unknown> | undefined)?.[clave], diccionario);
}

describe("textos del panel", () => {
  it("los textos propios del panel no tienen em-dash", () => {
    const conRaya = hojas(TEXTOS_DEL_PANEL).filter(([, valor]) => valor.includes("—"));

    expect(conRaya).toEqual([]);
  });

  it("no tutean: ningún texto del diccionario combinado dice tienes, puedes, debes, quieres ni los otros verbos de tuteo vistos", () => {
    const tuteo = hojas(COMBINADO).filter(([, valor]) => TUTEO.test(valor));

    expect(tuteo).toEqual([]);
  });

  it("el diccionario combinado conserva los textos de Payload que no se sobrescriben", () => {
    expect(textoDe(COMBINADO, "general.cancel")).toBe(textoDe(es.translations, "general.cancel"));
    expect(textoDe(COMBINADO, "authentication.changePassword")).toBe("Cambiar contraseña");
  });

  it.each([
    ["general.dashboard", "Inicio"],
    ["authentication.login", "Ingresar"],
    ["authentication.logOut", "Salir"],
    ["authentication.forgotPassword", "¿Te olvidaste la contraseña?"],
    ["error.notAllowedToPerformAction", "No tenés permiso para hacer esto."],
  ])("%s dice «%s»", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it("el mensaje de contraseña olvidada manda a pedir la provisoria, porque no se envía ningún correo", () => {
    const mensajes = [
      textoDe(TEXTOS_DEL_PANEL, "authentication.checkYourEmailForPasswordReset"),
      textoDe(TEXTOS_DEL_PANEL, "authentication.forgotPasswordEmailInstructions"),
    ];

    for (const mensaje of mensajes) {
      expect(mensaje).toContain("Pedile a quien administra tu espacio que te restablezca la contraseña");
      expect(mensaje).not.toMatch(/correo|mail|spam/i);
    }
  });

  it.each([
    ["axs.claveNueva.titulo", "Elegí tu contraseña nueva"],
    ["axs.claveNueva.descripcion", "Entraste con una contraseña provisoria. Para seguir, elegí una que solo sepas vos."],
    ["axs.claveNueva.campo", "Contraseña nueva"],
    ["axs.claveNueva.requisitoLargo", "Al menos {{largo}} caracteres"],
    ["axs.claveNueva.requisitoDistinta", "Distinta de la provisoria"],
    ["axs.claveNueva.guardar", "Guardar y entrar"],
    ["axs.claveNueva.salir", "Salir"],
    ["axs.claveNueva.aviso", "Contraseña nueva guardada."],
    ["axs.sinAcceso.titulo", "No tenés acceso a esta parte del panel."],
    ["axs.sinAcceso.salir", "Salir"],
  ])("%s dice «%s»", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.biblioteca.titulo", "Fotos y videos"],
    ["axs.biblioteca.descripcion", "Todo lo que podés usar en el sitio. Cada archivo dice dónde está en uso."],
    ["axs.biblioteca.filtroTodo", "Todo"],
    ["axs.biblioteca.filtroFotos", "Fotos"],
    ["axs.biblioteca.filtroVideos", "Videos"],
    ["axs.biblioteca.zonaTitulo", "Arrastrá fotos o videos acá"],
    ["axs.biblioteca.zonaDescripcion", "Fotos JPG, PNG, WebP o AVIF. Videos MP4. Hasta 10 MB cada uno."],
    ["axs.biblioteca.elegirArchivos", "Elegir archivos"],
    ["axs.biblioteca.mezcla", "Subí las fotos y los videos por separado."],
  ])("%s dice «%s»", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.equipo.tituloPropio", "Mi equipo"],
    ["axs.equipo.tituloDeLaClienta", "Equipo de {{clienta}}"],
    ["axs.equipo.descripcion", "Quiénes pueden entrar a este panel y qué puede hacer cada una."],
    ["axs.equipo.sumar", "Sumar persona"],
    ["axs.personas.titulo", "Personas"],
    ["axs.personas.descripcion", "Todas las personas que entran al panel, de Axs y de cada cliente."],
    ["axs.persona.vos", "(vos)"],
    ["axs.clientas.titulo", "Clientes"],
    ["axs.clientas.nueva", "Nuevo cliente"],
    ["axs.clientas.activa", "Activa"],
    ["axs.clientas.enPausa", "En pausa"],
  ])("%s dice «%s»", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.acceso.titulo", "Acceso"],
    ["axs.acceso.contrasena", "Contraseña"],
    ["axs.acceso.propia", "La cambiás cuando quieras."],
    ["axs.acceso.cambiar", "Cambiar"],
    ["axs.acceso.deOtra", "Si se la olvidó, le generás una provisoria."],
    ["axs.acceso.restablecer", "Restablecer"],
    ["axs.acceso.confirmarTitulo", "¿Restablecer la contraseña de {{nombre}}?"],
    [
      "axs.acceso.confirmarDescripcion",
      "Se cierra su sesión en todos lados y la contraseña actual deja de servir. Al entrar con la provisoria va a tener que elegir una nueva.",
    ],
    ["axs.acceso.cancelar", "Cancelar"],
    ["axs.acceso.claveTitulo", "Contraseña provisoria de {{nombre}}"],
    [
      "axs.acceso.claveDescripcion",
      "Pasásela vos, por ejemplo por WhatsApp. No se vuelve a mostrar y vence en {{horas}}.",
    ],
    ["axs.acceso.copiar", "Copiar contraseña"],
    ["axs.acceso.copiada", "Copiada"],
    ["axs.acceso.listo", "Listo"],
  ])("%s dice «%s», como la maqueta", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.permisos.titulo", "Qué puede hacer"],
    ["axs.permisos.modulo", "Módulo"],
    [
      "axs.permisos.aviso",
      "Los permisos con candado son reservados: solo el Dueño de Axs los reparte. Al marcar una acción se marca sola la de ver.",
    ],
    ["axs.permisos.sinTipo", "Elegí primero el tipo de perfil para ver sus permisos."],
    ["axs.permisos.bloqueadoPorReservados", "Este perfil tiene permisos reservados: solo el Dueño de Axs lo puede cambiar."],
  ])("%s dice «%s», como la maqueta", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.inicio.saludo", "Hola, {{nombre}}"],
    ["axs.inicio.clientas", "Clientes"],
    ["axs.inicio.cambios", "Últimos cambios de acceso"],
    ["axs.inicio.verRegistro", "Ver todo el registro"],
    ["axs.resumen.saludo", "Hola, {{clienta}}"],
    ["axs.resumen.avisoDeAxs", "Estás en el espacio de este cliente. Lo que cambies acá lo ve en su sitio."],
    ["axs.resumen.funcionando", "Tu sitio está funcionando"],
    ["axs.resumen.enPausa", "Tu sitio está en pausa"],
    ["axs.resumen.editar", "Editar mi sitio"],
    ["axs.resumen.verSitio", "Ver sitio"],
    ["axs.resumen.queHacer", "¿Qué querés hacer?"],
    ["axs.editor.atajos.subir.etiqueta", "Subir fotos"],
    ["axs.editor.atajos.portada.etiqueta", "Cambiar la portada"],
    ["axs.editor.introduccion", "Elegí una parte, cambiá lo que quieras y guardá."],
    ["axs.editor.esperaPublicar", "Tus cambios quedan guardados. Los publica quien tiene permiso para publicar."],
    ["version.revertToPublished", "Volver a lo publicado"],
    ["version.confirmRevertToSaved", "¿Volver a lo publicado?"],
  ])("%s dice «%s», como la maqueta", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it.each([
    ["axs.menu.etiqueta", "Panel"],
    ["axs.menu.plataforma", "Plataforma"],
    ["axs.menu.sitioAMedida", "Sitio a medida"],
    ["axs.menu.cambiarDeEspacio", "Cambiar de espacio"],
    ["axs.menu.opcionAxs", "Axs, plataforma"],
    ["axs.menu.clientas", "Clientes"],
    ["axs.menu.nuevaClienta", "Nuevo cliente"],
    ["axs.menu.achicar", "Achicar el menú"],
    ["axs.menu.mostrar", "Mostrar el menú"],
    ["axs.menu.buscar", "Buscar"],
    ["axs.menu.atajoMac", "⌘K"],
    ["axs.menu.buscadorEtiqueta", "Buscar en el panel"],
    ["axs.menu.buscadorCampo", "¿Qué querés hacer?"],
    ["axs.menu.sinResultados", "No hay resultados."],
    ["axs.menu.estasEn", "Estás en el espacio de {{clienta}}"],
    ["axs.menu.salirDelEspacio", "Salir"],
    ["axs.menu.miCuenta", "Mi cuenta"],
    ["axs.menu.cambiarClave", "Cambiar contraseña"],
    ["axs.menu.salir", "Salir"],
  ])("%s dice «%s», como la maqueta y el plan", (ruta, texto) => {
    expect(textoDe(TEXTOS_DEL_PANEL, ruta)).toBe(texto);
  });

  it("los textos propios de Axs tienen un grupo aparte, sin tocar los de Payload", () => {
    expect(hojas(textoDe(TEXTOS_DEL_PANEL, "axs")).length).toBeGreaterThan(0);
    expect(textoDe(es.translations, "axs")).toBeUndefined();
  });

  it("ningún texto propio dice «clienta»: la persona lee «cliente» (el marcador {{clienta}} no es texto)", () => {
    const conClienta = hojas(textoDe(TEXTOS_DEL_PANEL, "axs"))
      .filter(([, valor]) => /clienta/i.test(valor.replaceAll("{{clienta}}", "")))
      .map(([ruta]) => ruta);

    expect(conClienta).toEqual([]);
  });
});
