import type { Plantilla } from "../plantillas";
import { reemplazar } from "../reemplazar";
import { MOLDE_MARCA_PERSONAL } from "./molde";

/**
 * La plantilla del molde de marca personal (diseño, sección 7): con lo que nace un sitio nuevo. Una sección por tipo del
 * molde, en el orden en que se ve; visibles las que una marca le pide primero a un creador (D15). Desde la tarea 12 abre la
 * portada, visible y primera (es obligatoria), y la galería nace oculta; la 13 suma las cifras y los enlaces, también ocultos:
 * hasta la 14 son cuatro visibles (portada, sobre mí, testimonios y contacto; las propuestas entran con su sección). Cada
 * tarea de diseño le suma su sección. Los enlaces de la plantilla llevan al WhatsApp del sitio y a una sección que se ve, nunca a
 * una red inventada (D51); sus textos son rótulos que sirven para cualquiera. En las cifras, todo es a reemplazar. El botón
 * secundario de la portada lleva a «Sobre mí» hasta la tarea 14, que lo pasa a las propuestas: tiene que llevar a una
 * sección que se ve, o la regla de las acciones no deja publicar (D51).
 *
 * Lo que habla del cliente va con `reemplazar` (títulos, copetes y bajadas que dicen qué hace o dónde, párrafos, leyendas,
 * testimonios, preguntas, marcas, su WhatsApp y dónde está, lo que dice de él en los buscadores y el pie): no se publica tal
 * cual. Quedan aceptables los rótulos que sirven igual para cualquiera (el copete «Sobre mí», los números de los pasos, los
 * rótulos del formulario de contacto y de su confirmación, «Escribime» y «Conocé mi trabajo», los textos de los precios, los
 * mensajes de WhatsApp de los botones) y lo que es solo el nombre del sitio (el nombre y la nota del pie). Ninguna foto y
 * ningún enlace del pie: una red inventada se publicaría como del cliente (D51).
 *
 * `{nombre}` es el nombre del sitio (hasta 30 caracteres) y `{marca}`, la marca (hasta 60): cada texto con un marcador
 * entra en su tope con los dos en su largo máximo (lo prueba `plantilla.test.ts` del CMS).
 */
