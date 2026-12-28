import type { Plantilla } from "../plantillas";
import { TEXTOS_DE_PARTIDA_DEL_CATALOGO } from "../productos";
import { TEXTOS_DE_PARTIDA_DE_LA_PORTADA } from "../portada";
import { reemplazar } from "../reemplazar";
import { MOLDE_DECANTS } from "./molde";

/**
 * La plantilla del molde de decants (secciones 7 y 15 del diseño del sitio de decants): con lo que nace el sitio de un negocio de
 * decants. Las nueve secciones del molde, en su orden. Nacen visibles, en este orden, la portada, «Qué es un decant», el catálogo,
 * «Cómo pedir», las preguntas y el contacto; ocultas, los combos, las promociones y las opiniones. **Ninguna usa material** (la
 * portada nace en `retratoAlCostado`, sin giro): la portada con giro y las dos de lujo, la pasarela y el producto estrella, las suma
 * Axs con el material de `material.ts` (DP12, DP18). El catálogo nace en la vitrina de la maqueta, con su ayuda y los textos de la
 * pirámide y la ficha; los textos de las fotos ilustrativas nacen vacíos (D8).
 *
 * Como en las otras plantillas, lo que habla del cliente va con `reemplazar` y no se publica tal cual: el WhatsApp, el título y la
 * descripción para buscadores (los dos llevan el nombre del negocio con `{marca}` y `{nombre}`), y lo que solo el cliente sabe (los
 * combos, las promociones y las opiniones). El resto es la voz del brief y queda aceptable: la explicación del decant, los pasos
 * para pedir, las respuestas de las preguntas. El nombre del negocio no es un texto a reemplazar: es el del sitio (`ajustes.nombre`) y
 * el pie lo toma con `{nombre}` como en las otras plantillas (marcarlo como a reemplazar lo haría coincidir con el nombre de cualquier
 * sitio de muestra, lo ata `contrato.test.ts`). Bloquea la publicación otra regla: el sitio nace con el nombre provisorio
 * (`nombreProvisorio`) y no se publica mientras lo conserve.
 *
 * Lo que tiene de propio:
 * - **Nada dice «decant» antes de explicarlo.** La portada no lo nombra y «Qué es un decant» va segunda (sección 15).
 * - **Todo WhatsApp empieza con «Hola, vi el sitio»** (sección 17): es lo que los socios anotan como origen en su planilla.
 * - **El catálogo filtra por casa, momento y estación y oculta lo que no tiene precio** (`presentacionesSinPrecio: "ocultar"`,
 *   sección 8.4). No repite el mínimo de los filtros: lo decide el molde (`minimoParaFiltros: 6`) y lo arma el endpoint.
 * - **Ninguna foto, ningún producto y ningún combo.** Los perfumes los carga el cliente; un combo nombra tres de ellos, así que la
 *   sección de combos nace con la lista vacía y no se muestra hasta tener uno. Las opiniones nacen con textos a reemplazar y sin
 *   personas inventadas (sección 15).
 *
 * `{nombre}` es el nombre del sitio y `{marca}`, la marca: cada texto con un marcador entra en su tope con los dos en su largo
 * máximo (lo prueba `plantilla-de-decants.test.ts` del CMS).
 */

const MENSAJE_DE_LA_CONSULTA = "Hola, vi el sitio y quiero hacer una consulta.";
const MENSAJE_DE_CONSULTA_DE_UN_PERFUME = "Hola, vi el sitio y quiero consultar por el {producto} de {casa}, {presentacion}.";
const MENSAJE_DE_CONSULTA_DE_UN_COMBO = "Hola, vi el sitio y quiero consultar por el combo {combo}.";
const WHATSAPP = { tipo: "whatsapp", mensaje: MENSAJE_DE_LA_CONSULTA } as const;
const CONSULTA_DE_UN_PERFUME = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: MENSAJE_DE_CONSULTA_DE_UN_PERFUME } as const;
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } as const;

/** El nombre con que nace un sitio de decants al que nadie le puso uno: el nombre del negocio todavía no está decidido. */
export const NOMBRE_PROVISORIO_DE_DECANTS = "Nombre del negocio";

