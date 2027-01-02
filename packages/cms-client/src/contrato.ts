import { z } from "zod";
import {
  ItemFaqSchema,
  MedioOSiluetaSchema,
  MedioSchema,
  PasoTrabajoSchema,
  TestimonioSchema,
} from "./esquemas";
import {
  AccionEnlaceSchema,
  AccionSchema,
  AccionWhatsappSchema,
  BotonSchema,
  ClaveEstiloSchema,
  ClaveMoldeSchema,
  ClavePaletaSchema,
  EnlaceSchema,
  IconoSchema,
  PrecioSchema,
  RedSchema,
  UrlHttpsSchema,
} from "./catalogo/esquemas";
import { VARIANTES } from "./catalogo/claves";
import { ETIQUETAS_DE_LOS_FILTROS, GRUPOS_DE_FILTROS, MAXIMO_DE_GRUPOS_DE_FILTROS } from "./catalogo/productos";
import { ProductoSchema } from "./catalogo/producto";
import {
  SeccionDeAxsAMedidaSchema,
  SeccionDeAxsCierreSchema,
  SeccionDeAxsLegalesSchema,
  SeccionDeAxsLujoSchema,
  SeccionDeAxsPanelSchema,
  SeccionDeAxsPlanesSchema,
  SeccionDeAxsPortadaSchema,
  SeccionDeAxsRubrosSchema,
} from "./catalogo/axs/esquemas";
import {
  SeccionDeDecantsComoPedirSchema,
  SeccionDeDecantsCombosSchema,
  SeccionDeDecantsQueEsSchema,
} from "./catalogo/decants/esquemas";

/** El producto armado vive en su módulo (lo usan las exclusivas de decants); acá se vuelve a exportar. */
export { ProductoSchema };
import {
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaReelsSchema,
} from "./catalogo/sabrina/esquemas";

/**
 * El contrato de sitios: lo que el CMS sirve en `GET /api/sitios/<slug>/contenido` y lo que un
 * sitio lee. Una lista ordenada de secciones (solo las visibles) con su variante, más los ajustes
 * del sitio. Los tipos se infieren de acá (ver `tipos.ts`). El cliente valida la respuesta contra
 * estos esquemas en el borde, así una variante desconocida falla ahí y no en pantalla.
 */

export const SeccionDeFaqSchema = z.object({
  id: z.string(),
  tipo: z.literal("faq"),
  variante: z.enum(VARIANTES.faq),
  titulo: z.string(),
  items: z.array(ItemFaqSchema),
});

export const SeccionDeTestimoniosSchema = z.object({
  id: z.string(),
  tipo: z.literal("testimonios"),
  variante: z.enum(VARIANTES.testimonios),
  titulo: z.string(),
  testimonios: z.array(TestimonioSchema),
});

export const SeccionDeSobreMiSchema = z.object({
  id: z.string(),
  tipo: z.literal("sobreMi"),
  variante: z.enum(VARIANTES.sobreMi),
  copete: z.string(),
  titulo: z.string(),
  parrafos: z.array(z.string()),
  imagen: MedioOSiluetaSchema,
});

/** El formulario siempre abre el WhatsApp del sitio (DP5): por eso no lleva acción propia. */
export const SeccionDeContactoSchema = z.object({
  id: z.string(),
  tipo: z.literal("contacto"),
  variante: z.enum(VARIANTES.contacto),
  titulo: z.string(),
  descripcion: z.string(),
  formulario: z.object({
    etiquetaNombre: z.string(),
    etiquetaContacto: z.string(),
    etiquetaMensaje: z.string(),
    textoDelBoton: z.string(),
  }),
  confirmacion: z.object({
    titulo: z.string(),
    texto: z.string(),
    textoDelEnlace: z.string(),
  }),
});

export const SeccionDeMarcasSchema = z.object({
  id: z.string(),
  tipo: z.literal("marcas"),
  variante: z.enum(VARIANTES.marcas),
  copete: z.string(),
  marcas: z.array(z.string()),
});

export const SeccionDeComoTrabajoSchema = z.object({
  id: z.string(),
  tipo: z.literal("comoTrabajo"),
  variante: z.enum(VARIANTES.comoTrabajo),
  copete: z.string(),
  titulo: z.string(),
  pasos: z.array(PasoTrabajoSchema),
});

export const SeccionDePropositoSchema = z.object({
  id: z.string(),
  tipo: z.literal("proposito"),
  variante: z.enum(VARIANTES.proposito),
  icono: IconoSchema,
  texto: z.string(),
});

