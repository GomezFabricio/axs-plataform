import type { Plantilla } from "../plantillas";
import { MINIMO_PARA_FILTROS } from "../productos";
import { vocabularioDeProducto } from "../moldes";
import { TEXTOS_DE_PARTIDA_DE_LA_PORTADA } from "../portada";
import { reemplazar } from "../reemplazar";
import { MOLDE_COMERCIOS } from "./molde";
import { PRODUCTOS_DE_EJEMPLO_COMERCIOS } from "./productosDeEjemplo";

/**
 * La plantilla del molde de comercios (diseño del molde de comercios, 5.3 y 5.4): con lo que nace el sitio de un negocio que muestra
 * productos o servicios con precio y cierra por WhatsApp. Las 14 secciones del molde, como la de perfumes, con textos de tienda de ropa
 * y calzado de Formosa (DP8); visibles las seis de siempre, en su orden (portada, destacados, catálogo, promociones, local y
 * contacto), y las demás ocultas. Los productos no van en las secciones: el catálogo y las promociones los arma el endpoint con los del
 * cliente y los destacados nacen vacíos, porque los seis productos de ejemplo (`productosDeEjemplo`) los crea el hook de la plantilla
 * al crear el sitio y recién ahí los destaca.
 *
 * **Ni una palabra de perfume, y nada queda librado al valor de partida.** Un catálogo armado en el servidor sin espacio de cliente (el
 * alta, la plantilla) no conoce el molde y nace con lo de perfumes (`vocabularioDeProducto(undefined)`): por eso la plantilla escribe
 * ella misma los grupos de filtros y cada texto del catálogo, los destacados y las promociones. Los que solo usan datos de perfume
 * (las capas de la ficha, la botella, la prueba, la pirámide) van vacíos, que es lo que manda el contrato en este molde (DP3), y el
 * resto sale de `vocabularioDeProducto("comercios")`.
 *
 * Como en las otras plantillas, lo que habla del cliente va con `reemplazar` y no se publica tal cual; quedan aceptables los rótulos
 * que sirven igual para cualquier comercio. Ninguna foto y ningún enlace del pie. Los ejemplos se comparan por igualdad: los lugares,
 * las horas y las marcas son inventados o poco probables. Ningún texto a reemplazar repite uno del sitio de muestra
 * (`contenidoDeCostanera`; lo ata un test).
 *
 * `{nombre}` es el nombre del sitio (hasta 30 caracteres) y `{marca}`, la marca (hasta 60): cada texto con un marcador entra en su
 * tope con los dos en su largo máximo (lo prueba `plantilla-de-comercios.test.ts` del CMS).
 */

const MENSAJE_DE_CONSULTA = "Hola, quiero consultar por {producto} ({presentacion}).";
const MENSAJE_DEL_SITIO = "Hola, vi el sitio y quiero hacer una consulta.";
const CONSULTA = { accion: { tipo: "whatsapp", mensaje: null }, mensajeDeConsulta: MENSAJE_DE_CONSULTA } as const;
/** Los textos de la ficha: sin las tres capas de la pirámide, que son de perfume y nacen vacías. */
const TEXTOS_DE_LA_FICHA = { consultar: "Consultar", salida: "", corazon: "", fondo: "", cerrar: "Cerrar" } as const;
const PARAJE = "Paraje Laguna Mbiguá";

