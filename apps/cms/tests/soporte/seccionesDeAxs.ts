import type { Clienta } from "@/payload-types";
import type { Seccion } from "./guardadoDeSitios";
import { subirMedio } from "./fabricas";

/**
 * Las secciones del sitio de Axs completas, con lo que hace falta para publicarlas, para los tests del molde `axs`: cada función arma
 * una con la foto que se le pasa y deja pisar lo que cada test cambia. Las comparten los tests de los bloques y los del armado.
 */

export function portada(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsPortada",
    variante: "muestrario",
    visible: true,
    titulo: "Elegís cómo se ve. Ya está diseñado.",
    texto: "Sitios para marcas personales y comercios de Formosa.",
    imagen: foto,
    imagenCelular: foto,
    leyenda: "Rocío Villalba y Perfumería Acosta. Son sitios de muestra.",
    leyendaCelular: "El sitio de Rocío Villalba. Es un sitio de muestra.",
    textoDelBoton: "Armá tu sitio",
    textoDelBotonSinAlta: "Escribinos y lo armamos",
    enlaceSecundario: { texto: "Ver planes y precios", destino: "planes" },
    ...extra,
  };
}

export function panel(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsPanel",
    variante: "celulares",
    visible: true,
    titulo: "Lo cambiás vos, desde el celular",
    texto: "Un texto, una foto, la paleta.",
    capturas: [
      { imagen: foto, titulo: "Cambiar un texto", texto: "Tocás, escribís y guardás." },
      { imagen: foto, titulo: "Elegir la paleta", texto: "Probás las que ya están diseñadas." },
    ],
    ...extra,
  };
}

export function aMedida(foto: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsAMedida",
    variante: "encargo",
    visible: true,
    titulo: "Un sitio con diseño propio",
    texto: "Para quien necesita algo que no está en los moldes.",
    etiquetaDelMenu: "A medida",
    seo: { titulo: "Sitios a medida", descripcion: "Un sitio con diseño propio, hecho para tu marca." },
    imagen: foto,
    puntos: [
      { titulo: "Nos contás", texto: "Qué vendés y cómo lo contás hoy." },
      { titulo: "Te mostramos", texto: "Una dirección de diseño para ajustar juntos." },
      { titulo: "Lo construimos", texto: "Y lo cambiás vos desde tu panel." },
    ],
    ejemplos: [
      { nombre: "Decants", imagen: foto, inventado: true, aclaracion: "Sitio a medida en preparación.", enlace: { texto: "Ver el sitio", url: "https://decants.example" } },
    ],
    plazo: "Lo entregamos en 15 días desde que nos mandás tu material.",
    textoDelBoton: "Quiero el mío",
    textoDelEnlace: "Ver el plan a medida",
    cierre: { titulo: "Contanos qué vendés.", texto: "Te respondemos con una propuesta.", textoDelBoton: "Pedí el tuyo", textoDelSecundario: "Escribinos primero" },
    ...extra,
  };
}

export function lujo(foto: number, video: number, extra: Seccion = {}): Seccion {
  return {
    blockType: "axsLujo",
    variante: "grabacion",
    visible: true,
    titulo: "Una sección que se mueve",
    texto: "El giro de un producto, grabado de un sitio a medida.",
    video,
    poster: foto,
    textoDelPrecio: "Cada sección de lujo nueva se suma por {monto}.",
    // Una dirección que no es de ejemplo: la de `decants.example` (la de la plantilla) no se publica (D122).
    enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://demo.axs.com.ar/decants" },
    nota: "Se cotizan aparte del diseño.",
    textoDelBoton: "Ver la grabación",
    detalleDelVideo: "10 s, sin sonido",
    captura: { imagen: foto, leyenda: "La misma sección, quieta, en el sitio de decants." },
    ...extra,
  };
}

export function cierre(extra: Seccion = {}): Seccion {
  return {
    blockType: "axsCierre",
    variante: "llamado",
    visible: true,
    titulo: "Armá tu sitio hoy",
    texto: "Sin permanencia: te das de baja cuando quieras, desde tu panel.",
    textoDelBoton: "Armá tu sitio",
    textoDelSecundario: "Hablemos del a medida",
    ...extra,
  };
}

export function rubros(foto: number, extra: Seccion = {}): Seccion {
  const muestra = (paleta: string) => ({ paleta, imagen: foto, imagenCelular: foto });
  const ejemplo = {
    nombre: "Rocío Villalba",
    imagen: foto,
    inventado: true,
    aclaracion: "Sitio de muestra. Rocío Villalba es una persona inventada.",
    enlace: { texto: "Ver el sitio", url: "https://rocio.example" },
  };
  return {
    blockType: "axsRubros",
    variante: "filas",
    visible: true,
    titulo: "Elegí el rubro de tu negocio",
    texto: "Dos moldes ya diseñados, con sus paletas.",
    etiquetaDelMenu: "Rubros",
    textoDeLasPaletas: "Paletas",
    rubros: [
      {
        rubro: "marcaPersonal",
        nombre: "Marca personal",
        frase: "Tu nombre, tu trabajo y tus redes en un solo lugar.",
        muestras: [muestra("lapacho"), muestra("laguna")],
        textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
        loQueTrae: [{ texto: "Portada con tu foto" }, { texto: "Tus redes y tu contacto" }, { texto: "Preguntas frecuentes" }],
        ejemplos: [ejemplo],
        textoDelBoton: "Armá tu marca personal",
        textoDelBotonAMedida: "Quiero uno a medida",
        textoDelEnlace: "Ver marca personal",
        seo: { titulo: "Sitios para marca personal", descripcion: "Un sitio listo para quien vive de su nombre." },
      },
      {
        rubro: "perfumes",
        nombre: "Perfumería",
        frase: "Tu catálogo, tus precios y tu WhatsApp, sin vueltas.",
        muestras: [muestra("azahar"), muestra("oud")],
        textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
        loQueTrae: [{ texto: "Catálogo con fichas" }, { texto: "Promociones por fecha" }, { texto: "Pedido por WhatsApp" }],
        ejemplos: [
          { ...ejemplo, nombre: "Perfumería Acosta", aclaracion: "Sitio de muestra. Perfumería Acosta es un negocio inventado.", enlace: { texto: "Ver el sitio", url: "https://acosta.example" } },
        ],
        textoDelBoton: "Armá tu perfumería",
        textoDelBotonAMedida: "Quiero uno a medida",
        textoDelEnlace: "Ver perfumerías",
        seo: { titulo: "Sitios para perfumerías", descripcion: "Un sitio con catálogo para tu perfumería." },
      },
    ],
    ...extra,
  };
}