/*
 * Las seis secciones de catálogo del molde de marca personal (diseño, sección 8). Sus fotos son `MedioOSiluetaSchema`:
 * en la vista previa, una foto que falta llega nula y el sitio dibuja su silueta.
 */

/**
 * La portada genérica: quién es y qué hace, con un botón. La de Sabrina sigue siendo `sabrinaHero`. Con la variante `giro` (de lujo,
 * solo en un sitio a medida: arma Axs) lleva un video en giro de un producto. Las tres claves nuevas llegan siempre: el `enfasis` es
 * una parte del título (se dibuja en itálica), el `giro` es nulo salvo que la variante sea `giro` y su producto pueda salir, y los
 * `textos` son los de los controles.
 */
export const SeccionDePortadaSchema = z.object({
  id: z.string(),
  tipo: z.literal("portada"),
  variante: z.enum(VARIANTES.portada),
  copete: z.string().nullable(),
  titulo: z.string(),
  enfasis: z.string().nullable(),
  bajada: z.string(),
  botonPrincipal: BotonSchema,
  botonSecundario: BotonSchema.nullable(),
  imagen: MedioOSiluetaSchema,
  giro: z.object({ producto: ProductoSchema, material: z.string() }).nullable(),
  textos: z.object({ pausar: z.string(), seguir: z.string(), verElGiro: z.string() }),
});

export const FotoDeGaleriaSchema = z.object({ imagen: MedioOSiluetaSchema, leyenda: z.string().nullable() });

/** Su mundo en fotos, con una leyenda opcional debajo de cada una. */
export const SeccionDeGaleriaSchema = z.object({
  id: z.string(),
  tipo: z.literal("galeria"),
  variante: z.enum(VARIANTES.galeria),
  titulo: z.string().nullable(),
  fotos: z.array(FotoDeGaleriaSchema),
});

export const EnlaceDeEnlacesSchema = z.object({ texto: z.string(), icono: IconoSchema, accion: AccionSchema, destacado: z.boolean() });

/** El destino del «link en la bio»: sus redes, su tienda, su último video. A lo sumo uno destacado. */
export const SeccionDeEnlacesSchema = z.object({
  id: z.string(),
  tipo: z.literal("enlaces"),
  variante: z.enum(VARIANTES.enlaces),
  titulo: z.string().nullable(),
  bajada: z.string().nullable(),
  /** La foto de la variante `conFoto`; nula en las demás. En la vista previa, nula también si falta (silueta). */
  imagen: MedioOSiluetaSchema,
  enlaces: z.array(EnlaceDeEnlacesSchema),
});

/** Una cifra se escribe como la dice el creador («12,8 mil»): es texto, no número. */
export const CifraSchema = z.object({ valor: z.string(), etiqueta: z.string(), icono: IconoSchema.nullable() });

/** Los números que una marca pregunta antes de contratar. */
export const SeccionDeCifrasSchema = z.object({
  id: z.string(),
  tipo: z.literal("cifras"),
  variante: z.enum(VARIANTES.cifras),
  titulo: z.string().nullable(),
  cifras: z.array(CifraSchema),
  nota: z.string().nullable(),
});

export const PropuestaSchema = z.object({
  nombre: z.string(),
  descripcion: z.string(),
  incluye: z.array(z.string()),
  precio: PrecioSchema.nullable(),
  destacada: z.boolean(),
  boton: BotonSchema.nullable(),
});

/** Qué le ofrece a una marca y, si quiere, cuánto cuesta. El pack de Sabrina sigue siendo su exclusiva. */
export const SeccionDePropuestasSchema = z.object({
  id: z.string(),
  tipo: z.literal("propuestas"),
  variante: z.enum(VARIANTES.propuestas),
  titulo: z.string(),
  bajada: z.string().nullable(),
  propuestas: z.array(PropuestaSchema),
});

/** Una publicación destacada: su portada, su título y la red donde se ve. Lleva a la publicación, no la reproduce. */
export const PiezaDeContenidoSchema = z.object({ portada: MedioOSiluetaSchema, titulo: z.string(), red: RedSchema, accion: AccionEnlaceSchema });

export const SeccionDeContenidosSchema = z.object({
  id: z.string(),
  tipo: z.literal("contenidos"),
  variante: z.enum(VARIANTES.contenidos),
  titulo: z.string(),
  bajada: z.string().nullable(),
  piezas: z.array(PiezaDeContenidoSchema),
});

/*
 * Las cuatro secciones de productos del molde de perfumes (diseño del molde de perfumerías, secciones 6 y 9). Los productos
 * llegan ya armados por el CMS: solo los activos del cliente del sitio, en el orden del panel, y en lo publicado sin los de
 * ejemplo ni los que no tienen foto. Cada precio trae la promoción solo si está vigente. Ningún componente escribe un texto:
 * los de los controles vienen en `textos` (D50).
 */

