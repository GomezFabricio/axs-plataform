import type { Plantilla } from "../plantillas";
import { GRUPOS_DE_FILTROS_DE_PARTIDA, MINIMO_PARA_FILTROS, TEXTOS_DE_PARTIDA_DEL_CATALOGO } from "../productos";
import { TEXTOS_DE_PARTIDA_DE_LA_PORTADA } from "../portada";
import { reemplazar } from "../reemplazar";
import { MOLDE_PERFUMES } from "./molde";
import { PRODUCTOS_DE_EJEMPLO_PERFUMES } from "./productosDeEjemplo";

/**
 * La plantilla del molde de perfumes (diseño del molde de perfumerías, sección 7): con lo que nace un sitio de perfumería. Las 14
 * secciones del molde; visibles las seis de D10, en su orden (portada, destacados, catálogo, promociones, local y contacto), que
 * son los seis lugares con que empieza el molde. Las demás nacen ocultas.
 *
 * Los productos no van en las secciones: el catálogo y las promociones los arma el endpoint con los del cliente, y los destacados
 * nacen vacíos porque los productos de ejemplo (`productosDeEjemplo`) los crea el hook de la plantilla al crear el sitio y
 * recién ahí los destaca (D49). Si el cliente ya tiene productos, no se crea ninguno y los destacados nacen ocultos.
 *
 * Como en la de marca personal, lo que habla del cliente va con `reemplazar` (títulos, bajadas, la dirección, las horas, el mapa,
 * testimonios, respuestas, casas, su WhatsApp y dónde está, lo que dice de él en los buscadores y el pie) y no se publica tal cual.
 * Quedan aceptables los rótulos que sirven igual para cualquier perfumería: los textos de los botones y de la ficha, los
 * mensajes de consulta y de WhatsApp, los días de los horarios, los números y los títulos de los pasos, las preguntas frecuentes
 * (un cliente tiene que poder conservar «¿Cómo se paga?» tal cual, D72; las respuestas sí son suyas), los rótulos del formulario y de su
 * confirmación, los textos de los precios (`promocionHasta` con su `{fecha}`) y lo que es solo el nombre del sitio. Ninguna foto
 * y ningún enlace del pie (D51 del proyecto 4).
 *
 * Los ejemplos se comparan por igualdad (D59 y D60 del proyecto 4): los lugares, las horas y las casas son inventados o poco
 * probables, así un cliente nunca tiene que escribir distinto un dato suyo de verdad (D71). Ningún texto a reemplazar repite uno
 * del sitio de muestra (`contenidoDeAcosta`), que se publica con su generación (M9 del escaneo previo; lo ata un test).
 *
 * `{nombre}` es el nombre del sitio (hasta 30 caracteres) y `{marca}`, la marca (hasta 60): cada texto con un marcador entra en
 * su tope con los dos en su largo máximo (lo prueba `plantilla-de-perfumes.test.ts` del CMS).
 */

const MENSAJE_DE_CONSULTA = "Hola, quiero consultar por {producto} ({presentacion}).";
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: MENSAJE_DE_CONSULTA } as const;
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "Salida", corazon: "Corazón", fondo: "Fondo", cerrar: "Cerrar" } as const;
const PARAJE = "Paraje Laguna Mbiguá";

