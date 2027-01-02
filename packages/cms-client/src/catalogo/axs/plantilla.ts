import type { Plantilla } from "../plantillas";
import { reemplazar } from "../reemplazar";
import { MOLDE_AXS } from "./molde";

/**
 * La plantilla del molde de Axs (secciones 7, 8 y 25 del diseño del sitio de Axs): con lo que nace el sitio de la vidriera. Una
 * sección por cada uno de los trece tipos del molde, en el orden de su tabla. Nacen visibles, en este orden, la portada, el propósito,
 * cómo se arma, los rubros, el panel, los planes, el a medida, el cierre, las preguntas, el contacto y los legales; ocultas, los
 * testimonios (hasta tener opiniones reales con permiso, D15) y el lujo (hasta que su enlace tenga la dirección real, D11 y D63).
 *
 * Los textos son los de la maqueta aprobada (D63) donde hay un campo para ellos. Tres cambian a propósito, porque la maqueta los
 * escribe con un dato que el CMS entrega y se vería viejo el día que cambie: la cantidad de secciones de cada rubro (sale de
 * `{lugares}`), el plazo de arrepentimiento (es un parámetro de cobros: el documento del arrepentimiento lo dice con `{plazo}`, D111 del
 * sitio de Axs) y el precio de la configuración del dominio (sale de los
 * precios). Ninguna cifra de dinero ni de días queda escrita en un texto que no admite marca.
 *
 * **Lo que habla de un abogado va con `reemplazar`:** los dos documentos legales, apartado por apartado, y el WhatsApp de Axs (todavía
 * no hay uno). Un texto legal de este diseño no se publica como definitivo (sección 15): el sitio no se publica mientras sigan así.
 * Todo lo demás es la voz de Axs y queda aceptable. Ninguna foto ni ningún video: los suben las cargas o el panel. Los testimonios
 * nacen sin ninguno, porque una opinión inventada de un servicio propio se leería como real.
 *
 * Sin raya (em-dash) en ningún texto visible. `{nombre}` y `{marca}` los pone la generación del sitio; las marcas de los textos de
 * precio y de lugares (`{monto}`, `{cuotas}`, `{porcentaje}`, `{fecha}`, `{lugares}`) las reemplaza el sitio con el dato (DP5).
 */

const WHATSAPP = { tipo: "whatsapp", mensaje: "Hola, vi el sitio de Axs y quiero hacer una consulta." } as const;

/** El día de la última revisión que dicen los dos documentos de ejemplo: el del diseño. Quien revise los textos lo cambia. */
const ACTUALIZADO_EL = "2026-12-29";