/** Los textos de la ficha de un producto: el botón de consulta, los rótulos de las notas y el de cerrarla. */
const TEXTOS_DE_LA_FICHA = {
  consultar: z.string(),
  salida: z.string(),
  corazon: z.string(),
  fondo: z.string(),
  cerrar: z.string(),
};

/**
 * Todos los productos activos del cliente. `mensajeDeConsulta` lleva `{producto}`, `{casa}` (o `{marca}`) y `{presentacion}`: con la acción de
 * WhatsApp, es el mensaje que abre el chat de cada presentación. `gruposDeFiltros` son los filtros que ofrece, en el orden en que
 * se ven (de uno a tres), y `minimoParaFiltros`, desde cuántos productos los ofrece: lo decide el molde del sitio, y el componente
 * no lo conoce. La opción de ocultar las presentaciones sin precio no viaja: la aplica el CMS (`presentacionesSinPrecio`).
 */
export const SeccionDeCatalogoSchema = z.object({
  id: z.string(),
  tipo: z.literal("catalogo"),
  variante: z.enum(VARIANTES.catalogo),
  titulo: z.string(),
  bajada: z.string().nullable(),
  mostrarFiltros: z.boolean(),
  gruposDeFiltros: z.array(z.enum(GRUPOS_DE_FILTROS)).min(1).max(MAXIMO_DE_GRUPOS_DE_FILTROS),
  /**
   * Cómo se llama cada grupo de filtros (molde de comercios, diseño 5.2): «Marca» donde perfumes dice «Casa». El CMS manda los de
   * los grupos de la sección, según el molde; un contenido de antes que no los trae se lee con los de siempre.
   */
  etiquetasDeLosFiltros: z.partialRecord(z.enum(GRUPOS_DE_FILTROS), z.string()).default(ETIQUETAS_DE_LOS_FILTROS),
  /** El comienzo de la dirección de la ficha en la vitrina: `#producto/` en comercios; un contenido de antes que no lo trae, `#perfume/`. */
  prefijoDeLaFicha: z.enum(["#perfume/", "#producto/"]).default("#perfume/"),
  minimoParaFiltros: z.number().int().min(2),
  accion: AccionSchema,
  mensajeDeConsulta: z.string(),
  textos: z.object({
    todos: z.string(),
    verMas: z.string(),
    sinResultados: z.string(),
    ...TEXTOS_DE_LA_FICHA,
    paraCuando: z.string(),
    botella: z.string(),
    prueba: z.string(),
    // Los de la vitrina (DP13 del rediseño): llegan siempre, con su texto de partida; solo la vitrina los dibuja.
    verLaFicha: z.string(),
    presentacion: z.string(),
    piramide: z.string(),
    botellaEnUso: z.string(),
    salidaCuando: z.string(),
    corazonCuando: z.string(),
    fondoCuando: z.string(),
    fuenteDeLaPiramide: z.string(),
    botellaAyuda: z.string(),
    mensajeQueSeAbre: z.string(),
    etiquetaLeyenda: z.string(),
    // El contador de la vitrina: `contador` lleva `{n}` (la cantidad) y `contadorDeUno` es el singular.
    contador: z.string(),
    contadorDeUno: z.string(),
  }),
  /** «¿No sabés por cuál empezar?»: un título, un texto y un botón de consulta. Nula si falta alguno de los tres. */
  ayuda: z.object({ titulo: z.string(), texto: z.string(), boton: z.string() }).nullable(),
  productos: z.array(ProductoSchema),
});

/** Los que el cliente elige, en su orden: uno desactivado después de elegirlo no llega. */
export const SeccionDeDestacadosSchema = z.object({
  id: z.string(),
  tipo: z.literal("destacados"),
  variante: z.enum(VARIANTES.destacados),
  titulo: z.string(),
  bajada: z.string().nullable(),
  accion: AccionSchema,
  mensajeDeConsulta: z.string(),
  textos: z.object(TEXTOS_DE_LA_FICHA),
  productos: z.array(ProductoSchema),
});

/** Se llena sola con los que tienen una promoción vigente, hasta 8. Sin ninguno, la lista llega vacía y la sección no se dibuja. */
export const SeccionDePromocionesSchema = z.object({
  id: z.string(),
  tipo: z.literal("promociones"),
  variante: z.enum(VARIANTES.promociones),
  titulo: z.string(),
  bajada: z.string().nullable(),
  accion: AccionSchema,
  mensajeDeConsulta: z.string(),
  textos: z.object({ consultar: z.string() }),
  productos: z.array(ProductoSchema),
});

