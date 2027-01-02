import type { ContenidoDeSitio } from "../tipos";

/**
 * El contenido de hoy de Sabrina en la forma del contrato nuevo: las 12 secciones en el orden de
 * la página, todas visibles (solo las visibles viajan), con el `id` de cada una igual a su tipo.
 * Es la entrada de la carga inicial y la salida esperada de `GET /api/sitios/sabrina/contenido`.
 *
 * Lleva también los textos que hasta ahora escribía el sitio ("Charlemos", "También organizo", "Ver en Instagram",
 * las etiquetas y la confirmación del formulario, el SEO, la localidad y el país del JSON-LD),
 * copiados letra por letra de `app/layout.tsx`, `app/page.tsx`, `components/Header.tsx`,
 * `components/Experiencias.tsx` y `components/Contacto.tsx`. Las `keywords` del SEO no viajan:
 * no se ven. Los íconos son nombres de Phosphor; las urls de imagen y de video son rutas dentro
 * de public/ del sitio: la carga inicial sube esos archivos a las colecciones medios y videos.
 */
export const contenidoDeSabrina: ContenidoDeSitio = {
  slug: "sabrina",

  ajustes: {
    nombre: "Sabrina Báez",
    molde: "sabrina",
    paleta: "sabrinaRosa",
    estiloDeAnimacion: "suave",
    urlDelSitio: "https://sabrinabaez.com.ar",
    datosDeContacto: {
      whatsapp: "5493704000000",
      ubicacion: "Formosa, Argentina",
      localidad: "Formosa",
      codigoDePais: "AR",
    },
    seo: {
      titulo: "Sabrina Báez · Creadora de comunidad en Formosa",
      descripcion:
        "Contenido, capacitaciones y encuentros para marcas y emprendedoras de Formosa. Te ayudo a mostrar lo que hacés de una forma que se sienta propia.",
      descripcionAlCompartir: "Contenido, capacitaciones y encuentros para crecer desde un lugar auténtico.",
      imagen: null,
    },
    bandera: null,
    cabecera: {
      boton: { texto: "Charlemos", accion: { tipo: "whatsapp", mensaje: null } },
      logo: null,
    },
    pie: {
      nombre: "Sabrina Báez",
      descripcion:
        "Creadora de comunidad en Formosa. Contenido, capacitaciones y encuentros para crecer desde un lugar auténtico.",
      enlaces: [
        { texto: "@sabrinabaezj", icono: "instagram-logo", url: "https://instagram.com/sabrinabaezj" },
        { texto: "@sabrinabaezjuna", icono: "tiktok-logo", url: "https://tiktok.com/@sabrinabaezjuna" },
      ],
      nota: "Una marca que recién empieza, hecha para crecer.",
    },
    botonFlotante: { accion: { tipo: "whatsapp", mensaje: null } },
    // Su sitio no muestra precios: no escribe ninguno de los tres.
    textosDePrecios: { desde: "", aConsultar: "", promocionHasta: "" },
    // Tampoco muestra productos, así que no hay foto que explicar.
    textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" },
  },

  secciones: [
    {
      id: "sabrinaHero",
      tipo: "sabrinaHero",
      variante: "escenas",
      botonPrincipal: { texto: "Trabajemos juntas", accion: { tipo: "whatsapp", mensaje: null } },
      botonSecundario: { texto: "Ver lo que hago", accion: { tipo: "seccion", destino: "sabrinaPilares" } },
      escenas: [
        {
          etiqueta: "Formosa, Argentina",
          titulo: "creadora de\ncomunidad",
          copete:
            "Creo contenido para mostrar lo que hacés. Pero lo que más me importa es lo que pasa después: la comunidad que se arma alrededor.",
          imagen: { url: "/assets/hero-1.png", textoAlternativo: "Sabrina Báez" },
        },
        {
          etiqueta: "Contenido con intención",
          titulo: "tu marca,\ncomo es",
          copete:
            "Grabo en tu local, en tu día real. Sin montajes que no te representan, sin sonar a agencia.",
          imagen: { url: "/assets/hero-2.png", textoAlternativo: "Sabrina grabando contenido" },
        },
        {
          etiqueta: "Lo que queda",
          titulo: "personas que\nse acompañan",
          copete:
            "Detrás de cada reel hay algo más grande: gente que se anima, se conoce y crece junto a otras.",
          imagen: { url: "/assets/hero-3.png", textoAlternativo: "Sabrina Báez" },
        },
      ],
    },

    {
      id: "sobreMi",
      tipo: "sobreMi",
      variante: "fotoAlCostado",
      copete: "Hola, soy Sabrina",
      titulo: "Empecé creando, y descubrí que lo mío era ayudar a otras a animarse.",
      parrafos: [
        "Arranqué creando contenido y con mi propia marca de accesorios. En el camino me di cuenta de algo: lo que más disfruto no es la cámara, es ver a otra persona soltarse y mostrar lo que hace con orgullo.",
        "Hoy acompaño a marcas y a mujeres emprendedoras de Formosa a contar su historia de una forma que se sienta propia. Sin fórmulas, sin sonar a agencia. Con tiempo y con cariño.",
      ],
      imagen: { url: "/assets/hero-1.png", textoAlternativo: "Sabrina Báez" },
    },

    {
      id: "proposito",
      tipo: "proposito",
      variante: "frase",
      icono: "flower-lotus",
      texto:
        "No hago contenido para juntar likes. Lo hago para crear conexiones reales, para que algo cambie de verdad cuando nos encontramos.",
    },

    {
      id: "sabrinaPilares",
      tipo: "sabrinaPilares",
      variante: "mosaico",
      titulo: "Todo lo que hago",
      copete:
        "Cuatro formas de trabajar que se sostienen entre sí. El contenido abre la puerta, la comunidad es lo que queda.",
      pilares: [
        {
          icono: "video-camera",
          titulo: "Creación de contenido",
          descripcion:
            "Reels, carruseles y fotos que muestran tu marca como es. Grabo en tu local, en tu día real, sin montajes que no te representan.",
          nota: "la herramienta",
          lugar: "grande",
        },
        {
          icono: "chalkboard-simple",
          titulo: "Capacitaciones",
          descripcion: "Talleres para que aprendas a mostrar lo que hacés sin depender de nadie.",
          nota: null,
          lugar: "compacto",
        },
        {
          icono: "confetti",
          titulo: "Eventos",
          descripcion: "Encuentros pensados para que las personas conecten, no para llenar una sala.",
          nota: null,
          lugar: "compacto",
        },
        {
          icono: "users-three",
          titulo: "Comunidad",
          descripcion:
            "El lugar donde todo lo anterior se sostiene. No es una audiencia: son personas que se acompañan y crecen juntas.",
          nota: "lo que queda",
          lugar: "banda",
        },
      ],
    },

    {
      id: "sabrinaReels",
      tipo: "sabrinaReels",
      variante: "pasarela",
      titulo: "Mi contenido, en movimiento",
      copete: "Algunos de los reels que más disfruté hacer, para marcas, encuentros y días comunes.",
      textoDelEnlace: "Ver en Instagram",
      reels: [
        {
          titulo: "La Tarde Creativa, edición Florecer",
          descripcion: "Una tarde entera de mesas, flores y emprendedoras, contada en quince segundos.",
          video: { url: "/assets/reel-1.mp4" },
          imagen: {
            url: "/assets/reel-1.jpg",
            textoAlternativo: "Portada del reel: La Tarde Creativa, edición Florecer",
          },
          accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
        },
        {
          titulo: "Un sábado de feria en la costanera",
          descripcion: "Recorrí los puestos del Movimiento Emprendedor y me traje más de lo que pensaba.",
          video: { url: "/assets/reel-2.mp4" },
          imagen: {
            url: "/assets/reel-2.jpg",
            textoAlternativo: "Portada del reel: Un sábado de feria en la costanera",
          },
          accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
        },
        {
          titulo: "Detrás de un pack de contenido",
          descripcion: "Lo que no se ve: la luz, las pruebas y las tomas que quedaron afuera.",
          video: { url: "/assets/reel-3.mp4" },
          imagen: {
            url: "/assets/reel-3.jpg",
            textoAlternativo: "Portada del reel: Detrás de un pack de contenido",
          },
          accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
        },
        {
          titulo: "Coffee Date de marzo",
          descripcion: "Doce mujeres, una mesa larga y muchas ideas dando vueltas.",
          video: { url: "/assets/reel-4.mp4" },
          imagen: {
            url: "/assets/reel-4.jpg",
            textoAlternativo: "Portada del reel: Coffee Date de marzo",
          },
          accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
        },
        {
          titulo: "Tres looks para el otoño formoseño",
          descripcion: "Prendas livianas, porque acá el otoño dura poco.",
          video: { url: "/assets/reel-5.mp4" },
          imagen: {
            url: "/assets/reel-5.jpg",
            textoAlternativo: "Portada del reel: Tres looks para el otoño formoseño",
          },
          accion: { tipo: "enlace", url: "https://instagram.com/sabrinabaezj" },
        },
      ],
    },

    {
      id: "sabrinaPack",
      tipo: "sabrinaPack",
      variante: "destacado",
      etiqueta: "Para marcas",
      titulo: "Pack de Contenido",
      descripcion:
        "Una producción completa para tu local, pensada de principio a fin. Llego, grabo y te dejo todo listo para seguir usando.",
      incluye: [
        "Un reel pensado para tu marca",
        "Un carrusel para contar algo que importa",
        "Producción en tu local y tu horario",
        "Asesoramiento mientras grabamos",
        "Edición completa",
        "Un Drive con el material y recursos",
      ],
      cita: "Te llevás herramientas, no solo videos.",
      imagen: { url: "/assets/hero-2.png", textoAlternativo: "Sabrina grabando contenido" },
      boton: null,
    },

    {
      id: "comoTrabajo",
      tipo: "comoTrabajo",
      variante: "pasos",
      copete: "Cómo trabajo",
      titulo: "Mientras grabo, también te miro a vos.",
      pasos: [
        {
          numero: "i.",
          titulo: "Observo cómo comunica tu marca",
          descripcion:
            "Mientras armo las tomas, presto atención a cómo le hablás a tus clientes y qué es lo que te hace distinta.",
        },
        {
          numero: "ii.",
          titulo: "Anoto las oportunidades que pasan de largo",
          descripcion:
            "Esos detalles que ya tenés y no estás aprovechando: un ritual, un producto, una forma de atender que merece contarse.",
        },
        {
          numero: "iii.",
          titulo: "Te dejo ideas para seguir usando",
          descripcion:
            "Cuando me voy, te queda más que el material: una forma de comunicar que podés repetir sola.",
        },
      ],
    },

    {
      id: "sabrinaExperiencias",
      tipo: "sabrinaExperiencias",
      variante: "galeria",
      titulo: "Experiencias y encuentros",
      copete:
        "Cada encuentro nace de la misma idea: juntar personas que tienen algo para mostrar y darles un lugar lindo para hacerlo.",
      experiencias: [
        {
          titulo: "La Tarde Creativa",
          descripcion: "Tres ediciones: Bosque Encantado, Florecer y la primera de todas.",
          imagen: { url: "/assets/event-1.jpg", textoAlternativo: "La Tarde Creativa" },
        },
        {
          titulo: "Movimiento Emprendedor",
          descripcion: "Una tarde para conocernos entre emprendedoras de la ciudad.",
          imagen: { url: "/assets/event-2.jpg", textoAlternativo: "Movimiento Emprendedor" },
        },
      ],
      tituloTambienOrganizo: "También organizo",
      tambienOrganizo: [
        { icono: "coffee", texto: "Coffee Dates" },
        { icono: "flower", texto: "Ediciones temáticas" },
      ],
    },

    {
      id: "testimonios",
      tipo: "testimonios",
      variante: "destacadoYLista",
      titulo: "Lo que cuentan ellas",
      testimonios: [
        {
          cita: "Después de su producción nos empezaron a escribir clientes nuevos. Entendió de qué se trata el café antes de prender la cámara.",
          nombre: "Maca",
          rol: "Almendra Café",
          destacado: true,
        },
        {
          cita: "Me daba mucha vergüenza mostrarme. Sabri me ayudó a soltarme y hoy grabo mis propios reels.",
          nombre: "Caro",
          rol: "Boutique Lúa",
          destacado: false,
        },
        {
          cita: "No me llevé solo videos. Me llevé una forma de mostrar lo que hago todos los días.",
          nombre: "Lucía",
          rol: "Decó Hogar",
          destacado: false,
        },
      ],
    },

    {
      id: "marcas",
      tipo: "marcas",
      variante: "franja",
      copete: "Marcas formoseñas que confiaron",
      marcas: ["Almendra Café", "Boutique Lúa", "Decó Hogar", "Hotel del Río", "Florería Camalote"],
    },

    {
      id: "faq",
      tipo: "faq",
      variante: "acordeon",
      titulo: "Preguntas frecuentes",
      items: [
        {
          pregunta: "¿Trabajás solo en Formosa?",
          respuesta:
            "Sí, Formosa es mi lugar y donde mejor me muevo. También viajo a localidades cercanas si el proyecto lo necesita, lo charlamos según el caso.",
        },
        {
          pregunta: "¿Necesito tener todo listo antes de grabar?",
          respuesta:
            "Para nada. Parte de mi trabajo es ayudarte a ordenar la idea. Llegamos a la grabación con un plan, pero lo armamos juntas.",
        },
        {
          pregunta: "¿Qué pasa después de la producción?",
          respuesta:
            "Te queda un Drive con todo el material editado y recursos para seguir usando. La idea es que no dependas de mí para mostrar lo que hacés.",
        },
        {
          pregunta: "¿Hacés eventos para marcas?",
          respuesta:
            "Sí, desde encuentros chicos y cuidados hasta experiencias temáticas más grandes. Cada uno se piensa según lo que querés generar.",
        },
      ],
    },

    {
      id: "contacto",
      tipo: "contacto",
      variante: "formulario",
      titulo: "Contame qué tenés en mente",
      descripcion:
        "Una marca que querés mostrar, un evento que soñás, o simplemente las ganas de animarte. Escribime y lo charlamos.",
      formulario: {
        etiquetaNombre: "Tu nombre",
        etiquetaContacto: "WhatsApp o email",
        etiquetaMensaje: "Contame un poco",
        textoDelBoton: "Enviar mensaje",
      },
      confirmacion: {
        titulo: "Gracias, te leo pronto",
        texto: "Te respondo en cuanto pueda. Si es urgente,",
        textoDelEnlace: "escribime directo por WhatsApp",
      },
    },
  ],
};