export const PLANTILLA_AXS: Plantilla = {
  molde: "axs",
  ajustes: {
    paleta: MOLDE_AXS.paletas[0]!,
    estiloDeAnimacion: "suave",
    // El WhatsApp que no es de nadie de las otras plantillas (D60 del proyecto 4): el de Axs todavía no está, y uno inventado se
    // publicaría como real. Axs está en Formosa.
    datosDeContacto: { whatsapp: reemplazar("5493704000000"), ubicacion: "Formosa", localidad: "Formosa", codigoDePais: "AR" },
    seo: {
      titulo: "Axs · Sitios para marcas y comercios de Formosa",
      descripcion: "Elegís el rubro, mirás tu sitio antes de pagar y lo cambiás vos desde el panel. Pagás por mes, sin permanencia.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    // La cabecera y el pie de la vidriera son fijos en el sitio (`CabeceraDeAxs` y `PieDeAxs`, D56 del 6): estos ajustes los pide el
    // contrato y no llevan ningún botón al alta (una acción del contrato no puede ir a `/alta`).
    cabecera: { boton: { texto: "Escribinos", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "{nombre}",
      descripcion: "Sitios para marcas personales y comercios de Formosa.",
      enlaces: [],
      nota: "{nombre}, Formosa.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
  },
  secciones: [
    {
      tipo: "axsPortada",
      variante: "muestrario",
      visible: true,
      titulo: "Elegís cómo se ve. Ya está diseñado.",
      texto: "Sitios para marcas personales y comercios de Formosa. Lo cambiás vos desde el celular y pagás por mes.",
      imagen: null,
      imagenCelular: null,
      leyenda: "Rocío Villalba y Perfumería Acosta, en cinco de sus paletas. Son sitios de muestra: las dos son inventadas.",
      leyendaCelular: "El sitio de Rocío Villalba con la paleta Lapacho. Es un sitio de muestra: Rocío es inventada.",
      textoDelBoton: "Armá tu sitio",
      textoDelBotonSinAlta: "Escribinos y lo armamos",
      enlaceSecundario: { texto: "Ver planes y precios", destino: "planes" },
    },
    {
      tipo: "proposito",
      variante: "frase",
      visible: true,
      icono: "palette",
      texto:
        "Cada sitio sale de un molde diseñado para tu rubro. Vos elegís los colores, el orden y lo que dice, y siempre queda bien. No hay que saber de diseño ni de computación. Si sabés mandar una foto por WhatsApp, sabés cambiar tu sitio.",
    },
    {
      tipo: "comoTrabajo",
      variante: "pasos",
      visible: true,
      copete: "Cómo se arma",
      titulo: "De las preguntas al sitio publicado",
      pasos: [
        { numero: "01", titulo: "Contestás cuatro preguntas", descripcion: "Tu rubro, el nombre del sitio, tu marca y los colores. Son un par de minutos." },
        {
          numero: "02",
          titulo: "Mirás tu sitio antes de pagar",
          descripcion: "Lo armamos en el momento con tu nombre y siluetas donde van tus fotos. Si te gusta, lo pagás ahí mismo.",
        },
        { numero: "03", titulo: "Cargás tus fotos y publicás", descripcion: "Desde el panel, en el celular o en la compu. Después lo cambiás cuantas veces quieras." },
      ],
    },
    {
      tipo: "axsRubros",
      variante: "filas",
      visible: true,
      titulo: "Un molde para cada rubro",
      texto: "Cada molde trae las secciones que ese negocio necesita, ya diseñadas, y sus paletas. Hoy hay dos rubros: marca personal y comercios.",
      etiquetaDelMenu: "Rubros",
      textoDeLasPaletas: "Paletas",
      rubros: [
        {
          rubro: "marcaPersonal",
          esUnCasoDe: null,
          nombre: "Marca personal",
          frase: "Para quien vende su trabajo o su nombre: una nutricionista, una fotógrafa, una profe de pilates.",
          // La primera es la de la maqueta (D63); cada una es de las paletas del molde del rubro y ninguna se repite (D79).
          muestras: [
            { paleta: "lapacho", imagen: null, imagenCelular: null },
            { paleta: "banado", imagen: null, imagenCelular: null },
            { paleta: "laguna", imagen: null, imagenCelular: null },
            { paleta: "noche", imagen: null, imagenCelular: null },
          ],
          textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
          loQueTrae: [
            "Portada con tu foto y tu nombre",
            "Sobre mí, contado por vos",
            "Lo que ofrecés, con precio o a consultar",
            "Galería de fotos y lo último que publicaste",
            "Lo que dicen tus clientes",
            "Contacto directo por WhatsApp",
          ],
          ejemplos: [
            {
              nombre: "Rocío Villalba, fotógrafa de Formosa",
              imagen: null,
              inventado: true,
              aclaracion: "Sitio de muestra. Rocío Villalba es una persona inventada.",
              enlace: null,
            },
          ],
          textoDelBoton: "Armá el tuyo",
          textoDelBotonAMedida: "Quiero uno a medida",
          textoDelEnlace: "Ver el rubro",
          seo: {
            titulo: "Sitio para marcas personales · Axs",
            descripcion: "Un sitio para quien vende su trabajo o su nombre: portada, sobre vos, servicios, galería, opiniones y contacto por WhatsApp.",
            imagen: null,
          },
        },
        {
          rubro: "comercios",
          esUnCasoDe: null,
          nombre: "Comercios",
          frase: "Para quien muestra productos o servicios con precio: una tienda de ropa, una zapatería, una barbería.",
          // Las cuatro paletas del molde de comercios, que son las de marca personal (D4 del molde de comercios), en su orden.
          muestras: [
            { paleta: "lapacho", imagen: null, imagenCelular: null },
            { paleta: "banado", imagen: null, imagenCelular: null },
            { paleta: "laguna", imagen: null, imagenCelular: null },
            { paleta: "noche", imagen: null, imagenCelular: null },
          ],
          textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
          loQueTrae: ["Catálogo con categorías y filtros", "Precios por talle, color u opción", "Pedidos por WhatsApp con el producto elegido"],
          ejemplos: [
            {
              nombre: "Tienda Costanera",
              imagen: null,
              inventado: true,
              aclaracion: "Sitio de muestra. Tienda Costanera es un negocio inventado.",
              enlace: null,
            },
          ],
          textoDelBoton: "Armá el tuyo",
          textoDelBotonAMedida: "Quiero uno a medida",
          textoDelEnlace: "Ver el rubro",
          seo: {
            titulo: "Sitio para comercios · Axs",
            descripcion: "Un sitio para quien vende productos o servicios: catálogo con categorías, precios por opción, promociones y pedidos por WhatsApp.",
            imagen: null,
          },
        },
        {
          rubro: "perfumes",
          // Una perfumería es un comercio: su rubro se muestra dentro de la página de comercios y no en el inicio (molde de comercios, 5.7).
          esUnCasoDe: "comercios",
          nombre: "Perfumerías",
          frase: "Para quien vende perfumes: el catálogo, los precios y las promociones.",
          muestras: [
            { paleta: "azahar", imagen: null, imagenCelular: null },
            { paleta: "iris", imagen: null, imagenCelular: null },
            { paleta: "oud", imagen: null, imagenCelular: null },
          ],
          textoDeLugares: "Hasta {lugares} secciones a la vez, y sumás más cuando quieras.",
          loQueTrae: [
            "Catálogo con filtros por familia y por público",
            "Precio en frasco y en decant",
            "Promociones con el día en que vencen",
            "Los más pedidos del mes",
            "El local, con la dirección y el horario",
            "Pedidos por WhatsApp con el perfume elegido",
          ],
          ejemplos: [
            {
              nombre: "Perfumería Acosta",
              imagen: null,
              inventado: true,
              aclaracion: "Sitio de muestra. Perfumería Acosta es un negocio inventado.",
              enlace: null,
            },
          ],
          textoDelBoton: "Armá el tuyo",
          textoDelBotonAMedida: "Quiero uno a medida",
          textoDelEnlace: "Ver el rubro",
          seo: {
            titulo: "Sitio para perfumerías · Axs",
            descripcion: "Un sitio para quien vende perfumes: catálogo con filtros, precios en frasco y en decant, promociones y pedidos por WhatsApp.",
            imagen: null,
          },
        },
      ],
    },
    {
      tipo: "axsPanel",
      variante: "celulares",
      visible: true,
      titulo: "Lo cambiás vos, desde el panel",
      texto: "Cambiás un texto o una foto, elegís otra paleta, movés las secciones y publicás. Ves cómo queda al costado antes de que lo vea nadie.",
      capturas: [
        {
          imagen: null,
          titulo: "Elegís la paleta",
          texto: "Todas están pensadas para tu diseño, así que cualquiera queda bien. Hay siempre una oscura.",
        },
        { imagen: null, titulo: "Movés las secciones", texto: "Arrastrás una para cambiarla de lugar, o la ocultás sin borrarla." },
        {
          imagen: null,
          titulo: "Lo mirás y publicás",
          texto: "Cambiás lo que dice, lo ves al costado y lo publicás cuando está listo. Si te arrepentís, volvés a lo publicado.",
        },
      ],
    },
    {
      tipo: "axsPlanes",
      variante: "dosPlanes",
      visible: true,
      titulo: "Planes y precios",
      texto: "Dos planes y algunos extras que se pagan una vez. Pagás por mes o el año entero, sin permanencia.",
      etiquetaDelMenu: "Planes",
      seo: {
        titulo: "Planes y precios · Axs",
        descripcion: "Dos planes, el genérico y el a medida, y los extras que se pagan una vez. Pagás por mes o por año, sin permanencia.",
        imagen: null,
      },
      planes: [
        {
          plan: "generico",
          incluye: [
            "El molde de tu rubro, con sus secciones ya diseñadas",
            "Las paletas del molde, también una oscura",
            "Textos, fotos, orden y paleta desde el panel, sin límite de cambios",
            "Vista previa antes de publicar",
            "Tu sitio en una dirección de Axs, o en tu dominio con el extra",
          ],
          textoDelBoton: "Armá tu sitio",
        },
        {
          plan: "aMedida",
          incluye: [
            "Tipografía, colores y secciones propias",
            "Las secciones que acordemos al contratar",
            "Dos o tres paletas pensadas para tu diseño",
            "Las mismas herramientas del panel",
            "Secciones de lujo para tu producto estrella, si vendés productos",
          ],
          textoDelBoton: "Pedí tu sitio a medida",
        },
      ],
      extras: { titulo: "Extras", texto: "Se pagan aparte y una sola vez. Los sumás al contratar o después, desde tu panel." },
      textos: {
        porMes: "por mes",
        porAno: "por año",
        desde: "Desde",
        ahorroAnual: "pagando el año, {porcentaje} % menos",
        conPagoInicial: "Y el diseño, {monto}, en hasta {cuotas} cuotas.",
        pagoInicialDeContado: "Y el diseño, {monto}, de contado.",
        sinPagoInicial: "Sin pago inicial.",
        cambioDePrecios: "Los precios nuevos rigen desde el {fecha}.",
        sinPrecios: "Estamos actualizando los precios. Armá tu sitio y te mostramos el precio final antes de pagar.",
        garantia: "Tenés {plazo} desde tu primer pago para arrepentirte, sin explicar nada.",
        textoDelEnlaceDeLaGarantia: "Cómo arrepentirte",
        notaDeLosExtras: "una sola vez",
      },
      textoDelEnlace: "Ver planes y precios",
      cierre: {
        titulo: "Miralo antes de pagar.",
        texto: "El alta te muestra tu sitio con tu nombre y el precio final, con el descuento si elegís el año.",
        textoDelBoton: "Armá tu sitio",
        textoDelSecundario: "Prefiero hablar con alguien",
      },
    },
    {
      tipo: "axsAMedida",
      variante: "encargo",
      visible: true,
      titulo: "Un sitio a medida",
      texto: "Lo diseñamos para tu marca desde cero, sobre el mismo sistema que los genéricos. Vos lo editás con el mismo panel.",
      etiquetaDelMenu: "A medida",
      seo: {
        titulo: "Sitio a medida · Axs",
        descripcion: "Un sitio con diseño propio, hecho para tu marca y editable desde el mismo panel que los genéricos. Lo entregamos en 15 días.",
        imagen: null,
      },
      imagen: null,
      puntos: [
        { titulo: "Diseño propio", texto: "Tipografía, colores y secciones pensados para tu marca. No sale de un molde." },
        { titulo: "El mismo panel", texto: "Cambiás textos, fotos, orden y paleta igual que en el genérico. Lo que suma es el diseño, no menos poder." },
        { titulo: "Más secciones", texto: "Las que acordemos al contratar. Si después querés otra, la sumás como extra." },
        {
          titulo: "Cómo es el encargo",
          texto: "Nos contás qué vendés y cómo lo contás hoy. Te mostramos una dirección de diseño, la ajustamos juntos y la construimos.",
        },
      ],
      ejemplos: [
        {
          nombre: "Decants, perfumes árabes en decants de 5 y 10 ml",
          imagen: null,
          inventado: true,
          aclaracion: "Sitio a medida en preparación. Los perfumes y los textos son de prueba.",
          enlace: null,
        },
        // Sabrina es una clienta real: su ejemplo va sin aclaración y su permiso escrito es condición para publicar la vidriera (D54, D63).
        { nombre: "Sabrina Báez, creadora de contenido", imagen: null, inventado: false, aclaracion: null, enlace: null },
      ],
      plazo: "Lo entregamos en 15 días desde que nos mandás tu material.",
      textoDelBoton: "Pedí tu sitio a medida",
      textoDelEnlace: "Ver cómo es el encargo",
      cierre: {
        titulo: "Contanos qué vendés.",
        texto: "Te respondemos con una propuesta y el precio del diseño para tu caso.",
        textoDelBoton: "Pedí tu sitio a medida",
        textoDelSecundario: "Escribinos primero",
      },
    },
    {
      tipo: "testimonios",
      variante: "destacadoYLista",
      visible: false,
      titulo: "Lo que dicen quienes ya tienen su sitio",
      testimonios: [],
    },
    {
      tipo: "axsCierre",
      variante: "llamado",
      visible: true,
      titulo: "Armalo ahora y miralo antes de pagar.",
      texto: "Cuatro preguntas, tu sitio en pantalla y el precio a la vista. Si no te convence, cerrás la pestaña y no pagaste nada.",
      textoDelBoton: "Armá tu sitio",
      textoDelSecundario: "Quiero uno a medida",
    },
    {
      tipo: "faq",
      variante: "acordeon",
      visible: true,
      titulo: "Preguntas frecuentes",
      items: [
        { pregunta: "¿Tengo que firmar por un tiempo?", respuesta: "No. Pagás el mes o el año y te das de baja cuando quieras, desde tu panel." },
        {
          pregunta: "¿Y si me arrepiento?",
          respuesta:
            "Tenés un plazo desde tu primer pago, que está en la página del botón de arrepentimiento. Tocás el botón, que está arriba y al pie de cada página, y te devolvemos lo que pagaste. No hace falta entrar al panel.",
        },
        { pregunta: "¿Necesito saber de diseño?", respuesta: "No. Elegís entre opciones que ya están diseñadas para tu rubro, y todas quedan bien juntas." },
        {
          pregunta: "¿Puedo usar mi propio dominio?",
          respuesta: "Sí. Si ya tenés uno, lo conectamos a tu sitio con el extra de configuración del dominio, que se paga una sola vez.",
        },
        { pregunta: "¿Cómo pago?", respuesta: "Con tarjeta por Mercado Pago, que se cobra solo cada período, o por transferencia." },
        {
          pregunta: "¿Cuántas secciones tengo?",
          respuesta:
            "Las que trae el molde de tu rubro, que ves en la página de cada rubro. Si querés una más, la sumás como extra. En el a medida se acuerdan al contratar.",
        },
        { pregunta: "¿Qué pasa si cambian los precios?", respuesta: "Te avisamos por correo antes. El precio nuevo corre desde tu próximo período." },
      ],
    },
    {
      tipo: "axsLujo",
      variante: "grabacion",
      // Nace oculta: se muestra cuando su enlace tenga la dirección real y el material de lujo esté subido (D11, D63). Sin video:
      // lo sube la tarea 11 desde el panel, y el material vive fuera de git (ADR-007).
      visible: false,
      titulo: "Secciones de lujo",
      texto: "El frasco gira, las notas aparecen alrededor y quien mira pasa de un perfume al otro. Lo producimos para tus productos, con la misma luz y el mismo fondo.",
      poster: null,
      textoDelPrecio: "Cada producto nuevo en una sección de lujo, desde {monto}.",
      // La dirección provisoria de la maqueta (D63): hasta que decants tenga dominio, y la sección sigue oculta.
      enlaceALaDemo: { texto: "Ver la sección en Decants", url: "https://decants.example" },
      nota: "Se cotizan aparte del diseño.",
      textoDelBoton: "Ver la grabación",
      detalleDelVideo: "10 s, sin sonido",
      captura: null,
    },
    {
      tipo: "contacto",
      variante: "formulario",
      visible: true,
      titulo: "Hablemos",
      descripcion: "Contanos qué vendés y qué necesitás. Te respondemos por WhatsApp o por correo, en el día.",
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o correo",
        etiquetaMensaje: "Qué necesitás",
        textoDelBoton: "Enviar mensaje",
      },
      confirmacion: {
        titulo: "Gracias, ya nos llegó",
        texto: "Te respondemos pronto.",
        textoDelEnlace: "Seguir la charla por WhatsApp",
      },
    },
    {
      tipo: "axsLegales",
      variante: "documento",
      visible: true,
      documentos: [
        {
          documento: "privacidad",
          titulo: "Política de privacidad",
          actualizadoEl: ACTUALIZADO_EL,
          apartados: [
            {
              titulo: "Quién es responsable",
              texto: reemplazar(
                "Axs es responsable de los datos personales que se piden en este sitio y en el alta. Tiene su sede en Formosa, Argentina.\n\nPara cualquier consulta sobre tus datos, escribinos desde la página de contacto.",
              ),
            },
            {
              titulo: "Qué datos pedimos",
              texto: reemplazar(
                "Cuando armás tu sitio, te pedimos tu nombre, tu correo, tu WhatsApp, el nombre y la marca de tu sitio y los colores que preferís.\n\nSi nos escribís por el formulario de contacto, guardamos tu nombre, tu forma de contacto y tu mensaje. Si pedís el botón de arrepentimiento, guardamos tu correo y el sitio que contrataste.",
              ),
            },
            {
              titulo: "Para qué los usamos",
              texto: reemplazar(
                "Usamos tus datos para armar tu sitio, cobrarte la suscripción, avisarte por correo de tu pedido y de los cambios de precios, responder tus consultas y cumplir las obligaciones legales.\n\nNo los usamos para otra cosa ni los vendemos.",
              ),
            },
            {
              titulo: "Con quién los compartimos",
              texto: reemplazar(
                "Los pagos los procesa Mercado Pago, que recibe los datos que hacen falta para cobrar. No compartimos tus datos con nadie más, salvo que una autoridad lo pida por ley.",
              ),
            },
            {
              titulo: "Cuánto tiempo los guardamos",
              texto: reemplazar(
                "Guardamos tus datos mientras tengas tu sitio con nosotros y el tiempo que la ley pida conservar el registro de una venta. Después los borramos.",
              ),
            },
            {
              titulo: "Tus derechos",
              texto: reemplazar(
                "Tenés derecho a pedir que te mostremos tus datos, que los corrijamos o que los borremos, según la Ley 25.326 de Protección de los Datos Personales. Escribinos y te respondemos en el plazo que fija la ley.\n\nLa Agencia de Acceso a la Información Pública, que es el órgano de control de esa ley, recibe las denuncias por incumplimientos.",
              ),
            },
          ],
        },
        {
          documento: "arrepentimiento",
          titulo: "Botón de arrepentimiento",
          actualizadoEl: ACTUALIZADO_EL,
          apartados: [
            {
              titulo: "Cómo arrepentirte",
              texto: reemplazar(
                "Tenés {plazo} desde tu primer pago para arrepentirte de tu contratación, sin explicar el motivo.\n\nTocá el botón de arrepentimiento, que está arriba y al pie de cada página, completá tu correo y el nombre o la dirección de tu sitio, y listo. No hace falta entrar al panel.",
              ),
            },
            {
              titulo: "Qué pasa después",
              texto: reemplazar(
                "Te mandamos un correo con un código de trámite y la confirmación de que recibimos tu pedido. Cancelamos tu suscripción y te devolvemos lo que pagaste, por el mismo medio de pago.",
              ),
            },
            {
              titulo: "Cómo darte de baja",
              texto: reemplazar(
                "Si ya pasó el plazo de arrepentimiento, igual podés darte de baja cuando quieras, desde tu panel. Tu suscripción deja de cobrarse a partir del próximo período.",
              ),
            },
            {
              titulo: "Qué dice la ley",
              texto: reemplazar("El derecho de arrepentimiento está en el artículo 34 de la Ley 24.240 de Defensa del Consumidor."),
            },
          ],
        },
      ],
    },
  ],
};