export const PLANTILLA_MARCA_PERSONAL: Plantilla = {
  molde: "marcaPersonal",
  ajustes: {
    paleta: MOLDE_MARCA_PERSONAL.paletas[0]!,
    estiloDeAnimacion: "suave",
    // Un WhatsApp que no existe y un paraje inventado (D60): se comparan por igualdad, así que ningún cliente puede tener
    // de verdad estos datos y verse obligado a escribirlos de otra forma.
    datosDeContacto: {
      whatsapp: reemplazar("5493704000000"),
      ubicacion: reemplazar("Paraje Laguna Mbiguá, Formosa"),
      localidad: reemplazar("Paraje Laguna Mbiguá"),
      codigoDePais: "AR",
    },
    seo: {
      titulo: reemplazar("{marca} · Fotos y videos en Formosa"),
      descripcion: reemplazar("Fotos y videos de negocios, ferias y lugares de Formosa, contados de cerca por {nombre}."),
      descripcionAlCompartir: null,
      imagen: null,
    },
    cabecera: {
      boton: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola, vi tu sitio y quiero hacerte una consulta." } },
      logo: null,
    },
    pie: {
      nombre: "{nombre}",
      descripcion: reemplazar("Negocios, ferias y lugares de Formosa contados con fotos y videos."),
      enlaces: [],
      nota: "Fotos y textos de {nombre}.",
    },
    botonFlotante: { accion: { tipo: "whatsapp", mensaje: "Hola, te escribo desde tu sitio." } },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
  },
  secciones: [
    {
      tipo: "portada",
      variante: "retratoAlCostado",
      visible: true,
      copete: reemplazar("Fotos y videos desde Formosa"),
      titulo: reemplazar("Hola, soy {nombre}."),
      bajada: reemplazar("Cuento lo que pasa en Formosa con fotos, videos y muchas ganas de probar cosas nuevas."),
      botonPrincipal: { texto: "Escribime", accion: { tipo: "whatsapp", mensaje: "Hola, vi tu sitio y quiero contarte una idea." } },
      botonSecundario: { texto: "Conocé mi trabajo", accion: { tipo: "seccion", destino: "sobreMi" } },
      imagen: null,
    },
    {
      tipo: "sobreMi",
      variante: "fotoAlCostado",
      visible: true,
      copete: "Sobre mí",
      titulo: reemplazar("Soy {nombre} y cuento lo que pasa en Formosa con fotos y videos"),
      parrafos: [
        reemplazar(
          "Arranqué grabando las ferias de mi barrio con el celular y hoy trabajo con negocios de toda la provincia. Me gusta mostrar a la gente que hace las cosas, no solo lo que vende.",
        ),
        reemplazar("Si tenés un local, un emprendimiento o un evento y querés que se conozca más allá de tu cuadra, escribime y lo pensamos juntos."),
      ],
      imagen: null,
    },
    {
      tipo: "cifras",
      variante: "franja",
      visible: false,
      titulo: reemplazar("Mi trabajo en números"),
      cifras: [
        { valor: reemplazar("3,2 mil"), etiqueta: reemplazar("personas me siguen en Instagram"), icono: "instagram-logo" },
        { valor: reemplazar("850"), etiqueta: reemplazar("reproducciones por reel, en promedio"), icono: "play" },
        { valor: reemplazar("9"), etiqueta: reemplazar("localidades que ya recorrí"), icono: "map-pin" },
      ],
      nota: reemplazar("Datos del último mes"),
    },
    {
      tipo: "galeria",
      variante: "mosaico",
      visible: false,
      titulo: reemplazar("Por donde anduve este año"),
      fotos: [
        { imagen: null, leyenda: reemplazar("La feria del barrio, un sábado a la mañana") },
        { imagen: null, leyenda: reemplazar("Grabando en un local del centro") },
        { imagen: null, leyenda: null },
      ],
    },
    {
      tipo: "proposito",
      variante: "frase",
      visible: false,
      icono: "sun",
      texto: reemplazar("Que alguien de la capital tenga ganas de ir a Pirané un fin de semana."),
    },
    {
      tipo: "comoTrabajo",
      variante: "pasos",
      visible: false,
      copete: "Cómo trabajo",
      titulo: reemplazar("De la primera charla al video publicado"),
      pasos: [
        { numero: "01", titulo: reemplazar("Hablamos"), descripcion: reemplazar("Me contás qué querés mostrar y a quién le querés llegar.") },
        { numero: "02", titulo: reemplazar("Voy a tu lugar"), descripcion: reemplazar("Grabo con la gente que trabaja ahí, en un horario que no te corte el día.") },
        { numero: "03", titulo: reemplazar("Lo publicamos"), descripcion: reemplazar("Te paso el video para que lo revises y lo subimos el día que elijas.") },
      ],
    },
    {
      tipo: "testimonios",
      variante: "destacadoYLista",
      visible: true,
      titulo: reemplazar("Lo que dicen quienes me contrataron"),
      testimonios: [
        {
          cita: reemplazar("Con el video de la feria de La Paz vendimos los alfajores de toda la semana en dos días."),
          nombre: reemplazar("Mirta O."),
          rol: reemplazar("Dulces del Oeste"),
          destacado: true,
        },
        {
          cita: reemplazar("Grabó un sábado en el vivero y el lunes teníamos pedidos de Clorinda y de El Colorado."),
          nombre: reemplazar("Néstor G."),
          rol: reemplazar("Vivero Las Lomitas"),
          destacado: false,
        },
        {
          cita: reemplazar("Nos explicó todo antes de empezar y cumplió con la fecha que nos había dicho."),
          nombre: reemplazar("Laura P."),
          rol: reemplazar("Heladería del Parque"),
          destacado: false,
        },
      ],
    },
    {
      tipo: "marcas",
      variante: "franja",
      visible: false,
      copete: reemplazar("Negocios con los que ya trabajé"),
      marcas: [reemplazar("Dulces del Oeste"), reemplazar("Vivero Las Lomitas"), reemplazar("Heladería del Parque")],
    },
    {
      tipo: "faq",
      variante: "acordeon",
      visible: false,
      titulo: reemplazar("Lo que más me preguntan"),
      items: [
        {
          pregunta: reemplazar("¿Viajás al interior de la provincia?"),
          respuesta: reemplazar("Sí. Si el lugar queda a más de 100 km de la capital, el traslado se suma al presupuesto."),
        },
        {
          pregunta: reemplazar("¿Cuánto tarda en estar listo un video?"),
          respuesta: reemplazar("Lo grabo en un día y te lo paso para revisar a los cuatro días."),
        },
        {
          pregunta: reemplazar("¿El video queda para mis redes?"),
          respuesta: reemplazar("Sí. Lo publicamos en las dos cuentas y después lo usás como quieras."),
        },
      ],
    },
    {
      tipo: "enlaces",
      variante: "lista",
      visible: false,
      titulo: reemplazar("Mis redes y cómo escribirme"),
      bajada: null,
      enlaces: [
        { texto: "Escribime por WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: "Hola, vi tu sitio y quiero hacerte una consulta." }, destacado: true },
        { texto: "Conocé mi trabajo", icono: "camera", accion: { tipo: "seccion", destino: "sobreMi" }, destacado: false },
      ],
    },
    {
      tipo: "contacto",
      variante: "formulario",
      visible: true,
      titulo: reemplazar("Contame qué tenés en mente"),
      descripcion: reemplazar("Mandame la idea, la fecha que te sirve y dónde queda tu negocio. Te respondo en el día."),
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o correo",
        etiquetaMensaje: "Qué querés contar",
        textoDelBoton: "Enviar mensaje",
      },
      confirmacion: {
        titulo: "Gracias, ya me llegó",
        texto: "Te escribo pronto para ver fechas.",
        textoDelEnlace: "Seguir la charla por WhatsApp",
      },
    },
  ],
};