export const HorarioSchema = z.object({ dias: z.string(), horas: z.string() });

/** Dónde queda y cuándo abre. La foto se dibuja solo en `fotoYDatos`; en `datos` llega nula. */
export const SeccionDeLocalSchema = z.object({
  id: z.string(),
  tipo: z.literal("local"),
  variante: z.enum(VARIANTES.local),
  titulo: z.string(),
  direccion: z.string(),
  referencia: z.string().nullable(),
  horarios: z.array(HorarioSchema),
  boton: BotonSchema,
  imagen: MedioOSiluetaSchema,
});

/*
 * Las dos secciones de lujo (diseño del molde de perfumerías, secciones 8 y 9), solo de los moldes a medida. Axs elige cada
 * producto y su clave de material; el producto llega armado como en el catálogo (solo si es un producto activo del cliente del
 * sitio, y en lo publicado con foto y no de ejemplo) y la clave la busca el sitio en su manifiesto. Ningún componente escribe un
 * texto: los `aria-label` de los controles vienen en `textos` (D50).
 */

/** Una diapositiva de la pasarela: el producto y la clave de su material (video). */
export const DiapositivaSchema = z.object({ producto: ProductoSchema, material: z.string() });

/** Video por tramos de un grupo chico de productos. Una diapositiva cuyo producto no puede salir no llega. */
export const SeccionDePasarelaDeProductosSchema = z.object({
  id: z.string(),
  tipo: z.literal("pasarelaDeProductos"),
  variante: z.enum(VARIANTES.pasarelaDeProductos),
  titulo: z.string().nullable(),
  /** Una línea debajo del video (en decants, «Video real, acelerado.»). Llega siempre: nula si no hay. */
  nota: z.string().nullable(),
  /** Una línea bajo el título de la pasarela de giros (DP13). Llega siempre: nula si no hay. */
  bajada: z.string().nullable(),
  diapositivas: z.array(DiapositivaSchema),
  accion: AccionSchema,
  mensajeDeConsulta: z.string(),
  textos: z.object({
    consultar: z.string(),
    anterior: z.string(),
    siguiente: z.string(),
    // Los de la pasarela de giros (DP13): llegan siempre, con su texto de partida.
    pausar: z.string(),
    seguir: z.string(),
    verElGiro: z.string(),
    verLaFicha: z.string(),
    indice: z.string(),
  }),
});

/** Un momento del producto estrella: lo que pasa al costado de la secuencia mientras se baja. */
export const MomentoSchema = z.object({ titulo: z.string(), texto: z.string() });

/**
 * Una secuencia de imágenes que avanza con el scroll. El producto llega nulo si no puede salir (desactivado, de otro cliente, o
 * en lo publicado sin foto o de ejemplo): la sección no se dibuja, como unas promociones sin vigentes.
 */
export const SeccionDeProductoEstrellaSchema = z.object({
  id: z.string(),
  tipo: z.literal("productoEstrella"),
  variante: z.enum(VARIANTES.productoEstrella),
  titulo: z.string(),
  producto: ProductoSchema.nullable(),
  material: z.string(),
  momentos: z.array(MomentoSchema),
  boton: BotonSchema,
});

/**
 * Las de catálogo primero, después las exclusivas de Sabrina, las de decants, las de Axs y al final las de lujo,
 * como `TIPOS_DE_SECCION`.
 */
export const SeccionSchema = z.discriminatedUnion("tipo", [
  SeccionDeFaqSchema,
  SeccionDeTestimoniosSchema,
  SeccionDeSobreMiSchema,
  SeccionDeContactoSchema,
  SeccionDeMarcasSchema,
  SeccionDeComoTrabajoSchema,
  SeccionDePropositoSchema,
  SeccionDePortadaSchema,
  SeccionDeGaleriaSchema,
  SeccionDeEnlacesSchema,
  SeccionDeCifrasSchema,
  SeccionDePropuestasSchema,
  SeccionDeContenidosSchema,
  SeccionDeCatalogoSchema,
  SeccionDeDestacadosSchema,
  SeccionDePromocionesSchema,
  SeccionDeLocalSchema,
  SeccionDeSabrinaHeroSchema,
  SeccionDeSabrinaPilaresSchema,
  SeccionDeSabrinaExperienciasSchema,
  SeccionDeSabrinaPackSchema,
  SeccionDeSabrinaReelsSchema,
  SeccionDeDecantsQueEsSchema,
  SeccionDeDecantsComoPedirSchema,
  SeccionDeDecantsCombosSchema,
  SeccionDeAxsPortadaSchema,
  SeccionDeAxsRubrosSchema,
  SeccionDeAxsPanelSchema,
  SeccionDeAxsPlanesSchema,
  SeccionDeAxsAMedidaSchema,
  SeccionDeAxsLujoSchema,
  SeccionDeAxsCierreSchema,
  SeccionDeAxsLegalesSchema,
  SeccionDePasarelaDeProductosSchema,
  SeccionDeProductoEstrellaSchema,
]);