export const PLANTILLA_PERFUMES: Plantilla = {
  molde: "perfumes",
  ajustes: {
    paleta: MOLDE_PERFUMES.paletas[0]!,
    estiloDeAnimacion: "suave",
    // El WhatsApp que no es de nadie y el paraje inventado de la plantilla de marca personal (D60 del proyecto 4).
    datosDeContacto: {
      whatsapp: reemplazar("5493704000000"),
      ubicacion: reemplazar(`${PARAJE}, Formosa`),
      localidad: reemplazar(PARAJE),
      codigoDePais: "AR",
    },
    seo: {
      titulo: reemplazar("{marca} · Perfumes y decants en Formosa"),
      descripcion: reemplazar("{nombre} vende perfumes en frasco y en decant, con envíos dentro de Formosa."),
      descripcionAlCompartir: null,
      imagen: null,
    },
    cabecera: {
      boton: { texto: "Escribinos", accion: { tipo: "whatsapp", mensaje: "Hola, vi el sitio y quiero consultar por un perfume." } },
      logo: null,
    },
    pie: {
      nombre: "{nombre}",
      descripcion: reemplazar("Perfumes en frasco y en decant, con envíos dentro de la provincia."),
      enlaces: [],
      nota: "Precios y fotos de {nombre}.",
    },
    botonFlotante: { accion: { tipo: "whatsapp", mensaje: "Hola, te escribo desde el sitio." } },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
  },
  secciones: [
    {
      tipo: "portada",
      variante: "fotoCompleta",
      visible: true,
      copete: reemplazar(`Perfumería de ${PARAJE}`),
      titulo: reemplazar("Tu próximo perfume está en {nombre}"),
      bajada: reemplazar("Importados, de autor y nacionales. Probalos en el local o pedí un decant por WhatsApp."),
      botonPrincipal: { texto: "Escribinos", accion: { tipo: "whatsapp", mensaje: "Hola, quiero consultar por un perfume." } },
      botonSecundario: { texto: "Ver el catálogo", accion: { tipo: "seccion", destino: "catalogo" } },
      imagen: null,
      enfasis: null,
      giro: null,
      textos: TEXTOS_DE_PARTIDA_DE_LA_PORTADA,
    },
    {
      tipo: "destacados",
      variante: "protagonista",
      visible: true,
      titulo: reemplazar("Los que más se llevan este mes"),
      bajada: reemplazar("Los elegimos entre los que más salen del mostrador."),
      ...CONSULTA,
      textos: TEXTOS_DE_LA_FICHA,
      productos: [],
    },
    {
      tipo: "catalogo",
      variante: "grilla",
      visible: true,
      titulo: reemplazar("Todos los perfumes del local"),
      bajada: reemplazar("Frascos enteros y decants de 5 y 10 ml, con el precio de cada uno."),
      mostrarFiltros: true,
      gruposDeFiltros: [...GRUPOS_DE_FILTROS_DE_PARTIDA],
      minimoParaFiltros: MINIMO_PARA_FILTROS,
      ...CONSULTA,
      textos: { todos: "Todos", verMas: "Ver más", sinResultados: "Ninguno con ese filtro.", ...TEXTOS_DE_LA_FICHA, ...TEXTOS_DE_PARTIDA_DEL_CATALOGO },
      ayuda: null,
      productos: [],
    },
    {
      tipo: "promociones",
      variante: "precios",
      visible: true,
      titulo: reemplazar("Precios especiales de esta semana"),
      bajada: reemplazar("Pagando en efectivo o por transferencia, mientras haya stock."),
      ...CONSULTA,
      textos: { consultar: "Consultar" },
      productos: [],
    },
    {
      tipo: "local",
      variante: "fotoYDatos",
      visible: true,
      titulo: reemplazar("Vení a oler los perfumes al local"),
      direccion: reemplazar(`${PARAJE}, local 3`),
      referencia: reemplazar("Frente a la cancha del paraje"),
      // Los días sirven para cualquiera; las horas son del cliente y van con minutos poco comunes, para que las de verdad no
      // coincidan por casualidad (D71).
      horarios: [
        { dias: "Lunes a viernes", horas: reemplazar("8:45 a 12:15 y 16:45 a 20:15") },
        { dias: "Sábados", horas: reemplazar("9:15 a 12:45") },
      ],
      boton: {
        texto: "Cómo llegar",
        accion: { tipo: "enlace", url: reemplazar("https://www.google.com/maps/search/?api=1&query=Paraje+Laguna+Mbigua+Formosa") },
      },
      imagen: null,
    },
    {
      tipo: "contacto",
      variante: "formulario",
      visible: true,
      titulo: reemplazar("Preguntanos por el perfume que buscás"),
      descripcion: reemplazar("Contanos cuál usás o cuál te regalaron, y te decimos si lo tenemos o cuál se le parece."),
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o correo",
        etiquetaMensaje: "Qué perfume buscás",
        textoDelBoton: "Enviar",
      },
      confirmacion: {
        titulo: "Gracias, ya nos llegó",
        texto: "Te contestamos en el horario del local.",
        textoDelEnlace: "Escribinos por WhatsApp",
      },
    },
    {
      tipo: "sobreMi",
      variante: "fotoAlCostado",
      visible: false,
      copete: "Quiénes somos",
      titulo: reemplazar("{nombre}, una perfumería para probar sin apuro"),
      parrafos: [
        reemplazar("Empezamos vendiendo decants a vecinos y conocidos, y hoy tenemos un local con más de ochenta perfumes para probar."),
        reemplazar("Probá los que quieras y llevate el que te quede bien. Si no te decidís, te armamos un decant."),
      ],
      imagen: null,
    },
    {
      tipo: "galeria",
      variante: "mosaico",
      visible: false,
      titulo: reemplazar("Así es el local por dentro"),
      fotos: [
        { imagen: null, leyenda: reemplazar("El mostrador con los probadores") },
        { imagen: null, leyenda: reemplazar("Los frascos de la vidriera") },
        { imagen: null, leyenda: null },
      ],
    },
    {
      tipo: "testimonios",
      variante: "destacadoYLista",
      visible: false,
      titulo: reemplazar("Lo que dicen quienes ya compraron"),
      testimonios: [
        {
          cita: reemplazar("Fui a buscar uno para mi hermana y me hicieron probar cuatro antes de elegir. Acertamos."),
          nombre: reemplazar("Marta L."),
          rol: reemplazar("Vino por un regalo"),
          destacado: true,
        },
        {
          cita: reemplazar("Pido un decant distinto cada mes y siempre me lo tienen listo el mismo día."),
          nombre: reemplazar("Julio S."),
          rol: reemplazar("Compra decants"),
          destacado: false,
        },
        {
          cita: reemplazar("Me explicaron la diferencia entre los dos que dudaba sin apurarme."),
          nombre: reemplazar("Brenda V."),
          rol: reemplazar("Primera compra"),
          destacado: false,
        },
      ],
    },
    {
      tipo: "comoTrabajo",
      variante: "pasos",
      visible: false,
      copete: "Cómo comprar",
      titulo: reemplazar("Probar, elegir y llevar"),
      pasos: [
        { numero: "01", titulo: "Probalo", descripcion: reemplazar("Pasá por el local o pedí un decant para usarlo unos días.") },
        { numero: "02", titulo: "Elegí el tamaño", descripcion: reemplazar("Frasco entero o decant, según cuánto lo vayas a usar.") },
        { numero: "03", titulo: "Retiralo o te lo mandamos", descripcion: reemplazar("Lo retirás en el local o te lo enviamos dentro de la provincia.") },
      ],
    },
    {
      tipo: "marcas",
      variante: "franja",
      visible: false,
      copete: reemplazar("Las casas que vendemos"),
      marcas: [reemplazar("Taller Ñandutí"), reemplazar("Destilería Pindó")],
    },
    {
      tipo: "proposito",
      variante: "frase",
      visible: false,
      icono: "sparkle",
      texto: reemplazar("Que cada persona salga del local con un perfume que le quede bien."),
    },
    {
      tipo: "faq",
      variante: "acordeon",
      visible: false,
      titulo: reemplazar("Preguntas de antes de comprar"),
      items: [
        {
          pregunta: "¿Puedo probar un perfume antes de comprarlo?",
          respuesta: reemplazar("Sí. En el local tenés probadores de todos, y de muchos vendemos decants de 5 y 10 ml."),
        },
        {
          pregunta: "¿Mandan a otras localidades de la provincia?",
          respuesta: reemplazar("Sí, dentro de la provincia. El costo depende de la localidad."),
        },
        {
          pregunta: "¿Cómo se paga?",
          respuesta: reemplazar("En efectivo, por transferencia o con tarjeta en el local."),
        },
      ],
    },
    {
      tipo: "enlaces",
      variante: "lista",
      visible: false,
      titulo: reemplazar("Cómo encontrarnos"),
      bajada: null,
      imagen: null,
      enlaces: [
        { texto: "Escribinos por WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: "Hola, quiero consultar por un perfume." }, destacado: true },
        { texto: "Ver el catálogo", icono: "storefront", accion: { tipo: "seccion", destino: "catalogo" }, destacado: false },
      ],
    },
  ],
  productosDeEjemplo: PRODUCTOS_DE_EJEMPLO_PERFUMES,
};
