import type { TipoDeCatalogo } from "../catalogo/claves";
import type { ContenidoDeSitio, Medio, SeccionDe } from "../tipos";

/**
 * Los fixtures del molde de marca personal: una sección de cada tipo de catálogo en cuatro estados, para el muestrario
 * (la aplicación genérica las dibuja de a una, sin pedir nada al CMS) y para los tests, y `contenidoDeRocio`, el sitio de
 * muestra (diseño, sección 13), que crece con cada tarea de diseño. Los textos de `seccionesDeMuestra` no repiten los de la
 * plantilla del molde: el sitio de muestra se publica, y la carga le pone su generación para que la regla del texto de
 * ejemplo lo mire (D64).
 *
 * - `seccionesDeMuestra`: lo que escribiría un creador de verdad, con sus fotos.
 * - `seccionesMinimas`: el mínimo que el diseño de cada lista necesita y ningún campo opcional.
 * - `seccionesMaximas`: cada texto en su tope (`maxLength` del bloque del CMS) y cada lista con tope en su `maxRows`; un
 *   test del CMS lo ata (`topes-de-los-fixtures.test.ts`). Las listas de las siete secciones del proyecto 3 no tienen
 *   tope en su bloque: van con más elementos que el contenido de Sabrina.
 * - `seccionesSinFotos`: la de muestra con cada foto nula, como la arma la vista previa cuando falta una (silueta).
 *
 * Las fotos son las del muestrario por dirección relativa (`/muestrario/foto-<n>.png`, DP8): las crea la tarea 8 y nunca
 * se publican. Los enlaces van a `example.com`, un dominio reservado para ejemplos: una red inventada no puede caer en
 * la cuenta de otra persona. Los textos siguen las reglas anti-IA: voseo, nombres y números de Formosa, sin raya larga.
 */

/** Una sección de cada uno de los tipos `T`, con su forma del contrato. Los fixtures de cada molde recorren los suyos. */
export type SeccionesDe<T extends TipoDeCatalogo> = { readonly [K in T]: SeccionDe<K> };

/**
 * Los tipos de catálogo con fixture de marca personal: los trece de antes de las secciones de productos, que tienen los suyos
 * en `perfumes.ts` (D43 del molde de perfumerías).
 */
export const TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL = [
  "faq",
  "testimonios",
  "sobreMi",
  "contacto",
  "marcas",
  "comoTrabajo",
  "proposito",
  "portada",
  "galeria",
  "enlaces",
  "cifras",
  "propuestas",
  "contenidos",
] as const satisfies readonly TipoDeCatalogo[];

export type SeccionesDelMolde = SeccionesDe<(typeof TIPOS_CON_FIXTURE_DE_MARCA_PERSONAL)[number]>;

/** Una de las seis fotos del muestrario. */
function foto(numero: number, textoAlternativo: string): Medio {
  return { url: `/muestrario/foto-${numero}.png`, textoAlternativo };
}

/**
 * Una foto real de licencia libre de la muestra de Rocío (D7 del cierre del sitio de Axs): `/muestrario/marca-personal/rocio-<nombre>.webp`.
 * Los datos de prueba más abajo (mínimos, máximos) siguen con las seis del muestrario: son para probar los límites, no se muestran.
 */
function fotoDeRocio(nombre: string, textoAlternativo: string): Medio {
  return { url: `/muestrario/marca-personal/rocio-${nombre}.webp`, textoAlternativo };
}

const GARZAS = "Una garza blanca en el pasto, a la orilla del agua";
const PALMARES = "Camino de tierra entre dos filas de palmeras altas, con el cielo azul";
const FERIA = "Mesa de una feria con frascos de miel y gente que pasa por detrás";
const CANOA = "Canoa de madera en el agua clara de la costa de una laguna";