export const AjustesSchema = z.object({
  nombre: z.string(),
  /** El molde del sitio: el que fija Axs al crearlo. Con él el sitio sabe qué tipografía y qué cabecera usar. */
  molde: ClaveMoldeSchema,
  paleta: ClavePaletaSchema,
  estiloDeAnimacion: ClaveEstiloSchema,
  /**
   * `https://<dominio>` de la clienta, o nulo si todavía no tiene dominio (DP15). Solo una dirección `https://`
   * que el navegador pueda leer: el sitio la pasa a `new URL(...)` (la base de los metadatos).
   */
  urlDelSitio: UrlHttpsSchema.nullable(),
  datosDeContacto: z.object({
    whatsapp: z.string(),
    ubicacion: z.string(),
    localidad: z.string(),
    codigoDePais: z.string(),
  }),
  seo: z.object({
    titulo: z.string(),
    descripcion: z.string(),
    descripcionAlCompartir: z.string().nullable(),
    imagen: MedioSchema.nullable(),
  }),
  /** Nula si no hay bandera o ya venció. */
  bandera: z.object({ texto: z.string(), accion: AccionSchema.nullable() }).nullable(),
  /**
   * El logo solo lo dibujan los moldes genéricos; sin logo, la cabecera escribe el nombre (diseño, sección 6). Sin el campo (un
   * contenido en caché de antes de los moldes) vale nulo: así no responde 500 (P12 de la revisión final).
   */
  cabecera: z.object({ boton: BotonSchema, logo: MedioSchema.nullable().default(null) }),
  pie: z.object({
    nombre: z.string(),
    descripcion: z.string(),
    enlaces: z.array(EnlaceSchema),
    nota: z.string(),
  }),
  /** Solo WhatsApp: el sitio nunca pierde la forma de contacto (DP6). */
  botonFlotante: z.object({ accion: AccionWhatsappSchema }),
  /**
   * Lo que el sitio escribe junto a un precio: «Desde», «A consultar» (D19) y «Hasta el {fecha}». Vacíos en un sitio que no muestra
   * precios, y también sin el campo (un contenido en caché de antes de los moldes, P12 de la revisión final). El molde, en cambio, no
   * tiene uno que valga por omisión: por eso el CMS se despliega antes que los sitios.
   */
  textosDePrecios: z.object({ desde: z.string(), aConsultar: z.string(), promocionHasta: z.string() }).default({ desde: "", aConsultar: "", promocionHasta: "" }),
  /**
   * Lo que el sitio escribe junto a una foto ilustrativa: la leyenda y el detalle (diseño del sitio de decants, sección 16).
   * Vacíos en un sitio cuyo molde no muestra productos, y también sin el campo (un contenido en caché de antes), como los textos
   * de los precios.
   */
  textosDeFotos: z.object({ ilustrativa: z.string(), ilustrativaDetalle: z.string() }).default({ ilustrativa: "", ilustrativaDetalle: "" }),
});

export const ContenidoDeSitioSchema = z.object({
  slug: z.string(),
  ajustes: AjustesSchema,
  secciones: z.array(SeccionSchema),
  /** Lo que impediría publicar y las secciones que quedaron afuera: solo en la vista previa. */
  avisos: z.array(z.string()).optional(),
  /** Lo que conviene saber y no impide publicar (M7 del preflight de cobros): solo en la vista previa, aparte de `avisos`. */
  advertencias: z.array(z.string()).optional(),
});

/**
 * Lo que responde `GET /api/sitios/<slug>/contenido` de un cliente sin servicio disponible (diseño de suscripciones y cobros, sección
 * 18, D61): un 200 con el texto de la página neutra y nunca un campo del contenido.
 */
export const SitioNoDisponibleSchema = z.object({ estado: z.literal("noDisponible"), mensaje: z.string() });

/**
 * La respuesta de `GET /api/sitios/<slug>/contenido`: el contenido de siempre o el sitio no disponible. El no disponible va primero:
 * un cuerpo que dice `noDisponible` nunca se toma por contenido, traiga lo que traiga.
 */
export const RespuestaDeContenidoSchema = z.union([SitioNoDisponibleSchema, ContenidoDeSitioSchema]);