/** Los rubros de siempre con un cambio a la lista de rubros (para tocar una muestra o un ejemplo sin repetir toda la sección). */
export function conRubros(foto: number, cambiar: (lista: Seccion[]) => void): Seccion {
  const base = rubros(foto);
  cambiar(base["rubros"] as Seccion[]);
  return base;
}

export function planes(extra: Seccion = {}): Seccion {
  return {
    blockType: "axsPlanes",
    variante: "dosPlanes",
    visible: true,
    titulo: "Dos planes, sin permanencia",
    texto: "Elegís uno hoy y lo cambiás cuando quieras.",
    etiquetaDelMenu: "Planes",
    seo: { titulo: "Planes y precios", descripcion: "Un sitio listo o uno a medida, con el precio a la vista." },
    planes: [
      { plan: "generico", incluye: [{ texto: "Un sitio de tu rubro" }, { texto: "Tu panel para editarlo" }, { texto: "Soporte por mensaje" }], textoDelBoton: "Armá tu sitio" },
      { plan: "aMedida", incluye: [{ texto: "Diseño propio" }, { texto: "Tu panel para editarlo" }, { texto: "Soporte por mensaje" }], textoDelBoton: "Quiero el mío" },
    ],
    extras: { titulo: "Si querés más", texto: "Se suman cuando los necesites." },
    textos: {
      porMes: "por mes",
      porAno: "por año",
      desde: "Desde",
      ahorroAnual: "Pagando por año ahorrás un {porcentaje} %.",
      conPagoInicial: "Pago inicial de {monto}, en hasta {cuotas} cuotas.",
      pagoInicialDeContado: "Pago inicial de {monto}, de contado.",
      sinPagoInicial: "Sin pago inicial.",
      cambioDePrecios: "Desde el {fecha} cambian los precios.",
      sinPrecios: "Escribinos y te pasamos los precios.",
      garantia: "Tenés {plazo} para arrepentirte.",
      textoDelEnlaceDeLaGarantia: "Cómo arrepentirte",
      notaDeLosExtras: "una sola vez",
    },
    textoDelEnlace: "Ver los planes",
    cierre: { titulo: "Miralo antes de pagar.", texto: "El alta te muestra el precio final.", textoDelBoton: "Armá tu sitio", textoDelSecundario: "Prefiero hablar con alguien" },
    ...extra,
  };
}

export function legales(extra: Seccion = {}): Seccion {
  return {
    blockType: "axsLegales",
    variante: "documento",
    visible: true,
    documentos: [
      {
        documento: "privacidad",
        titulo: "Política de privacidad",
        actualizadoEl: "2027-01-10T12:00:00.000Z",
        apartados: [{ titulo: "Qué datos guardamos", texto: "Tu nombre y tu correo.\n\nNada más." }, { texto: "Sin título, sigue al anterior." }],
      },
      {
        documento: "arrepentimiento",
        titulo: "Botón de arrepentimiento",
        actualizadoEl: "2027-01-10T12:00:00.000Z",
        apartados: [{ titulo: "Cuánto tiempo tenés", texto: "Diez días corridos desde la contratación." }],
      },
    ],
    ...extra,
  };
}

export const PROPOSITO: Seccion = { blockType: "proposito", variante: "frase", visible: true, icono: "heart", texto: "Elegís entre opciones ya diseñadas." };
export const FAQ: Seccion = {
  blockType: "faq",
  variante: "acordeon",
  visible: true,
  titulo: "Preguntas frecuentes",
  items: [{ pregunta: "¿Cuánto tardo?", respuesta: "Una tarde, si ya tenés tus fotos." }],
};

/**
 * Lo que cambia para que un sitio sea del molde `axs` y se pueda publicar, para pasarlo como `datos` a `crearSitio`: el molde, su paleta,
 * las cuatro obligatorias (la portada, los rubros, los planes y los legales), el propósito, las preguntas y el cierre, con una foto nueva
 * del cliente. Son siete visibles, uno más que el mínimo del molde.
 */
export async function contenidoMinimoDeAxs(clienta: Clienta): Promise<Record<string, unknown>> {
  const foto = (await subirMedio(clienta, "Un sitio de muestra")).id;
  return { molde: "axs", paleta: "axsDia", secciones: [portada(foto), PROPOSITO, rubros(foto), planes(), FAQ, cierre(), legales()] };
}