/** Un enlace de ejemplo: nunca la cuenta de alguien. */
function enlace(camino: string): { tipo: "enlace"; url: string } {
  return { tipo: "enlace", url: `https://example.com/rocio-por-el-norte/${camino}` };
}

const WHATSAPP = { tipo: "whatsapp", mensaje: null } as const;

/**
 * Un texto de exactamente `largo` caracteres: `base` repetida y cortada. Si el corte cae en un espacio, el último
 * carácter pasa a ser un punto: un texto que termina en espacio parece un error del fixture.
 */
export function aLargo(base: string, largo: number): string {
  let texto = base;
  while (texto.length < largo) texto = `${texto} ${base}`;
  texto = texto.slice(0, largo);
  return texto.endsWith(" ") ? `${texto.slice(0, -1)}.` : texto;
}

/** `cantidad` elementos armados con su posición (desde 1). */
export function varios<T>(cantidad: number, armar: (posicion: number) => T): T[] {
  return Array.from({ length: cantidad }, (_, indice) => armar(indice + 1));
}

const FRASE = "Recorro Formosa de punta a punta y cuento lo que encuentro en cada pueblo";

export const seccionesDeMuestra: SeccionesDelMolde = {
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: "Preguntas frecuentes",
    items: [
      { pregunta: "¿Viajás a cualquier localidad?", respuesta: "Sí, a toda la provincia. Si es lejos de la capital, sumamos el traslado al presupuesto." },
      { pregunta: "¿Cuánto tarda un reel?", respuesta: "Lo grabo en un día y te lo paso para revisar a los tres días." },
      { pregunta: "¿Puedo usar el video en mis redes?", respuesta: "Claro. Lo publicamos juntas y después es tuyo." },
    ],
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: "Lo que dicen las marcas",
    testimonios: [
      {
        cita: "Después del reel de la fiesta del pomelo nos escribieron de Clorinda y de Asunción para hacer pedidos.",
        nombre: "Norma G.",
        rol: "Mieles del Bañado",
        destacado: true,
      },
      { cita: "Vino a Herradura un sábado y el domingo ya teníamos reservas para el mes.", nombre: "Hugo B.", rol: "Cabañas El Remanso", destacado: false },
      { cita: "Entendió lo que queríamos contar sin que tuviéramos que explicarle mucho.", nombre: "Carla R.", rol: "Café de la Costanera", destacado: false },
    ],
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "Sobre mí",
    titulo: "Soy Rocío y cuento el norte de Formosa con una cámara en la mano",
    parrafos: [
      "Nací en Clorinda y desde 2021 recorro la provincia para mostrar lo que pasa lejos de la capital: el Bañado La Estrella al amanecer, la Laguna Oca un domingo, la fiesta del pomelo en Laguna Blanca.",
      "Trabajo con negocios chicos que quieren que se los conozca más allá de su pueblo.",
    ],
    imagen: fotoDeRocio("sobre-mi", "Rocío de perfil mirando la pantalla de su cámara, con las lomas entre la bruma detrás"),
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: "Contame qué querés mostrar",
    descripcion: "Escribime con la idea, la fecha y dónde queda tu negocio. Te contesto en el día.",
    formulario: {
      etiquetaNombre: "Tu nombre",
      etiquetaContacto: "WhatsApp o correo",
      etiquetaMensaje: "Qué te gustaría contar",
      textoDelBoton: "Enviar mensaje",
    },
    confirmacion: {
      titulo: "Gracias, ya me llegó",
      texto: "Te escribo hoy mismo para ver fechas.",
      textoDelEnlace: "Seguir la charla por WhatsApp",
    },
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: "Negocios que ya confiaron en mí",
    marcas: ["Mieles del Bañado", "Cabañas El Remanso", "Café de la Costanera", "Almacén Ñandubay"],
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: "Cómo trabajo",
    titulo: "Así armamos cada video",
    pasos: [
      { numero: "01", titulo: "Charlamos por WhatsApp", descripcion: "Me contás qué vendés y qué te gustaría que vea la gente de afuera." },
      { numero: "02", titulo: "Paso un día con ustedes", descripcion: "Llego temprano, grabo el trabajo de todos los días y pregunto mucho." },
      { numero: "03", titulo: "Sale en las dos cuentas", descripcion: "Lo revisás, lo ajustamos y lo publicamos el mismo fin de semana." },
    ],
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "sun",
    texto: "Que alguien de Formosa capital tenga ganas de ir a Ingeniero Juárez un fin de semana.",
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "retratoAlCostado",
    copete: "Formosa, Argentina",
    titulo: "Hola, soy Rocío.",
    bajada: "Cuento lo que pasa en el interior de Formosa con fotos, videos y muchas ganas de probar cosas nuevas.",
    botonPrincipal: { texto: "Escribime", accion: WHATSAPP },
    botonSecundario: { texto: "Conocé mi trabajo", accion: { tipo: "seccion", destino: "propuestas" } },
    imagen: fotoDeRocio("portada", "Rocío sonriendo con la cámara en las manos, con las lomas entre la bruma detrás"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: "Por el interior",
    fotos: [
      { imagen: fotoDeRocio("galeria-garzas", GARZAS), leyenda: "Bañado La Estrella, a las seis de la mañana" },
      { imagen: fotoDeRocio("galeria-camino-palmares", PALMARES), leyenda: "Un camino de tierra entre palmares" },
      { imagen: fotoDeRocio("galeria-feria-miel", FERIA), leyenda: null },
      { imagen: fotoDeRocio("galeria-canoa", CANOA), leyenda: "Laguna Oca, un domingo" },
      { imagen: fotoDeRocio("galeria-atardecer-rio", "Atardecer de nubes naranjas y violetas reflejado en el agua quieta"), leyenda: "El último sol sobre el agua" },
    ],
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: "Dónde encontrarme",
    bajada: "Mis redes, el último video y la forma más rápida de escribirme.",
    imagen: null,
    enlaces: [
      { texto: "Escribime por WhatsApp", icono: "whatsapp-logo", accion: WHATSAPP, destacado: true },
      { texto: "Instagram", icono: "instagram-logo", accion: enlace("instagram"), destacado: false },
      { texto: "TikTok", icono: "tiktok-logo", accion: enlace("tiktok"), destacado: false },
      { texto: "El video del Bañado", icono: "youtube-logo", accion: enlace("video-del-banado"), destacado: false },
    ],
  },
  cifras: {
    id: "cifras",
    tipo: "cifras",
    variante: "franja",
    titulo: "En números",
    cifras: [
      { valor: "12,8 mil", etiqueta: "seguidores en Instagram", icono: "instagram-logo" },
      { valor: "4.300", etiqueta: "reproducciones promedio por reel", icono: "play" },
      { valor: "17", etiqueta: "localidades recorridas este año", icono: "map-pin" },
    ],
    nota: "Datos de noviembre de 2026",
  },
  propuestas: {
    id: "propuestas",
    tipo: "propuestas",
    variante: "destacadaYLista",
    titulo: "Qué te propongo",
    bajada: "Tres formas de trabajar juntas. Si querés otra cosa, la armamos.",
    propuestas: [
      {
        nombre: "Reel con visita al local",
        descripcion: "Voy a tu negocio, grabo cómo trabajan y armo un reel de un minuto para tus redes y las mías.",
        incluye: ["Un día de grabación", "Un reel de hasta 60 segundos", "Tres historias el día de la visita"],
        precio: { monto: 85000, desde: true, promocional: null, promocionHasta: null },
        destacada: true,
        boton: { texto: "Quiero este", accion: { tipo: "whatsapp", mensaje: "Hola Rocío, me interesa el reel con visita." } },
      },
      {
        nombre: "Historias de un día",
        descripcion: "Te acompaño una jornada y la cuento en historias.",
        incluye: ["Diez historias", "Una mención fija en destacadas"],
        precio: { monto: 40000, desde: false, promocional: null, promocionHasta: null },
        destacada: false,
        boton: null,
      },
      {
        nombre: "Cobertura de un evento",
        descripcion: "Para ferias, aperturas y fiestas del pueblo.",
        incluye: [],
        precio: { monto: null, desde: false, promocional: null, promocionHasta: null },
        destacada: false,
        boton: { texto: "Consultar", accion: WHATSAPP },
      },
    ],
  },
  contenidos: {
    id: "contenidos",
    tipo: "contenidos",
    variante: "tira",
    titulo: "Lo último que publiqué",
    bajada: "Algunos de los videos que más se compartieron este año.",
    piezas: [
      { portada: fotoDeRocio("galeria-garzas", GARZAS), titulo: "Un amanecer en el Bañado La Estrella", red: "instagram", accion: enlace("amanecer-en-el-banado") },
      { portada: fotoDeRocio("galeria-camino-palmares", PALMARES), titulo: "Ruta 81 sin apuro", red: "tiktok", accion: enlace("ruta-81") },
      { portada: fotoDeRocio("galeria-canoa", CANOA), titulo: "Qué hacer un domingo en la Laguna Oca", red: "youtube", accion: enlace("laguna-oca") },
      { portada: fotoDeRocio("galeria-feria-miel", FERIA), titulo: "La feria de La Paz", red: "otra", accion: enlace("feria-de-la-paz") },
    ],
  },
};

