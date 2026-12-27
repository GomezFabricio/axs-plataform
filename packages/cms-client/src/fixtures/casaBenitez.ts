import type { ContenidoDeSitio, Medio, Producto } from "../tipos";
import { GRUPOS_DE_FILTROS_DE_PARTIDA, MINIMO_PARA_FILTROS, TEXTOS_DE_LAS_FOTOS_DE_PARTIDA } from "../catalogo/productos";
import { seccionesDeMuestraDePerfumes } from "./perfumes";

/**
 * El contenido de Casa Benítez, la demo a medida de una perfumería (diseño del molde de perfumerías, sección 11): una perfumería
 * inventada del centro de Formosa, con las dos secciones de lujo y las de catálogo que le sirven a una tienda. Lo carga
 * `apps/cms/src/seed/casaBenitez.ts` (primero los productos, después el sitio, como Perfumería Acosta, D42) y lo dibujan los tests
 * del sitio (`sites/perfumerias/casa-benitez`).
 *
 * - **Muestra cada tipo del molde**, en el orden del molde: es la demo de lo que se vende. La portada va primera y el producto
 *   estrella nunca queda pegado a ella: entre los dos van la pasarela y el catálogo (D67).
 * - **Dice que es una demo** (diseño, sección 11): la nota del pie, un WhatsApp que no es de nadie (a confirmar el de Axs), la
 *   dirección «Centro de Formosa» sin número y el mapa de la plaza San Martín.
 * - **Los productos son los 18 de demostración**, armados como en la muestra de perfumes: la carga los crea en la colección del
 *   cliente y el endpoint los arma. La pasarela lleva los cinco de la sección 11 y el producto estrella, Lapacho, con las claves de
 *   `MATERIAL_DE_LUJO_CASA_BENITEZ`.
 *
 * Las fotos son las del muestrario de la aplicación genérica (`/muestrario/foto-<n>.png`), como las de Acosta: el material real lo
 * trae la tarea 14. Los textos siguen las reglas anti-IA: voseo, lugares de Formosa, sin raya larga.
 */

const MUESTRA = seccionesDeMuestraDePerfumes;
const TODOS = MUESTRA.catalogo.productos;

function porNombre(nombre: string): Producto {
  const producto = TODOS.find((candidato) => candidato.nombre === nombre);
  if (!producto) throw new Error(`No hay un producto de demostración llamado ${nombre}`);
  return producto;
}

function foto(numero: number, textoAlternativo: string): Medio {
  return { url: `/muestrario/foto-${numero}.png`, textoAlternativo };
}

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;
const MENSAJE_DE_CONSULTA = "Hola, ¿tienen {producto} en {presentacion}?";
const MAPA = "https://www.google.com/maps/search/?api=1&query=Plaza+San+Martin+Formosa";

