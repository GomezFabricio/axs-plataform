/**
 * Todo texto que escribe el sitio de Axs: ningún `.tsx` escribe uno (un test lo exige). Los del recorrido del alta son del código
 * (D29, D57: cambian con el formulario, no con el negocio) y van en `alta`; los de los correos y las condiciones son parámetros del
 * CMS. Voseo, sin raya larga. El proyecto 7 suma acá los de sus páginas (`vidriera`).
 */
/**
 * El correo y el WhatsApp de ejemplo de Axs (D111 f, D112): el número es el de las plantillas, que no es de nadie. Los usa el botón de
 * arrepentimiento hasta que Fabricio pase los reales; con la señal de indexar (`INDEXAR_SITIO_DE_AXS=1`), la página se niega a armarse
 * mientras sigan siendo estos (`comprobarElContactoDeAxs`). Para publicar, se escriben los reales en `formularioDeArrepentimiento` y esto
 * queda solo para la comprobación.
 */
export const CONTACTO_DE_EJEMPLO = { correo: "hola@axs.com.ar", whatsapp: "5493704000000" } as const;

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
  /**
   * Lo que se ve si falla un layout raíz (`app/global-error.tsx`): no viene del CMS, que puede ser lo que falló. Sin contar qué pasó.
   */
  errorGlobal: {
    mensaje: "No pudimos mostrar esta página.",
    reintentar: "Volver a intentar",
  },
  /**
   * Lo único que escribe la vidriera fuera del CMS (D48): los nombres de sus listas de enlaces, para quien lee con un lector de pantalla.
   * Las entradas del menú y del pie son del CMS (la `etiquetaDelMenu` de cada sección, el título del contacto y de cada documento).
   */
  vidriera: {
    menu: "Principal",
    enlacesDelPie: "El sitio",
    /** Delante de la fecha de la última revisión de un documento legal (`actualizadoEl`, del CMS). */
    actualizadoEl: "Actualizado el",
  },
  /**
   * La página del botón de arrepentimiento (`RUTA_DEL_ARREPENTIMIENTO`, tarea 12b del proyecto 7, D48): sus textos van en el código porque
   * la página se dibuja sin el CMS. El documento `arrepentimiento` de `axsLegales`, si llega, va debajo y es del CMS. El texto del enlace
   * de la cabecera y del pie es `arrepentimiento`, de arriba.
   */
  formularioDeArrepentimiento: {
    /**
     * El `h1` y la pestaña. Es el título de las páginas del arrepentimiento del CMS (la que responde sin JavaScript), y no el del enlace: el
     * documento de abajo se titula como el enlace y la página no repite el mismo título dos veces.
     */
    titulo: "Arrepentimiento de la contratación",
    /** Para los buscadores y las redes. */
    descripcion: "Pedí el arrepentimiento de tu contratación con Axs sin entrar al panel: dejá tu correo y tu sitio, y te mandamos el código del trámite.",
    /** `{plazo}` es `plazoConDias` o, si el CMS no dice el plazo, `plazoSinDato`. */
    plazo: "Tenés {plazo} desde tu primer pago para arrepentirte de tu contratación, sin explicar el motivo.",
    /** `{dias}` es el parámetro `cobros.diasDeArrepentimiento`, que llega con los precios públicos (D111). */
    plazoConDias: "{dias} días corridos",
    /**
     * Sin el dato (el CMS no responde): el mínimo que fija la ley (artículo 34 de la Ley 24.240), por debajo del cual el parámetro no se
     * puede guardar. Es cierto con cualquier valor del parámetro, y no inventa uno.
     */
    plazoSinDato: "al menos 10 días corridos",
    instrucciones: "Escribí el correo con que pagaste y el nombre o la dirección de tu sitio. Te mandamos un correo con el código del trámite para que lo confirmes.",
    correo: { etiqueta: "Correo con que pagaste", ejemplo: "lucia@correo.com" },
    sitio: { etiqueta: "Tu sitio", ayuda: "El nombre o la dirección. Por ejemplo: Lucía Benítez Nutrición." },
    enviar: "Pedir el arrepentimiento",
    enviando: "Mandando…",
    errores: {
      correo: "Escribí el correo completo, por ejemplo lucia@correo.com.",
      sitio: "Escribí el nombre o la dirección de tu sitio.",
      /** Cualquier falla que no sea un 429: la red, un 500. */
      red: "No pudimos mandar tu pedido. Probá de nuevo en unos minutos.",
      demasiados: "Hiciste muchos pedidos seguidos. Probá de nuevo en un rato.",
    },
    /** Lo que se ve sin JavaScript (en el `<noscript>`) y con el error de red: otros dos caminos, sin el panel (que pide iniciar sesión). */
    otrosCaminos: "También podés pedirlo por correo o por WhatsApp:",
    /**
     * **Pendiente de Fabricio (D112):** el correo y el WhatsApp reales de Axs. Hoy son los de ejemplo, y el build con la señal de indexar no
     * pasa. El texto del WhatsApp se escribe a mano, como se lee: sus cifras tienen que ser las de `numero`, y la guarda lo mira (D124).
     */
    correoDeAxs: CONTACTO_DE_EJEMPLO.correo,
    whatsappDeAxs: { numero: CONTACTO_DE_EJEMPLO.whatsapp, texto: "WhatsApp: +54 9 370 400-0000" },
  },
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
          comercios: "Para quien muestra productos o servicios con precio: una tienda de ropa, una zapatería, una barbería.",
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
        ejemplo: { marcaPersonal: "Lucía Benítez Nutrición", perfumes: "Aromas del Pilcomayo", comercios: "Calzados del Puerto" },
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
    /** La pantalla de `/alta/<clave>`: la vista previa y, al costado, el pago (tarea 16). */
    vista: {
      /** El título del marco que enmarca la vista (para quien lee con un lector de pantalla). */
      titulo: "Tu vista previa",
      marco: "Vista previa de tu sitio",
      sinVista: "No pudimos mostrar tu vista previa ahora. Recargá la página para verla.",
      /** `{direccion}` es la que va a tener el sitio, sin el esquema. */
      direccion: "Tu sitio va a estar en {direccion}",
      /** Hasta cuándo se guarda; `{fecha}` en hora de Argentina. Cambia cuando volver a mirar la reabre (D46, D60). */
      vence: "Tu vista previa se guarda hasta el {fecha}.",
      paletas: { leyenda: "Paleta de colores" },
      /** `{nombre}` es el de la paleta, del catálogo. */
      paletaCambiada: "Paleta cambiada: {nombre}.",
      paletaCambiando: "Cambiando la paleta…",
      paletaNoSePudo: "No pudimos cambiar la paleta. Probá de nuevo.",
    },
    /** Lo que se ve con una clave que no vale: vencida, ya pagada, de otra persona o inventada (siempre la misma pantalla). */
    enlaceVencido: {
      titulo: "Este enlace venció o no existe.",
      cuerpo: "Las vistas previas duran unos días. Armá otra en un minuto, con las mismas cuatro preguntas.",
      accion: "Armar otra vista previa",
    },
    pago: {
      titulo: "Tu pago",
      periodicidad: {
        leyenda: "Cada cuánto pagás",
        mensual: "Mensual",
        anual: "Anual",
        montoMensual: "{monto} por mes",
        montoAnual: "{monto} por año",
        ahorro: "Ahorrás {monto}",
      },
      cupon: { etiqueta: "Cupón (opcional)", ejemplo: "Tu código" },
      total: {
        hoy: "Total de hoy",
        calculando: "Calculando el total…",
        calculandoEnLaFranja: "Calculando…",
        siguienteMensual: "Después, {monto} por mes",
        siguienteAnual: "Después, {monto} por año",
        cuponAplicado: "Cupón {codigo} aplicado.",
      },
      medio: {
        leyenda: "Cómo pagás",
        automatico: "Tarjeta o Mercado Pago",
        automaticoAyuda: "Se cobra solo, cada período.",
        transferencia: "Transferencia",
        transferenciaAyuda: "Transferís vos y Axs lo confirma en el día hábil.",
      },
      correo: { etiqueta: "Correo para tus accesos", ayuda: "Te mandamos los accesos acá.", ejemplo: "lucia@correo.com" },
      condiciones: { acepto: "Leí y acepto ", enlace: "las condiciones" },
      pagar: "Pagar",
      probarDeNuevo: "Probar de nuevo",
      pagando: "Un momento…",
      confirmar: {
        /** `{correo}` es el que escribió la persona, entero: es la única revisión de una dirección que nadie verificó. */
        pregunta: "¿Está bien escrito? Te mandamos los accesos a {correo}.",
        si: "Sí, está bien",
        corregir: "Corregir",
      },
      llevandoAMercadoPago: "Te llevamos a Mercado Pago…",
      /** La transferencia que Axs rechazó: lo que escribió Axs (`{motivo}`) y cómo seguir. Sin motivo (un reembolso, un contracargo) va el título general. */
      rechazo: {
        titulo: "No pudimos confirmar tu transferencia.",
        tituloGeneral: "No pudimos confirmar tu pago.",
        motivo: "Motivo: {motivo}",
        seguir: "Podés probar de nuevo con transferencia o con tarjeta.",
      },
      transferenciaEnCurso: "Tenés una transferencia en curso. Para ver los datos otra vez, elegí Transferencia y tocá Pagar.",
      noSePudoCotizar: "No pudimos calcular el total. Recargá la página y probá de nuevo.",
      errores: { general: "No pudimos iniciar el pago. Escribinos." },
      cerrar: "Cerrar",
    },
    transferencia: {
      /** `{monto}` es el que cobra el CMS, no el que se mostró. */
      titulo: "Transferí {monto}",
      datos: "Datos para transferir",
      /** `{fecha}` es la hora de Argentina. */
      vence: "Tenés tiempo hasta el {fecha}.",
      yaTransferi: "Ya transferí",
      etiqueta: "Desde qué banco y a qué hora transferiste",
      avisar: "Avisar a Axs",
      avisando: "Avisando…",
      avisado: "Ya nos avisaste. Axs la confirma en el día hábil y te llegan los accesos por correo.",
      noSePudo: "No pudimos avisar de tu transferencia. Probá de nuevo.",
      cambiarElMedio: "Elegir otro medio de pago",
    },
    /** La vuelta del pago, `/alta/listo/<referencia>` (tarea 17): lo que dice cada estado del CMS, y nada más que eso. */
    vuelta: {
      titulo: "Tu pago",
      /** Antes de la primera respuesta del CMS, y sin JavaScript: no se afirma ningún estado. */
      revisando: "Revisando tu pago…",
      sinJavaScript: "Para ver cómo sigue tu pago, activá JavaScript en tu navegador.",
      esperandoPago: "Estamos esperando que se confirme tu pago. Esta página se actualiza sola.",
      esperandoTransferencia: "Tu transferencia está esperando la confirmación de Axs. Axs la confirma en el día hábil y te llegan los accesos por correo.",
      /** `{correo}` es el que devuelve el CMS, con la parte del medio tapada (`l***@correo.com`). */
      pagado: "Tu pago está confirmado. Estamos mandando tus accesos a {correo}.",
      pagadoSinCorreo: "Tu pago está confirmado. Estamos mandando tus accesos.",
      accesosEnviados: "Te mandamos los accesos a {correo}.",
      accesosEnviadosSinCorreo: "Te mandamos los accesos por correo.",
      revisarNoDeseado: "Si no los ves en unos minutos, revisá la carpeta de correo no deseado.",
      accesosDemorados: "Hubo una demora con tus accesos. Axs te escribe en el día.",
      /** El título de un pago rechazado es el de `pago.rechazo.tituloGeneral`: esta ruta no sabe el motivo, que solo ve quien tiene la clave. */
      rechazado: {
        volver: "Volver a mi vista previa",
        sinVista: "No encontramos tu vista previa en este navegador. Armá otra en un minuto, con las mismas cuatro preguntas.",
        empezarDeNuevo: "Armar otra vista previa",
      },
      sinConexion: "No pudimos revisar el estado ahora. Seguimos intentando.",
      dejamosDeRevisar: "Dejamos de revisar solos. Si seguís acá, revisá de nuevo.",
      revisarDeNuevo: "Revisar de nuevo",
    },
    /** La pantalla cuando el CMS no responde: el límite de una página de Next es mostrar esto con un 500, que es lo que ve un buscador. */
    noRespondio: {
      titulo: "No pudimos cargar esta página.",
      cuerpo: "El problema es nuestro, no tuyo. Probá de nuevo en un momento.",
    },
  },
} as const;