export const seccionesMinimas: SeccionesDelMolde = {
  faq: { id: "faq", tipo: "faq", variante: "acordeon", titulo: "Preguntas", items: [{ pregunta: "¿Viajás al interior?", respuesta: "Sí." }] },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: "Opiniones",
    testimonios: [{ cita: "Muy bueno.", nombre: "Ana", rol: "Vivero", destacado: false }],
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: "Sobre mí",
    titulo: "Soy Rocío",
    parrafos: ["Cuento Formosa."],
    imagen: foto(1, "Rocío"),
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: "Escribime",
    descripcion: "Te contesto en el día.",
    formulario: { etiquetaNombre: "Nombre", etiquetaContacto: "Contacto", etiquetaMensaje: "Mensaje", textoDelBoton: "Enviar" },
    confirmacion: { titulo: "Gracias", texto: "Ya me llegó.", textoDelEnlace: "Ir a WhatsApp" },
  },
  marcas: { id: "marcas", tipo: "marcas", variante: "franja", copete: "Marcas", marcas: ["Dulces del Oeste"] },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: "Cómo trabajo",
    titulo: "Así",
    pasos: [{ numero: "01", titulo: "Hablamos", descripcion: "Me contás tu idea." }],
  },
  proposito: { id: "proposito", tipo: "proposito", variante: "frase", icono: "heart", texto: "Contar Formosa." },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "retratoAlCostado",
    copete: null,
    titulo: "Rocío",
    bajada: "Viajes por Formosa.",
    botonPrincipal: { texto: "Escribime", accion: WHATSAPP },
    botonSecundario: null,
    imagen: foto(2, "Rocío"),
    enfasis: null,
    giro: null,
    textos: { pausar: "Pausar el giro", seguir: "Seguir el giro", verElGiro: "Ver el giro" },
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: null,
    fotos: [
      { imagen: foto(3, "Garzas en el bañado"), leyenda: null },
      { imagen: foto(4, "Camino entre palmares"), leyenda: null },
      { imagen: foto(5, "Feria de La Paz"), leyenda: null },
    ],
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: null,
    bajada: null,
    imagen: null,
    enlaces: [{ texto: "Instagram", icono: "instagram-logo", accion: enlace("instagram"), destacado: false }],
  },
  cifras: {
    id: "cifras",
    tipo: "cifras",
    variante: "franja",
    titulo: null,
    cifras: [
      { valor: "12,8 mil", etiqueta: "seguidores", icono: null },
      { valor: "17", etiqueta: "localidades", icono: null },
    ],
    nota: null,
  },
  propuestas: {
    id: "propuestas",
    tipo: "propuestas",
    variante: "destacadaYLista",
    titulo: "Propuestas",
    bajada: null,
    propuestas: [{ nombre: "Un reel", descripcion: "Grabo tu negocio.", incluye: [], precio: null, destacada: false, boton: null }],
  },
  contenidos: {
    id: "contenidos",
    tipo: "contenidos",
    variante: "tira",
    titulo: "Videos",
    bajada: null,
    piezas: [
      { portada: foto(3, "Garzas"), titulo: "El bañado", red: "instagram", accion: enlace("banado") },
      { portada: foto(4, "Palmares"), titulo: "La ruta", red: "tiktok", accion: enlace("ruta") },
    ],
  },
};