export const contenidoDeCasaBenitez: ContenidoDeSitio = {
  slug: "casa-benitez",
  ajustes: {
    nombre: "Casa Benítez",
    molde: "casaBenitez",
    paleta: "casaBenitezPiedra",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // Ni el de las plantillas (`5493704000000`) ni el de Rocío ni el de Acosta: a confirmar el de Axs.
    datosDeContacto: { whatsapp: "5493704000003", ubicacion: "Centro de Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Casa Benítez · Perfumería en el centro de Formosa",
      descripcion: "Perfumes árabes, de autor y de Pirané para probar en el mostrador o en decant. En el centro de Formosa.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Escribinos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Casa Benítez",
      descripcion: "Perfumería del centro de Formosa. Cuatro casas, dieciocho perfumes y un mostrador para probarlos sin apuro.",
      enlaces: [],
      nota: "Sitio de demostración de Axs. Casa Benítez es una perfumería inventada.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    textosDeFotos: { ...TEXTOS_DE_LAS_FOTOS_DE_PARTIDA },
  },
  secciones: [
    {
      id: "portada",
      tipo: "portada",
      variante: "fotoCompleta",
      copete: "Perfumería en el centro de Formosa",
      titulo: "Cada frasco, primero en tu piel",
      bajada: "Árabes, de autor y de Pirané. Probalos en el mostrador o llevate un decant antes de decidir.",
      botonPrincipal: { texto: "Pedir un decant", accion: WHATSAPP },
      botonSecundario: { texto: "Ver el catálogo", accion: { tipo: "seccion", destino: "catalogo" } },
      imagen: foto(2, "Mostrador de Casa Benítez con frascos de vidrio iluminados de costado"),
    },
    {
      id: "pasarela",
      tipo: "pasarelaDeProductos",
      variante: "escenario",
      titulo: "Cinco para oler en persona",
      nota: null,
      diapositivas: [
        { producto: porNombre("Ámbar Zarqa"), material: "ambar-zarqa" },
        { producto: porNombre("Midad Noir"), material: "midad-noir" },
        { producto: porNombre("Patio de Azahar"), material: "patio-de-azahar" },
        { producto: porNombre("Lapacho"), material: "lapacho" },
        { producto: porNombre("Monte Adentro"), material: "monte-adentro" },
      ],
      accion: WHATSAPP,
      mensajeDeConsulta: MENSAJE_DE_CONSULTA,
      textos: { consultar: "Consultar", anterior: "Ver el anterior", siguiente: "Ver el siguiente" },
    },
    {
      id: "catalogo",
      tipo: "catalogo",
      variante: "grilla",
      titulo: "El catálogo de la casa",
      bajada: "Dieciocho perfumes de cuatro casas, en frasco y en decant.",
      mostrarFiltros: true,
      gruposDeFiltros: [...GRUPOS_DE_FILTROS_DE_PARTIDA],
      minimoParaFiltros: MINIMO_PARA_FILTROS,
      accion: WHATSAPP,
      mensajeDeConsulta: MENSAJE_DE_CONSULTA,
      textos: { ...MUESTRA.catalogo.textos },
      productos: TODOS,
    },
    {
      id: "estrella",
      tipo: "productoEstrella",
      variante: "secuencia",
      titulo: "Lapacho, la flor de agosto en un frasco",
      producto: porNombre("Lapacho"),
      material: "lapacho-secuencia",
      momentos: [
        { titulo: "Salida de pimienta rosa", texto: "Lo primero que se siente al abrir el frasco, seco y apenas picante." },
        { titulo: "Corazón de flor de lapacho", texto: "La flor rosada que cubre Pirané en agosto, con un poco de peonía." },
        { titulo: "Fondo de madera y ámbar", texto: "Queda en la piel hasta la noche, tibio y apenas dulce." },
      ],
      boton: { texto: "Consultar por Lapacho", accion: { tipo: "whatsapp", mensaje: "Hola, quería consultar por Lapacho." } },
    },
    {
      id: "promociones",
      tipo: "promociones",
      variante: "precios",
      titulo: "Promociones de este mes",
      bajada: "Precio de contado, hasta agotar el stock de cada uno.",
      accion: WHATSAPP,
      mensajeDeConsulta: MENSAJE_DE_CONSULTA,
      textos: { consultar: "Consultar" },
      productos: MUESTRA.promociones.productos,
    },
    {
      id: "local",
      tipo: "local",
      variante: "fotoYDatos",
      titulo: "El mostrador",
      direccion: "Centro de Formosa",
      referencia: "Frente a la plaza San Martín",
      horarios: [
        { dias: "Lunes a viernes", horas: "9 a 12:30 y 17:30 a 21" },
        { dias: "Sábados", horas: "9:30 a 13" },
      ],
      boton: { texto: "Cómo llegar", accion: { tipo: "enlace", url: MAPA } },
      imagen: foto(3, "Mostrador de madera con probadores destapados y tiras de papel para oler"),
    },
    {
      id: "sobreMi",
      tipo: "sobreMi",
      variante: "fotoAlCostado",
      copete: "La casa",
      titulo: "Tres generaciones oliendo perfumes en la misma esquina",
      parrafos: [
        "Teresa Benítez abrió el mostrador en 1987 con perfumes que traía de Asunción. Hoy lo atienden su hija Marta y su nieto Joaquín.",
        "Trabajamos con cuatro casas y probamos cada perfume en la piel antes de sumarlo. Si no nos convence a los tres, no entra.",
      ],
      imagen: foto(1, "Estante de la perfumería con frascos ordenados por casa"),
    },
    {
      id: "testimonios",
      tipo: "testimonios",
      variante: "destacadoYLista",
      titulo: "Lo que cuentan en el mostrador",
      testimonios: [
        {
          cita: "Fui a buscar uno para el casamiento de mi hermana y Marta me hizo oler cuatro antes de elegir. Volví por el Lapacho al mes.",
          nombre: "Silvina G.",
          rol: "Contadora, barrio San Pedro",
          destacado: true,
        },
        { cita: "El decant de Midad Noir me duró seis semanas. Ahora ya sé cuál comprar.", nombre: "Hernán V.", rol: "Compra en el local", destacado: false },
        { cita: "Me mandaron tres decants a El Colorado bien envueltos y con una nota escrita a mano.", nombre: "Noelia P.", rol: "Pide desde El Colorado", destacado: false },
      ],
    },
    {
      id: "marcas",
      tipo: "marcas",
      variante: "franja",
      copete: "Casas que trabajamos",
      marcas: ["Dar Al Rimal", "Velarde", "Atelier Pirané", "Nordeste"],
    },
    {
      id: "faq",
      tipo: "faq",
      variante: "acordeon",
      titulo: "Antes de venir",
      items: [
        { pregunta: "¿Puedo probar sin comprar?", respuesta: "Sí. El mostrador es para eso: probás en la piel, te vas a dar una vuelta y volvés si te gustó." },
        { pregunta: "¿Qué es un decant?", respuesta: "Es el mismo perfume del frasco, en un atomizador de 5 o 10 ml. Sirve para usarlo unas semanas antes de decidir." },
        { pregunta: "¿Mandan al interior?", respuesta: "Mandamos por encomienda a Clorinda, El Colorado y Pirané. Para otras localidades, escribinos." },
      ],
    },
    {
      id: "contacto",
      tipo: "contacto",
      variante: "formulario",
      titulo: "Contanos qué perfume buscás",
      descripcion: "Decinos qué usás hoy o qué te gusta oler, y te apartamos dos o tres para que pruebes en el mostrador.",
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o correo",
        etiquetaMensaje: "Qué estás buscando",
        textoDelBoton: "Enviar la consulta",
      },
      confirmacion: {
        titulo: "Recibimos tu consulta",
        texto: "Te respondemos hoy, en el horario del mostrador.",
        textoDelEnlace: "Seguir por WhatsApp",
      },
    },
  ],
};
