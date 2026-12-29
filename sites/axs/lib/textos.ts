/**
 * Todo texto que escribe el sitio de Axs: ningún `.tsx` escribe uno (un test lo exige). Los del recorrido del alta son del código
 * (D29, D57: cambian con el formulario, no con el negocio) y van en `alta`; los de los correos y las condiciones son parámetros del
 * CMS. Voseo, sin raya larga. El proyecto 7 suma acá los de sus páginas.
 */
export const TEXTOS_DEL_SITIO = {
  marca: "Axs",
  /** Para quien navega con teclado: salta la cabecera. */
  saltarAlContenido: "Saltar al contenido",
  /** El enlace que lleva la cabecera y el pie, siempre (Resolución 424/2020, D56 y D61). */
  arrepentimiento: "Botón de arrepentimiento",
  /** La etiqueta del marcador de la marca en la cabecera, para quien no ve el logotipo. */
  irAlInicio: "Axs, ir al inicio",
  /** El pie: el enlace a las condiciones del alta (D56). */
  condiciones: "Condiciones del alta",
  /** La etiqueta de la lista de enlaces fijos del pie. */
  enlacesLegales: "Enlaces legales",
  noEncontrado: "Esta página no existe.",
  /** Los textos del recorrido del alta: las tareas 14, 16 y 17 los suman. */
  alta: {
    titulo: "Armá tu sitio",
    bajada: "Contestá cuatro preguntas y mirá cómo queda. Pagás recién cuando lo ves armado.",
    /** Con la cookie `axs_alta` viva (DP6): la vista previa que quedó a medias. */
    seguir: {
      aviso: "Tenés una vista previa sin terminar.",
      enlace: "Seguir con mi vista previa",
    },
    /** La primera pregunta de quien no dijo qué plan quiere: los nombres, las descripciones y los precios salen de `obtenerPrecios`. */
    planes: {
      titulo: "¿Qué sitio querés?",
      accion: { generico: "Armar mi sitio", aMedida: "Contanos tu idea" },
      /** `{mensual}` y `{inicial}` son montos en pesos que escribe `lib/alta/precio.ts`. */
      precioMensual: "{mensual} por mes",
      precioConPagoInicial: "Pago inicial de {inicial} y {mensual} por mes",
    },
    /** El nombre de cada paso, para la barra de avance y para quien lee con un lector de pantalla. */
    avance: "Avance de las preguntas",
    pasos: {
      rubro: {
        nombre: "Rubro",
        pregunta: "¿A qué te dedicás?",
        ayuda: {
          marcaPersonal: "Para quien vende su trabajo o su nombre: una nutricionista, una fotógrafa, una profe de pilates.",
          perfumes: "Para quien vende perfumes: el catálogo, los precios y las promociones.",
        },
      },
      nombre: {
        nombre: "Tu nombre",
        pregunta: "¿Cómo te llamás?",
        etiqueta: "Nombre y apellido",
        ejemplo: "Lucía Benítez",
      },
      marca: {
        nombre: "Tu marca",
        pregunta: "¿Cómo se llama tu marca?",
        etiqueta: "Nombre de la marca",
        ejemplo: { marcaPersonal: "Lucía Benítez Nutrición", perfumes: "Aromas del Pilcomayo" },
        usarMiNombre: "Uso mi nombre",
      },
      colores: {
        nombre: "Colores",
        pregunta: "¿Qué colores te gustan?",
        ayuda: "Elegí hasta tres, o ninguno. La paleta que más se parezca es la que ves en tu sitio.",
        fondoOscuro: "Me gusta con fondo oscuro",
        fotosYLogo: "Las fotos y el logo los cargás después, desde tu panel.",
      },
    },
    navegacion: {
      siguiente: "Siguiente",
      volver: "Volver",
      crear: "Armar mi vista previa",
      esperando: "Un momento…",
      creando: "Armando tu vista previa…",
    },
    /** El campo trampa (D11): no lo ve nadie, pero un programa que llena todo lo llena. */
    trampa: "Sitio web",
    errores: {
      /** Cualquier falla que no sea un rechazo con mensaje propio del CMS: una caída, un 500, la red. */
      general: "No pudimos crear tu vista previa. Probá de nuevo en un rato.",
      consultaGeneral: "No pudimos mandar tu consulta. Probá de nuevo en un rato.",
      pruebaFallo: "No pudimos preparar el formulario. Probá de nuevo.",
      reintentar: "Probar de nuevo",
      /** Un 429 con `Retry-After`: `{segundos}` es lo que pidió esperar el CMS. */
      demasiadas: "Hiciste varios intentos seguidos. Esperá {segundos} segundos y probá de nuevo.",
      elegirRubro: "Elegí a qué te dedicás.",
      /** Un campo de la consulta que no vale y no tiene un mensaje propio del CMS (los campos ya limitan el largo). */
      campo: "Revisá este dato.",
    },
    /** El formulario breve: el del plan a medida y el del genérico cuando el alta está cerrada. */
    consulta: {
      titulo: { aMedida: "Contanos qué necesitás", generico: "Dejanos tus datos" },
      bajada: {
        aMedida: "Un sitio con diseño propio se arma conversando. Contanos de qué se trata y te escribimos.",
        generico: "Cuando haya lugar, o antes si lo pedís, te escribimos para armar tu sitio.",
      },
      nombre: { etiqueta: "Nombre y apellido", ejemplo: "Lucía Benítez" },
      marca: { etiqueta: "Nombre de tu marca (opcional)", ejemplo: "Aromas del Pilcomayo" },
      rubro: { etiqueta: "A qué te dedicás (opcional)", ejemplo: "Vendo perfumes por Instagram" },
      correo: { etiqueta: "Correo", ejemplo: "lucia@correo.com" },
      whatsapp: { etiqueta: "WhatsApp (opcional)", ejemplo: "370 4123456" },
      mensaje: { etiqueta: "Qué necesitás (opcional)" },
      /** Lo mismo que dice el CMS cuando no hay lugar (`MENSAJE_SIN_LUGAR_PARA_LA_VISTA_PREVIA`): también se muestra antes de que alguien lo pida. */
      sinLugar: "Ahora no podemos armar más vistas previas. Dejanos tus datos y te escribimos.",
      enviar: "Mandar consulta",
      enviando: "Mandando…",
      gracias: { titulo: "Recibimos tu consulta.", cuerpo: "Te escribimos al correo que dejaste." },
    },
    /** La pantalla cuando el CMS no responde: el límite de una página de Next es mostrar esto con un 500, que es lo que ve un buscador. */
    noRespondio: {
      titulo: "No pudimos cargar esta página.",
      cuerpo: "El problema es nuestro, no tuyo. Probá de nuevo en un momento.",
    },
  },
} as const;