export const seccionesMaximas: SeccionesDelMolde = {
  faq: {
    id: "faq",
    tipo: "faq",
    variante: "acordeon",
    titulo: aLargo("Preguntas que me hacen las marcas", 40),
    items: varios(8, (n) => ({ pregunta: aLargo(`¿Pregunta ${n} sobre cómo trabajo en el interior?`, 90), respuesta: aLargo(FRASE, 280) })),
  },
  testimonios: {
    id: "testimonios",
    tipo: "testimonios",
    variante: "destacadoYLista",
    titulo: aLargo("Lo que dicen los negocios de Formosa", 40),
    testimonios: varios(6, (n) => ({
      cita: aLargo("Con el video de la feria de La Paz vendimos los alfajores de toda la semana en dos días", 260),
      nombre: aLargo("Mirta Inés Ríos Bado", 20),
      rol: aLargo("Dulces del Oeste de Laguna Blanca", 30),
      destacado: n === 1,
    })),
  },
  sobreMi: {
    id: "sobreMi",
    tipo: "sobreMi",
    variante: "fotoAlCostado",
    copete: aLargo("Sobre mí y lo que hago", 40),
    titulo: aLargo("Soy Rocío Villalba y cuento el norte de Formosa con una cámara en la mano", 140),
    parrafos: varios(4, () => aLargo(FRASE, 410)),
    imagen: foto(1, "Rocío con la cámara en el muelle del Bañado La Estrella"),
  },
  contacto: {
    id: "contacto",
    tipo: "contacto",
    variante: "formulario",
    titulo: aLargo("Contame qué querés mostrar de tu negocio", 60),
    descripcion: aLargo("Escribime con la idea, la fecha y dónde queda tu negocio", 230),
    formulario: {
      etiquetaNombre: aLargo("Tu nombre completo", 20),
      etiquetaContacto: aLargo("Tu WhatsApp o tu correo electrónico", 40),
      etiquetaMensaje: aLargo("Qué te gustaría contar", 30),
      textoDelBoton: aLargo("Enviar el mensaje a Rocío", 30),
    },
    confirmacion: {
      titulo: aLargo("Gracias, ya me llegó tu mensaje", 50),
      texto: aLargo("Te escribo hoy mismo para ver fechas", 90),
      textoDelEnlace: aLargo("Seguir la charla por WhatsApp", 60),
    },
  },
  marcas: {
    id: "marcas",
    tipo: "marcas",
    variante: "franja",
    copete: aLargo("Negocios de toda la provincia que ya confiaron en mí", 70),
    marcas: varios(10, (n) => aLargo(`Almacén de Ramos Generales ${n}`, 40)),
  },
  comoTrabajo: {
    id: "comoTrabajo",
    tipo: "comoTrabajo",
    variante: "pasos",
    copete: aLargo("Cómo trabajo con vos", 30),
    titulo: aLargo("De la primera charla al video publicado en tus redes", 80),
    pasos: varios(5, (n) => ({
      numero: aLargo(`Paso ${n}`, 10),
      titulo: aLargo("Hablamos de lo que querés mostrar", 90),
      descripcion: aLargo(FRASE, 240),
    })),
  },
  proposito: {
    id: "proposito",
    tipo: "proposito",
    variante: "frase",
    icono: "sun",
    texto: aLargo("Que alguien de la capital tenga ganas de ir a Ingeniero Juárez un fin de semana", 260),
  },
  portada: {
    id: "portada",
    tipo: "portada",
    variante: "retratoAlCostado",
    copete: aLargo("Formosa, Argentina, de punta a punta", 40),
    titulo: aLargo("Hola, soy Rocío y cuento el interior de Formosa", 60),
    bajada: aLargo("Cuento lo que pasa en el interior de Formosa con fotos, videos y muchas ganas de probar cosas nuevas", 140),
    botonPrincipal: { texto: aLargo("Escribime por WhatsApp", 28), accion: WHATSAPP },
    botonSecundario: { texto: aLargo("Conocé mi trabajo y mis viajes", 28), accion: { tipo: "seccion", destino: "sobreMi" } },
    imagen: foto(2, "Rocío sonriendo frente a la Laguna Oca"),
    enfasis: aLargo("Hola, soy Rocío y cuento el interior de Formosa", 24),
    giro: null,
    textos: { pausar: aLargo("Pausar el giro", 24), seguir: aLargo("Seguir el giro", 24), verElGiro: aLargo("Ver el giro", 24) },
  },
  galeria: {
    id: "galeria",
    tipo: "galeria",
    variante: "mosaico",
    titulo: aLargo("Por el interior de Formosa, pueblo por pueblo", 60),
    fotos: varios(12, (n) => ({ imagen: foto(((n - 1) % 6) + 1, `Foto ${n} del viaje por el interior`), leyenda: aLargo("Bañado La Estrella, a las seis de la mañana", 80) })),
  },
  enlaces: {
    id: "enlaces",
    tipo: "enlaces",
    variante: "lista",
    titulo: aLargo("Dónde encontrarme y cómo escribirme", 60),
    bajada: aLargo("Mis redes, el último video y la forma más rápida de escribirme", 140),
    imagen: null,
    enlaces: varios(10, (n) => ({ texto: aLargo(`Enlace ${n} a una de mis redes`, 40), icono: "link", accion: enlace(`enlace-${n}`), destacado: n === 1 })),
  },
  cifras: {
    id: "cifras",
    tipo: "cifras",
    variante: "franja",
    titulo: aLargo("En números, desde que empecé a viajar", 60),
    cifras: varios(5, () => ({ valor: aLargo("1,2 millones", 12), etiqueta: aLargo("reproducciones promedio por reel en Instagram", 60), icono: "chart-line-up" })),
    nota: aLargo("Datos de noviembre de 2026, sacados de las estadísticas de cada red", 120),
  },
  propuestas: {
    id: "propuestas",
    tipo: "propuestas",
    variante: "destacadaYLista",
    titulo: aLargo("Qué te propongo para mostrar tu negocio", 60),
    bajada: aLargo("Formas de trabajar juntas. Si querés otra cosa, la armamos", 160),
    propuestas: varios(4, (n) => ({
      nombre: aLargo(`Propuesta ${n} con visita al local`, 50),
      descripcion: aLargo(FRASE, 200),
      incluye: varios(6, () => aLargo("Un día de grabación en tu negocio", 80)),
      precio: { monto: 1250000, desde: n % 2 === 0, promocional: null, promocionHasta: null },
      destacada: n === 1,
      boton: { texto: aLargo("Quiero esta propuesta para mi negocio", 40), accion: WHATSAPP },
    })),
  },
  contenidos: {
    id: "contenidos",
    tipo: "contenidos",
    variante: "tira",
    titulo: aLargo("Lo último que publiqué en mis redes", 60),
    bajada: aLargo("Algunos de los videos que más se compartieron este año", 140),
    piezas: varios(8, (n) => ({
      portada: foto(((n - 1) % 6) + 1, `Portada del video ${n}`),
      titulo: aLargo("Un amanecer en el Bañado La Estrella", 60),
      red: "instagram",
      accion: enlace(`video-${n}`),
    })),
  },
};