export const PLANTILLA_COMERCIOS: Plantilla = {
  molde: "comercios",
  ajustes: {
    paleta: MOLDE_COMERCIOS.paletas[0]!,
    estiloDeAnimacion: "suave",
    // El WhatsApp que no es de nadie y el paraje inventado de las otras plantillas (D60 del proyecto 4).
    datosDeContacto: {
      whatsapp: reemplazar("5493704000000"),
      ubicacion: reemplazar(`${PARAJE}, Formosa`),
      localidad: reemplazar(PARAJE),
      codigoDePais: "AR",
    },
    seo: {
      titulo: reemplazar("{marca} · Ropa, calzado y accesorios en Formosa"),
      descripcion: reemplazar("{nombre} vende ropa, calzado y accesorios en Formosa, con envíos dentro de la provincia."),
      descripcionAlCompartir: null,
      imagen: null,
    },
    cabecera: {
      boton: { texto: "Escribinos", accion: { tipo: "whatsapp", mensaje: MENSAJE_DEL_SITIO } },
      logo: null,
    },
    pie: {
      nombre: "{nombre}",
      descripcion: reemplazar("Ropa, calzado y accesorios, con envíos dentro de la provincia."),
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
      copete: reemplazar(`Tienda de ${PARAJE}`),
      titulo: reemplazar("Ropa y calzado en {nombre}"),
      bajada: reemplazar("Remeras, camisas, pantalones, calzado y accesorios. Mirá los talles y escribinos para reservar el tuyo."),
      botonPrincipal: { texto: "Escribinos", accion: { tipo: "whatsapp", mensaje: MENSAJE_DEL_SITIO } },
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
      titulo: reemplazar("Lo que más se lleva este mes"),
      bajada: reemplazar("Los elegimos entre los que más salen del mostrador."),
      ...CONSULTA,
      textos: TEXTOS_DE_LA_FICHA,
      productos: [],
    },
    {
      tipo: "catalogo",
      variante: "grilla",
      visible: true,
      titulo: reemplazar("Todo lo que hay en la tienda"),
      bajada: reemplazar("Ropa, calzado y accesorios, con el talle y el precio de cada uno."),
      mostrarFiltros: true,
      gruposDeFiltros: [...vocabularioDeProducto("comercios").gruposDeFiltrosDePartida],
      minimoParaFiltros: MINIMO_PARA_FILTROS,
      ...CONSULTA,
      textos: {
        todos: "Todos",
        verMas: "Ver más",
        sinResultados: "Ninguno con ese filtro.",
        ...TEXTOS_DE_LA_FICHA,
        ...vocabularioDeProducto("comercios").textosDePartidaDelCatalogo,
      },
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
      titulo: reemplazar("Pasá a probarte lo que te guste"),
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
      titulo: reemplazar("Preguntanos por lo que buscás"),
      descripcion: reemplazar("Contanos qué prenda o qué talle buscás, y te decimos si lo tenemos o qué otra opción hay."),
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o correo",
        etiquetaMensaje: "Qué estás buscando",
        textoDelBoton: "Enviar",
      },
      confirmacion: {
        titulo: "Gracias, ya nos llegó",
        texto: "Te contestamos en el horario de la tienda.",
        textoDelEnlace: "Escribinos por WhatsApp",
      },
    },
    {
      tipo: "sobreMi",
      variante: "fotoAlCostado",
      visible: false,
      copete: "Quiénes somos",
      titulo: reemplazar("{nombre}, una tienda para probarse sin apuro"),
      parrafos: [
        reemplazar("Empezamos con un puesto de remeras en la feria y hoy tenemos un local con ropa y calzado para toda la familia."),
        reemplazar("Probate lo que quieras y llevate lo que te quede bien. Si no está tu talle, te lo pedimos."),
      ],
      imagen: null,
    },
    {
      tipo: "galeria",
      variante: "mosaico",
      visible: false,
      titulo: reemplazar("Así es la tienda por dentro"),
      fotos: [
        { imagen: null, leyenda: reemplazar("Las perchas con lo nuevo de la semana") },
        { imagen: null, leyenda: reemplazar("La pared del calzado") },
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
          cita: reemplazar("Fui a buscar una camisa y me trajeron tres talles para probar sin que se lo pidiera. Salí con la que me quedaba."),
          nombre: reemplazar("Marta L."),
          rol: reemplazar("Vino por un regalo"),
          destacado: true,
        },
        {
          cita: reemplazar("Les pregunté por WhatsApp si tenían mi número de zapatilla y me contestaron en diez minutos."),
          nombre: reemplazar("Julio S."),
          rol: reemplazar("Compra calzado"),
          destacado: false,
        },
        {
          cita: reemplazar("Me cambiaron el talle sin vueltas, con el ticket y nada más."),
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
      titulo: reemplazar("Elegir, probar y llevar"),
      pasos: [
        { numero: "01", titulo: "Elegí", descripcion: reemplazar("Mirá el catálogo o pasá por la tienda y decinos qué buscás.") },
        { numero: "02", titulo: "Confirmá el talle", descripcion: reemplazar("Escribinos por WhatsApp y te decimos si tenemos tu talle y tu color.") },
        { numero: "03", titulo: "Retiralo o te lo mandamos", descripcion: reemplazar("Lo retirás en la tienda o te lo enviamos dentro de la provincia.") },
      ],
    },
    {
      tipo: "marcas",
      variante: "franja",
      visible: false,
      copete: reemplazar("Las marcas que vendemos"),
      marcas: [reemplazar("Taller Guaicurú"), reemplazar("Paso Formoseño")],
    },
    {
      tipo: "proposito",
      variante: "frase",
      visible: false,
      icono: "sparkle",
      texto: reemplazar("Que cada persona salga de la tienda con ropa que le quede bien y que le dure."),
    },
    {
      tipo: "faq",
      variante: "acordeon",
      visible: false,
      titulo: reemplazar("Preguntas de antes de comprar"),
      items: [
        {
          pregunta: "¿Puedo cambiar un talle?",
          respuesta: reemplazar("Sí, dentro de los siete días y con la etiqueta puesta. Escribinos y lo coordinamos."),
        },
        {
          pregunta: "¿Mandan a otras localidades de la provincia?",
          respuesta: reemplazar("Sí, dentro de la provincia. El costo depende de la localidad."),
        },
        {
          pregunta: "¿Cómo se paga?",
          respuesta: reemplazar("En efectivo, por transferencia o con tarjeta en la tienda."),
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
        { texto: "Escribinos por WhatsApp", icono: "whatsapp-logo", accion: { tipo: "whatsapp", mensaje: MENSAJE_DEL_SITIO }, destacado: true },
        { texto: "Ver el catálogo", icono: "storefront", accion: { tipo: "seccion", destino: "catalogo" }, destacado: false },
      ],
    },
  ],
  productosDeEjemplo: PRODUCTOS_DE_EJEMPLO_COMERCIOS,
};