export const PLANTILLA_DECANTS: Plantilla = {
  molde: "decants",
  nombreProvisorio: NOMBRE_PROVISORIO_DE_DECANTS,
  ajustes: {
    paleta: MOLDE_DECANTS.paletas[0]!,
    estiloDeAnimacion: "suave",
    // El WhatsApp que no es de nadie de las otras plantillas (D60 del proyecto 4): el del negocio no se conoce todavía.
    datosDeContacto: { whatsapp: reemplazar("5493704000000"), ubicacion: "Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: reemplazar("{marca} · Perfumes árabes en Formosa"),
      descripcion: reemplazar("{nombre} vende perfumes árabes en decants de 5 y 10 ml y en frasco, con entrega en mano en Formosa."),
      descripcionAlCompartir: null,
      imagen: null,
    },
    cabecera: { boton: { texto: "Escribinos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "{nombre}",
      // El descriptor que la cabecera dibuja debajo del logotipo, antes que la portada: no dice «decant», que se explica en la segunda
      // sección (sección 15 del diseño, D57).
      descripcion: "Perfumes para probar · Formosa",
      enlaces: [],
      nota: "Precios en pesos argentinos.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    // Vacíos: decants no muestra «Imagen ilustrativa» ni el aviso de la botella (D8 del rediseño). Con texto, la leyenda vuelve.
    textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" },
  },
  secciones: [
    {
      tipo: "portada",
      variante: "retratoAlCostado",
      visible: true,
      copete: null,
      titulo: "Probá el perfume antes de comprar el frasco.",
      bajada: "Un poco del perfume en un frasquito de 5 o 10 ml, para disfrutarlo sin comprar el frasco entero.",
      botonPrincipal: { texto: "Ver los perfumes", accion: { tipo: "seccion", destino: "catalogo" } },
      botonSecundario: { texto: "Escribinos", accion: WHATSAPP },
      imagen: null,
      enfasis: null,
      giro: null,
      textos: TEXTOS_DE_PARTIDA_DE_LA_PORTADA,
    },
    {
      tipo: "decantsQueEs",
      variante: "definicion",
      visible: true,
      titulo: "Qué es un decant",
      explicacion: "Un decant es un poco del perfume de la botella, pasado a un frasquito de 5 o 10 ml para probarlo sin comprar el frasco entero.",
      frasco: "Si te gustó, también te vendemos el frasco cerrado.",
      // Las tres medidas de la maqueta (DP13): la del frasco cerrado, porque también se vende; el negocio la saca desde el panel si deja de venderlo.
      medidas: [
        { cifra: "5 ml", rotulo: "unas 60 atomizaciones" },
        { cifra: "10 ml", rotulo: "unas 120 atomizaciones" },
        { cifra: "100 ml", rotulo: "Frasco cerrado" },
      ],
      imagen: null,
      leyenda: "El decant junto a la botella de la que sale.",
      boton: null,
    },
    {
      tipo: "catalogo",
      // La vitrina de la maqueta (DP1 del rediseño): decants arranca con ella y el cliente puede pasar a la grilla o a la lista.
      variante: "vitrina",
      visible: true,
      titulo: "Los perfumes",
      bajada: "Cada decant sale del frasco del perfume, pasado a un frasquito de 5 o 10 ml.",
      mostrarFiltros: true,
      gruposDeFiltros: ["casa", "momento", "estacion"],
      presentacionesSinPrecio: "ocultar",
      ...CONSULTA_DE_UN_PERFUME,
      textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Ninguno con ese filtro.", ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_PARTIDA_DEL_CATALOGO },
      // «¿No sabés por cuál empezar?» de la maqueta v5: un último cuadro del catálogo que lleva al WhatsApp del sitio (la acción de la
      // sección). Si el cliente prefiere no tenerlo, deja los tres textos vacíos.
      ayuda: {
        titulo: "¿No sabés por cuál empezar?",
        texto: "Si estás en Formosa, escribinos y te preparamos unas muestras para que pruebes antes de elegir.",
        boton: "Escribinos",
      },
      productos: [],
    },
    {
      tipo: "decantsCombos",
      variante: "porOcasion",
      visible: false,
      titulo: "Para regalar",
      bajada: reemplazar("Tres decants de 10 ml elegidos para una ocasión."),
      // Un combo nombra tres perfumes del cliente: la plantilla no los conoce, así que nace sin ninguno y la sección no se muestra
      // hasta que el cliente arma el primero (publicar la pide con al menos uno).
      combos: [],
      accion: { tipo: "whatsapp", mensaje: null },
      mensajeDeConsulta: MENSAJE_DE_CONSULTA_DE_UN_COMBO,
      textos: { consultar: "Consultar" },
    },
    {
      tipo: "decantsComoPedir",
      variante: "pasos",
      visible: true,
      titulo: "Cómo pedir",
      pasos: [
        { titulo: "Escribinos por WhatsApp", texto: "Contanos qué perfume querés probar y en qué tamaño. Si no sabés cuál, te recomendamos." },
        { titulo: "La entrega", texto: "Coordinamos la entrega y te lo llevamos." },
        { titulo: "Lo disfrutás", texto: "Disfrutás el perfume sin comprar el frasco entero. Si te gustó, también te vendemos el frasco cerrado." },
      ],
      mediosDePago: null,
      zonaDeEntrega: null,
      textos: { mediosDePago: "Cómo se paga", zonaDeEntrega: "Dónde entregamos" },
      boton: { texto: "Escribinos por WhatsApp", accion: WHATSAPP },
    },
    {
      tipo: "promociones",
      variante: "precios",
      visible: false,
      titulo: reemplazar("Promociones"),
      bajada: reemplazar("Solo mientras dure la promoción cargada en cada perfume."),
      ...CONSULTA_DE_UN_PERFUME,
      textos: { consultar: "Consultar" },
      productos: [],
    },
    {
      tipo: "faq",
      variante: "acordeon",
      visible: true,
      titulo: "Preguntas frecuentes",
      items: [
        {
          pregunta: "¿Es original?",
          respuesta:
            "Lo pasamos del frasco del perfume a tu frasquito. En la ficha de cada perfume ves el decant junto al frasco del que sale.",
        },
        {
          pregunta: "¿Cuánto dura?",
          respuesta: "Depende de tu piel y del clima. Con el calor de Formosa, cualquier perfume dura menos: por eso conviene probarlo antes.",
        },
        {
          pregunta: "¿Tienen el frasco?",
          respuesta: "Sí. También vendemos el frasco cerrado: escribinos por WhatsApp y te pasamos el precio del perfume que quieras.",
        },
        {
          pregunta: "¿Hacen envíos?",
          respuesta: "Por ahora no. Lo entregamos en mano en Formosa.",
        },
        {
          pregunta: "¿Qué me recomendás?",
          respuesta: "Contanos para cuándo lo querés (de día, de noche, para el verano) y qué perfumes te gustaron antes. Te pasamos dos o tres para probar.",
        },
      ],
    },
    {
      tipo: "testimonios",
      variante: "destacadoYLista",
      visible: false,
      titulo: reemplazar("Lo que dicen quienes ya probaron"),
      // Nunca una opinión de ejemplo que se publique por descuido: cada una es a reemplazar, con la persona y su referencia (sección 15).
      testimonios: [
        {
          cita: reemplazar("Lo que te dijo la persona sobre el perfume que probó, con su permiso."),
          nombre: reemplazar("Nombre de la persona"),
          rol: reemplazar("Barrio o referencia"),
          destacado: true,
        },
        {
          cita: reemplazar("Otra opinión real, con el mismo cuidado."),
          nombre: reemplazar("Otra persona"),
          rol: reemplazar("Otro barrio o referencia"),
          destacado: false,
        },
        {
          cita: reemplazar("Una tercera opinión real, también con permiso."),
          nombre: reemplazar("Una tercera persona"),
          rol: reemplazar("Otro barrio o referencia"),
          destacado: false,
        },
      ],
    },
    {
      tipo: "enlaces",
      variante: "lista",
      visible: true,
      titulo: "Escribinos",
      bajada: "Estamos en Formosa.",
      imagen: null,
      // El Instagram del negocio todavía no existe: se suma cuando esté.
      enlaces: [{ texto: "Escribinos por WhatsApp", icono: "whatsapp-logo", accion: WHATSAPP, destacado: true }],
    },
  ],
};