export const seccionesSinFotos: SeccionesDelMolde = {
  ...seccionesDeMuestra,
  sobreMi: { ...seccionesDeMuestra.sobreMi, imagen: null },
  portada: { ...seccionesDeMuestra.portada, imagen: null },
  galeria: { ...seccionesDeMuestra.galeria, fotos: seccionesDeMuestra.galeria.fotos.map((elemento) => ({ ...elemento, imagen: null })) },
  contenidos: { ...seccionesDeMuestra.contenidos, piezas: seccionesDeMuestra.contenidos.piezas.map((pieza) => ({ ...pieza, portada: null })) },
};

/**
 * El sitio de muestra: Rocío Villalba, creadora de contenido de viajes por el interior de Formosa, con su marca «Rocío
 * por el Norte» (diseño, sección 13). Sus textos están escritos a mano (no son la plantilla). Muestra cada sección de
 * catálogo que tiene componente, todas visibles, con la portada primera (es obligatoria); cada tarea de diseño le suma la
 * suya. Con la tarea 14 muestra las trece, y el botón secundario de la portada lleva a las propuestas (D51). El pie no
 * lleva enlaces: una red inventada se leería como de alguien real.
 */
export const contenidoDeRocio: ContenidoDeSitio = {
  slug: "rocio-villalba",
  ajustes: {
    nombre: "Rocío Villalba",
    molde: "marcaPersonal",
    paleta: "lapacho",
    estiloDeAnimacion: "suave",
    urlDelSitio: null,
    // No es el WhatsApp de ejemplo de la plantilla (`5493704000000`): el sitio de muestra no publica nada de ejemplo (D64).
    datosDeContacto: { whatsapp: "5493704000001", ubicacion: "Formosa, Argentina", localidad: "Clorinda", codigoDePais: "AR" },
    seo: {
      titulo: "Rocío Villalba · Viajes por el interior de Formosa",
      descripcion: "Fotos y videos del interior de Formosa para negocios que quieren que se los conozca más allá de su pueblo.",
      descripcionAlCompartir: null,
      imagen: null,
    },
    bandera: null,
    cabecera: { boton: { texto: "Escribime", accion: WHATSAPP }, logo: null },
    pie: {
      nombre: "Rocío por el Norte",
      descripcion: "Viajes, ferias y negocios del interior de Formosa, contados de cerca.",
      enlaces: [],
      nota: "Fotos y textos de Rocío Villalba.",
    },
    botonFlotante: { accion: WHATSAPP },
    textosDePrecios: { desde: "Desde", aConsultar: "A consultar", promocionHasta: "Hasta el {fecha}" },
    // Su molde no muestra productos, así que no tiene fotos ilustrativas que explicar.
    textosDeFotos: { ilustrativa: "", ilustrativaDetalle: "" },
  },
  secciones: [
    seccionesDeMuestra.portada,
    seccionesDeMuestra.sobreMi,
    seccionesDeMuestra.cifras,
    seccionesDeMuestra.propuestas,
    seccionesDeMuestra.galeria,
    seccionesDeMuestra.contenidos,
    seccionesDeMuestra.proposito,
    seccionesDeMuestra.comoTrabajo,
    seccionesDeMuestra.testimonios,
    seccionesDeMuestra.marcas,
    seccionesDeMuestra.faq,
    seccionesDeMuestra.enlaces,
    seccionesDeMuestra.contacto,
  ],
};
