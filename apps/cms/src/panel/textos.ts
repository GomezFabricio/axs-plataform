/**
 * Los textos del panel en español rioplatense. Payload trae `es` (`@payloadcms/translations`), que
 * tutea; acá van las sobrescrituras en voseo de lo que más se ve, y un grupo `axs` con los textos
 * propios de los componentes del panel. Payload los mezcla sobre su diccionario: lo que no está
 * acá queda como lo trae `es`. Sin raya larga (em-dash) en ningún texto.
 *
 * Es un módulo puro (sin imports): lo leen la configuración, los componentes y los tests.
 */

/**
 * Cómo se llama cada parte del editor del sitio (sus pestañas, DP28). Están afuera del objeto porque las nombran dos
 * textos: la pestaña y la línea «en uso en …» de la biblioteca (la imagen al compartir está en «Buscadores»).
 */
const PARTES_DEL_EDITOR = {
  secciones: "Secciones",
  contacto: "Contacto y enlaces",
  colores: "Colores y movimiento",
  bandera: "Bandera",
  buscadores: "Buscadores",
};

export const TEXTOS_DEL_PANEL = {
  authentication: {
    alreadyLoggedIn: "Ya iniciaste sesión",
    backToLogin: "Volver al ingreso",
    beginCreateFirstUser: "Para empezar, creá tu primera persona.",
    forgotPassword: "¿Te olvidaste la contraseña?",
    // El panel todavía no envía correos: el flujo de olvido de Payload responde igual, así que estos
    // dos textos mandan a pedir la contraseña provisoria en lugar de prometer un correo que no llega.
    checkYourEmailForPasswordReset: "Pedile a quien administra tu espacio que te restablezca la contraseña: vas a recibir una provisoria.",
    forgotPasswordEmailInstructions: "Pedile a quien administra tu espacio que te restablezca la contraseña: vas a recibir una provisoria.",
    generatingNewAPIKeyWillInvalidate:
      "Generar una nueva clave API <1>invalidará</1> la clave anterior. ¿Querés seguir?",
    newAccountCreated:
      'Se creó una cuenta nueva para que entres a <a href="{{serverURL}}">{{serverURL}}</a>. Hacé clic en el siguiente enlace o copialo en tu navegador para verificar tu correo: <a href="{{verificationURL}}">{{verificationURL}}</a>.<br> Una vez verificado, ya vas a poder ingresar.',
    forgotPasswordQuestion: "¿Te olvidaste la contraseña?",
    forgotPasswordUsernameInstructions:
      "Pedile a quien administra tu espacio que te restablezca la contraseña: vas a recibir una provisoria.",
    logOut: "Salir",
    logout: "Salir",
    logoutUser: "Salir",
    loggedIn: "Para entrar con otra persona, primero <0>salí de tu sesión</0>.",
    loggedInChangePassword: "Para cambiar tu contraseña, entrá a <0>tu cuenta</0> y editala desde ahí.",
    loggedOutInactivity: "Tu sesión se cerró por inactividad.",
    loggedOutSuccessfully: "Tu sesión se cerró correctamente.",
    loggingOut: "Saliendo...",
    login: "Ingresar",
    loginUser: "Ingresar",
    loginWithAnotherUser: "Para entrar con otra persona, primero <0>salí de tu sesión</0>.",
    logBackIn: "Volver a ingresar",
    resetYourPassword: "Restablecer tu contraseña",
    stayLoggedIn: "Seguir con la sesión abierta",
    verifyYourEmail: "Verificá tu correo",
    youAreInactive:
      "Pasó un rato sin actividad y, por tu seguridad, tu sesión se va a cerrar en breve. ¿Querés seguir con la sesión abierta?",
    youAreReceivingResetPassword:
      "Te llegó este correo porque se pidió restablecer la contraseña de tu cuenta. Hacé clic en el enlace o pegalo en tu navegador para completar el proceso:",
    youDidNotRequestPassword: "Si no lo pediste vos, ignorá este correo y tu contraseña va a seguir igual.",
  },
  error: {
    correctInvalidFields: "Corregí los campos inválidos.",
    deletingTitle:
      "No se pudo eliminar {{title}}. Revisá tu conexión y volvé a intentarlo.",
    documentNotFound:
      "No se encontró el documento con ID {{id}}. Puede que lo hayan eliminado, que nunca haya existido o que no tengas acceso a él.",
    emailOrPasswordIncorrect: "El correo o la contraseña no son correctos.",
    insufficientClipboardPermissions: "No se pudo usar el portapapeles. Revisá los permisos del navegador.",
    notAllowedToAccessPage: "No tenés permiso para entrar a esta página.",
    notAllowedToPerformAction: "No tenés permiso para hacer esto.",
    restoringTitle: "No se pudo restaurar {{title}}. Revisá tu conexión y volvé a intentarlo.",
    unauthorized: "No autorizado: tenés que ingresar para hacer esta solicitud.",
    unauthorizedAdmin: "No autorizado: esta cuenta no tiene acceso al panel.",
    unverifiedEmail: "Verificá tu correo electrónico antes de ingresar.",
    userLocked: "Esta cuenta está bloqueada por demasiados intentos fallidos de ingreso.",
    usernameOrPasswordIncorrect: "El nombre de usuario o la contraseña no son correctos.",
  },
  fields: {
    chooseBetweenCustomTextOrDocument: "Elegí entre escribir una URL propia o enlazar a otro documento.",
    chooseDocumentToLink: "Elegí un documento para enlazar",
    // Arriba de una lista (las secciones del sitio, los enlaces del pie): en oración, no en mayúsculas de título.
    collapseAll: "Plegar todo",
    showAll: "Abrir todo",
    enterURL: "Escribí una URL",
    searchForLanguage: "Buscá un idioma",
  },
  localization: {
    selectLocaleToCopy: "Elegí el idioma que querés copiar",
  },
  general: {
    aboutToDelete: "Vas a eliminar <1>{{title}}</1> ({{label}}). ¿Seguís?",
    aboutToDeleteCount_many: "Vas a eliminar {{count}} {{label}}",
    aboutToDeleteCount_one: "Vas a eliminar {{count}} {{label}}",
    aboutToDeleteCount_other: "Vas a eliminar {{count}} {{label}}",
    aboutToPermanentlyDelete:
      "Vas a eliminar para siempre <1>{{title}}</1> ({{label}}). ¿Seguís?",
    aboutToTrash: "Vas a mover <1>{{title}}</1> ({{label}}) a la papelera. ¿Seguís?",
    aboutToTrashCount: "Vas a mover {{count}} {{label}} a la papelera",
    backToDashboard: "Volver al inicio",
    changesNotSaved: "Tus cambios no se guardaron. Si salís ahora, se pierden.",
    currentlyEditing:
      "está editando este documento. Si tomás el control, no va a poder seguir editando y podría perder los cambios sin guardar.",
    dashboard: "Inicio",
    documentOutOfDate: "Otra persona actualizó este documento hace poco. Lo que ves está desactualizado.",
    enterAValue: "Escribí un valor",
    moveConfirm: "Vas a mover {{count}} {{label}} a <1>{{destination}}</1>. ¿Seguís?",
    noResults:
      "No se encontraron {{label}}. Puede que todavía no existan o que no coincidan con los filtros aplicados.",
    noResultsDescription: "O no hay ninguno, o ninguno coincide con los filtros que pusiste.",
    sorryNotFound: "No hay nada que coincida con lo que buscaste.",
    unsavedChanges: "Tenés cambios sin guardar. Guardalos o descartalos antes de seguir.",
    unsavedChangesDuplicate: "Tenés cambios sin guardar. ¿Querés seguir con la copia?",
    welcome: "Te damos la bienvenida",
  },
  upload: {
    cropToolDescription:
      "Arrastrá las esquinas del área elegida, dibujá un área nueva o cambiá los valores de abajo.",
    dragAndDrop: "Arrastrá y soltá un archivo",
    dragAndDropHere: "o arrastrá un archivo acá",
    focalPointDescription:
      "Arrastrá el punto focal sobre la vista previa o cambiá los valores de abajo.",
    selectCollectionToBrowse: "Elegí una colección para explorar",
    selectFile: "Elegí un archivo",
  },
  /** El estado del sitio y su «volver a lo publicado» (`EstadoDelSitio`): en voseo y sin «documento». */
  version: {
    revertToPublished: "Volver a lo publicado",
    confirmRevertToSaved: "¿Volver a lo publicado?",
    aboutToRevertToPublished:
      "Vas a dejar el sitio como está publicado: se pierden los cambios que guardaste sin publicar. ¿Seguís?",
    reverting: "Volviendo...",
  },
  validation: {
    emailAddress: "Escribí un correo electrónico válido.",
    enterNumber: "Escribí un número válido.",
    username:
      "Escribí un nombre de usuario válido. Puede tener letras, números, guiones, puntos y guiones bajos.",
  },
  /** Los textos propios de los componentes del panel de Axs. */
  axs: {
    /** La palabra de la marca, en minúscula como en la maqueta: la dibuja `Logo`. */
    marca: "axs",
    /** La letra del ícono chico de la marca: la dibuja `Icono`. */
    inicial: "a",
    /** La pantalla donde se elige la contraseña nueva después de entrar con una provisoria. */
    claveNueva: {
      titulo: "Elegí tu contraseña nueva",
      descripcion: "Entraste con una contraseña provisoria. Para seguir, elegí una que solo sepas vos.",
      campo: "Contraseña nueva",
      /** `{{largo}}` es el largo mínimo que exige el servidor. */
      requisitoLargo: "Al menos {{largo}} caracteres",
      requisitoDistinta: "Distinta de la provisoria",
      /** Lo lee un lector de pantalla junto al requisito que ya se cumple. */
      cumplido: "cumplido",
      guardar: "Guardar y entrar",
      guardando: "Guardando...",
      salir: "Salir",
      aviso: "Contraseña nueva guardada.",
      errorDeRed: "No se pudo guardar la contraseña. Revisá tu conexión y volvé a intentarlo.",
    },
    /** Lo que se elige viéndolo en el editor del sitio: la paleta y cada ícono (`ElegirPaleta`, `ElegirIcono`). */
    elegir: {
      paleta: {
        leyenda: "Elegí la paleta de tu sitio",
        ayuda: "Todas están pensadas para tu diseño, así que cualquiera va a quedar bien.",
        /** Sin molde no hay paletas que ofrecer: lo fija Axs al crear el sitio. */
        sinMolde: "Elegí primero el molde del sitio: las paletas salen de ahí.",
        /** La paleta guardada que el molde ya no ofrece: se muestra marcada y sin poder elegirse, y el guardado la rechaza. */
        retirada: "Ya no está disponible: elegí otra.",
      },
      icono: {
        buscar: "Buscar un ícono",
        sinResultados: "Ningún ícono se llama así. Probá con otra palabra.",
        /** Dice con palabras cuál está elegido. `{{icono}}` es su nombre. */
        elegido: "Elegido: {{icono}}",
      },
      /**
       * El nombre de cada ícono de la lista (`ICONOS` de `@axs/cms-client`): lo lee un lector de pantalla, aparece al
       * pasar el mouse y es lo que encuentra el buscador. Uno nuevo en la lista sin su nombre acá no compila
       * (`opcionesVisuales.ts`).
       */
      nombresDeIconos: {
        "arrow-right": "Flecha a la derecha",
        briefcase: "Maletín",
        "calendar-blank": "Calendario",
        "calendar-check": "Calendario con tilde",
        camera: "Cámara de fotos",
        "chalkboard-simple": "Pizarrón",
        "chart-line-up": "Gráfico que sube",
        "chat-circle-text": "Mensaje",
        "check-circle": "Tilde en un círculo",
        coffee: "Café",
        confetti: "Papel picado",
        "envelope-simple": "Correo",
        eye: "Ojo",
        "facebook-logo": "Facebook",
        flower: "Flor",
        "flower-lotus": "Flor de loto",
        gift: "Regalo",
        globe: "Mundo",
        "hand-heart": "Mano con corazón",
        handshake: "Apretón de manos",
        heart: "Corazón",
        "heart-straight": "Corazón recto",
        house: "Casa",
        image: "Imagen",
        "instagram-logo": "Instagram",
        lightbulb: "Lamparita",
        link: "Enlace",
        "linkedin-logo": "LinkedIn",
        "map-pin": "Ubicación",
        megaphone: "Megáfono",
        microphone: "Micrófono",
        "music-notes": "Notas musicales",
        palette: "Paleta de pintor",
        phone: "Teléfono",
        "pinterest-logo": "Pinterest",
        play: "Reproducir",
        "presentation-chart": "Presentación",
        quotes: "Comillas",
        rocket: "Cohete",
        "shopping-bag": "Bolsa de compras",
        smiley: "Carita feliz",
        sparkle: "Brillo",
        "spotify-logo": "Spotify",
        star: "Estrella",
        storefront: "Local",
        sun: "Sol",
        target: "Diana",
        "tiktok-logo": "TikTok",
        users: "Personas",
        "users-three": "Grupo",
        "video-camera": "Cámara de video",
        "whatsapp-logo": "WhatsApp",
        "x-logo": "X (Twitter)",
        "youtube-logo": "YouTube",
      },
    },
    /** El editor del sitio en pestañas (DP28) y sus atajos desde el resumen y el buscador. */
    editor: {
      /** Las pestañas, en su orden. */
      partes: PARTES_DEL_EDITOR,
      /** Debajo del nombre de cada pestaña, lo que hay adentro. */
      descripciones: {
        secciones: "Las partes de la página, en el orden en que se ven. Arrastrá una para cambiarla de lugar y abrila para cambiar lo que dice.",
        contacto: "Dónde te escriben y te encuentran: el WhatsApp, el botón de arriba, el pie con tus redes y el botón flotante.",
        colores: "Cómo se ve y cómo se mueve el sitio.",
        bandera: "Una franja arriba de todo para avisar algo, como una promo o una fecha. Si no escribís nada, no se ve.",
        buscadores: "Cómo aparece el sitio en Google y cuando alguien comparte el enlace.",
      },
      /** Arriba del formulario: cómo se usa. */
      introduccion: "Elegí una parte, cambiá lo que quieras y guardá.",
      /** Debajo del botón del pack, que es opcional: a medio completar no se ve (el armado lo deja afuera). */
      botonDelPack: "Es opcional: aparece debajo de la cita cuando le ponés el texto y elegís a dónde lleva.",
      /** En la barra de guardar, para quien edita sin poder publicar, mientras hay cambios sin publicar. */
      esperaPublicar: "Tus cambios quedan guardados. Los publica quien tiene permiso para publicar.",
      /** Al lado del nombre de una sección que el público no ve. */
      oculta: "(oculta)",
      /**
       * Cuando alguien edita el sitio de un cliente desde otro espacio: el cajón de elegir fotos y videos filtra por el
       * espacio, así que ahí no aparecerían los del cliente del sitio. `{{clienta}}` es su nombre.
       */
      avisoDelEspacio: {
        titulo: "Estás editando el sitio de {{clienta}} desde otro espacio.",
        detalle: "Para elegir sus fotos y videos, pasá a su espacio. Si cambiaste algo, guardalo antes.",
        boton: "Pasar al espacio de {{clienta}}",
        error: "No se pudo cambiar de espacio. Revisá tu conexión y volvé a intentarlo.",
      },
      /** Los atajos del resumen y del buscador: cada uno abre su parte del editor (o la biblioteca, para subir). */
      atajos: {
        portada: { etiqueta: "Cambiar la portada", descripcion: "Las fotos y las frases con que empieza el sitio" },
        ordenar: { etiqueta: "Ordenar las secciones", descripcion: "Cuál va primero y cuáles se muestran" },
        contacto: { etiqueta: "Actualizar WhatsApp y enlaces", descripcion: "El número para escribir y los enlaces a las redes" },
        colores: { etiqueta: "Cambiar los colores", descripcion: "Paletas pensadas para este diseño" },
        subir: { etiqueta: "Subir fotos", descripcion: "Quedan en la biblioteca para usarlas cuando quieras" },
        /** La etiqueta de subir según lo que la persona puede subir; la descripción es la de arriba. */
        subirVideos: "Subir videos",
        subirFotosYVideos: "Subir fotos o videos",
      },
    },
    /** La biblioteca de fotos y videos del espacio de una clienta (`/fotos-y-videos`). */
    biblioteca: {
      titulo: "Fotos y videos",
      descripcion: "Todo lo que podés usar en el sitio. Cada archivo dice dónde está en uso.",
      /** Para quien no ve el sitio: no puede saber dónde se usa cada archivo. */
      descripcionSinUsos: "Todo lo que podés usar en el sitio.",
      filtroEtiqueta: "Mostrar",
      filtroTodo: "Todo",
      filtroFotos: "Fotos",
      filtroVideos: "Videos",
      zonaTitulo: "Arrastrá fotos o videos acá",
      zonaTituloSoloFotos: "Arrastrá fotos acá",
      zonaTituloSoloVideos: "Arrastrá videos acá",
      zonaDescripcion: "Fotos JPG, PNG, WebP o AVIF. Videos MP4. Hasta 10 MB cada uno.",
      zonaDescripcionSoloFotos: "Fotos JPG, PNG, WebP o AVIF. Hasta 10 MB cada una.",
      zonaDescripcionSoloVideos: "Videos MP4. Hasta 10 MB cada uno.",
      elegirArchivos: "Elegir archivos",
      mezcla: "Subí las fotos y los videos por separado.",
      ningunaFotoNiVideo: "Solo se pueden subir fotos y videos.",
      sinPermisoParaFotos: "No tenés permiso para subir fotos.",
      sinPermisoParaVideos: "No tenés permiso para subir videos.",
      foto: "Foto",
      video: "Video",
      /** La línea debajo de la miniatura de una foto marcada como ilustrativa, en la biblioteca y al elegir una foto. */
      ilustrativa: "Ilustrativa",
      /** `{{secciones}}` son las secciones del sitio que lo usan, unidas con comas y «y». */
      enUso: "en uso en {{secciones}}",
      /** Cómo se llama en esa línea cada grupo de ajustes del sitio que guarda un archivo (el resto dice su clave). */
      usoEnAjustes: { seo: PARTES_DEL_EDITOR.buscadores },
      sinUsar: "sin usar",
      listaEtiqueta: "Archivos",
      vacio: "Todavía no hay archivos acá. Arrastrá fotos o videos para empezar.",
      vacioSinSubida: "Todavía no hay archivos acá.",
      sinFotos: "Todavía no hay fotos.",
      sinVideos: "Todavía no hay videos.",
      unirY: " y ",
    },
    /** La miniatura de un video (tarea 18b): el cuadro que toma el navegador y se ve al elegir el video. */
    miniatura: {
      descripcion: "Un cuadro del video, para reconocerlo al elegirlo. Se toma solo.",
      /** Mientras el navegador busca el cuadro. */
      tomando: "Tomando un cuadro del video",
      /** Un video ya subido, sin miniatura, al que se le tomó el cuadro al abrir su ficha y se guardó solo. */
      guardada: "Se tomó un cuadro del video y quedó guardado.",
      /** Lo mismo, pero el servidor no pudo guardarlo (sin red, sin permiso): queda en el formulario, falta guardar. */
      listaParaGuardar: "Se tomó un cuadro del video. Guardá para conservarlo.",
      /** El video todavía no tiene archivo ni miniatura (un video nuevo sin elegir). */
      sinArchivo: "La miniatura se toma al elegir el archivo.",
      /** El navegador no pudo (un formato que no decodifica, un cuadro demasiado pesado): el video se guarda igual. */
      sinCuadro: "No se pudo tomar un cuadro de este video. Se guarda igual, sin miniatura.",
      /** El texto alternativo de la miniatura que se va a guardar. */
      alternativo: "Cuadro del video",
    },
    /** El equipo del espacio de una clienta (`/equipo`). */
    equipo: {
      /** Para una persona de la clienta, en su propio espacio. */
      tituloPropio: "Mi equipo",
      /** Para alguien de Axs que está en el espacio de una clienta. `{{clienta}}` es su nombre. */
      tituloDeLaClienta: "Equipo de {{clienta}}",
      /** El título de la pestaña del navegador, igual para todas las personas. */
      titulo: "Equipo",
      descripcion: "Quiénes pueden entrar a este panel y qué puede hacer cada una.",
      sumar: "Sumar persona",
      listaEtiqueta: "Personas del equipo",
      vacio: "Todavía no hay personas en este equipo.",
    },
    /** Todas las personas del panel, para quien está en el espacio Axs (`/personas`). */
    personas: {
      titulo: "Personas",
      descripcion: "Todas las personas que entran al panel, de Axs y de cada cliente.",
      listaEtiqueta: "Todas las personas",
      vacio: "Todavía no hay personas.",
      /** De una persona de Axs que ve todas las clientas. */
      todasLasClientas: "todos los clientes",
    },
    /** Lo que dicen las dos listas de personas por cada persona. */
    persona: {
      vos: "(vos)",
    },
    /**
     * «Qué puede hacer» y «Clientes» en la ficha de una persona, cuando quien mira no puede leer alguno de esos
     * perfiles o clientas. `{{cantidad}}` y `{{cosa}}` (perfil, perfiles, clienta, clientas).
     */
    relacion: {
      ocultos: "{{cantidad}} {{cosa}} que no podés ver",
      /** Une los nombres que se ven con los que no. */
      y: "y",
      perfil: { singular: "perfil", plural: "perfiles" },
      clienta: { singular: "cliente", plural: "clientes" },
    },
    /** El bloque «Acceso» de la ficha de una persona: cambiar su contraseña o restablecérsela. */
    acceso: {
      titulo: "Acceso",
      contrasena: "Contraseña",
      /** En la ficha propia. */
      propia: "La cambiás cuando quieras.",
      cambiar: "Cambiar",
      /** En la ficha de otra persona, para quien puede restablecerla. */
      deOtra: "Si se la olvidó, le generás una provisoria.",
      restablecer: "Restablecer",
      /** `{{fecha}}` es el día y la hora en que deja de servir la provisoria. */
      pendiente: "Tiene una contraseña provisoria sin estrenar. Vale hasta el {{fecha}}.",
      vencida: "La contraseña provisoria venció el {{fecha}}. Generá otra para que pueda entrar.",
      /** `{{nombre}}` es el nombre de la persona (o su correo, si no tiene). */
      confirmarTitulo: "¿Restablecer la contraseña de {{nombre}}?",
      confirmarDescripcion:
        "Se cierra su sesión en todos lados y la contraseña actual deja de servir. Al entrar con la provisoria va a tener que elegir una nueva.",
      cancelar: "Cancelar",
      restableciendo: "Restableciendo...",
      claveTitulo: "Contraseña provisoria de {{nombre}}",
      /** `{{horas}}` es «1 hora» o «24 horas». */
      claveDescripcion: "Pasásela vos, por ejemplo por WhatsApp. No se vuelve a mostrar y vence en {{horas}}.",
      unaHora: "1 hora",
      variasHoras: "{{horas}} horas",
      copiar: "Copiar contraseña",
      copiada: "Copiada",
      noSeCopio: "No se pudo copiar. Seleccionala y copiala a mano.",
      listo: "Listo",
      errorDeRed: "No se pudo restablecer la contraseña. Revisá tu conexión y volvé a intentarlo.",
    },
    /** El editor de permisos de un perfil: una tabla de casillas, módulos en filas y acciones en columnas. */
    permisos: {
      titulo: "Qué puede hacer",
      /** El encabezado de la primera columna, la de los módulos. */
      modulo: "Módulo",
      aviso:
        "Los permisos con candado son reservados: solo el Dueño de Axs los reparte. Al marcar una acción se marca sola la de ver.",
      /** Lo lee un lector de pantalla en cada casilla reservada que quien mira no puede repartir. */
      soloElDueno: "Este permiso es reservado: solo el Dueño de Axs lo reparte.",
      /** El sufijo del nombre accesible de una casilla reservada: "Crear: Perfiles (reservado)". */
      reservado: "reservado",
      /** En un perfil que se está creando, antes de elegir su tipo. */
      sinTipo: "Elegí primero el tipo de perfil para ver sus permisos.",
      /** En un perfil con permisos reservados, para quien no es el Dueño de Axs: el servidor no le deja cambiarlo. */
      bloqueadoPorReservados: "Este perfil tiene permisos reservados: solo el Dueño de Axs lo puede cambiar.",
      /** En un perfil protegido: tiene todo lo de su tipo y no se edita. */
      protegido: "Este perfil está protegido: tiene todos los permisos de su tipo y no se edita.",
      /** El nombre de la tabla para quien la recorre con un lector de pantalla. */
      tablaEtiqueta: "Permisos del perfil",
    },
    /** Las clientas de Axs (`/clientas`). */
    clientas: {
      titulo: "Clientes",
      nueva: "Nuevo cliente",
      listaEtiqueta: "Clientes de Axs",
      vacio: "Todavía no hay clientes.",
      activa: "Activa",
      enPausa: "En pausa",
      sinDominio: "Sin dominio",
      /** `{{clienta}}` es su nombre: lo lee un lector de pantalla en el botón de la fila. */
      entrar: "Entrar al espacio de {{clienta}}",
      errorAlElegir: "No se pudo entrar al espacio. Revisá tu conexión y volvé a intentarlo.",
      /** En la fila de un cliente sin una suscripción viva (D57): su sitio no sale al público. Solo lo ve quien ve los cobros. */
      sinSuscripcion: "Sin suscripción",
    },
    /** El inicio de Axs: las clientas y los últimos cambios de acceso. */
    inicio: {
      /** `{{nombre}}` es el nombre de la persona (o su correo, si no tiene). */
      saludo: "Hola, {{nombre}}",
      /** La tarjeta de cobros (diseño de suscripciones y cobros, sección 12, D57), con `cobros.administrar`. */
      cobros: "Cobros",
      cobrosEtiqueta: "Cómo están los cobros",
      activas: "Al día",
      enGracia: "Con el pago atrasado",
      pausadas: "Pausadas",
      revisiones: "Para revisar",
      sinSuscripcion: "Sin suscripción",
      verCobros: "Ver los cobros",
      clientas: "Clientes",
      cambios: "Últimos cambios de acceso",
      sinCambios: "Todavía no hay cambios de acceso.",
      verRegistro: "Ver todo el registro",
    },
    /** El resumen de la clienta: su sitio y lo que puede hacer. Cada texto de la persona de la clienta tiene su versión para Axs. */
    resumen: {
      /** `{{clienta}}` es el nombre de la clienta. */
      saludo: "Hola, {{clienta}}",
      /** Bajo el nombre de la clienta, para alguien de Axs que está en su espacio. */
      avisoDeAxs: "Estás en el espacio de este cliente. Lo que cambies acá lo ve en su sitio.",
      funcionando: "Tu sitio está funcionando",
      enPausa: "Tu sitio está en pausa",
      funcionandoDeAxs: "El sitio está funcionando",
      enPausaDeAxs: "El sitio está en pausa",
      /** `{{cuando}}` es «Hoy, 15:39» o «12 de diciembre, 10:05». */
      ultimaEdicion: "Última edición: {{cuando}}",
      editar: "Editar mi sitio",
      editarDeAxs: "Editar el sitio",
      verSitio: "Ver sitio",
      /** Los atajos de esta sección son los del editor del sitio (`axs.editor.atajos`). */
      queHacer: "¿Qué querés hacer?",
    },
    /**
     * «Primeros pasos» (`/primeros-pasos`, diseño del alta con vista previa, sección 11): lo que falta antes de publicar el sitio, que a la vez es
     * el manual. Cada paso trae su título, una explicación corta, lo que le falta (`uno`, `otros`) y lo que dice cuando está hecho. `{{cantidad}}`
     * es cuántas cosas faltan. Las claves de los pasos son las de `CLAVES_DE_PASO`.
     */
    primerosPasos: {
      titulo: "Primeros pasos",
      descripcion: "Lo que falta para publicar el sitio. Cada paso lleva a la parte del editor donde se resuelve.",
      introduccion:
        "El sitio nació con un diseño y textos de muestra para que veas cómo queda. Cambiá lo que es de ejemplo por lo tuyo, paso por paso, y publicalo cuando esté todo listo.",
      /** `{{hechos}}` y `{{total}}`: los pasos que se piden, sin el opcional. */
      avance: "{{hechos}} de {{total}} pasos listos",
      avanceCompleto: "Todos los pasos están listos",
      etiquetaDeLaLista: "Los pasos para publicar el sitio",
      estados: { hecho: "Hecho", pendiente: "Para hacer", opcional: "Opcional" },
      /** Lo que ya se publicó: los pasos quedan como el manual del editor. */
      publicado: "El sitio ya está publicado. Estos pasos quedan acá por si querés repasarlos.",
      pasos: {
        textos: {
          titulo: "Cambiá los textos de ejemplo",
          explicacion:
            "Cada sección tiene un texto de muestra. Reemplazalo por el tuyo: lo que quede como ejemplo no deja publicar.",
          accion: "Ir a las secciones",
          hecho: "No quedan textos de ejemplo en las secciones.",
          uno: "Queda 1 texto de ejemplo",
          otros: "Quedan {{cantidad}} textos de ejemplo",
        },
        ajustes: {
          titulo: "Revisá tus datos de contacto y buscadores",
          explicacion:
            "Cargá el WhatsApp, la ubicación y las redes, y escribí cómo querés aparecer en Google. Los datos de ejemplo no se publican.",
          accion: "Ir a lo que falta",
          hecho: "Los datos de contacto y de buscadores están completos.",
          uno: "Queda 1 dato de ejemplo",
          otros: "Quedan {{cantidad}} datos de ejemplo",
        },
        fotos: {
          titulo: "Subí tus fotos",
          explicacion: "Cada sección con foto necesita la tuya. Subila a la biblioteca y elegila desde la sección.",
          accion: "Elegir las fotos",
          hecho: "Ninguna sección se queda sin foto.",
          uno: "Falta 1 foto",
          otros: "Faltan {{cantidad}} fotos",
        },
        productos: {
          titulo: "Cambiá los productos de ejemplo",
          explicacion:
            "El catálogo nació con productos de muestra, con siluetas en lugar de fotos. Cargá los tuyos con su foto y su precio, o borrá los de ejemplo.",
          accion: "Ir a los productos",
          hecho: "Ya no quedan productos de ejemplo.",
          uno: "Queda 1 cosa por resolver",
          otros: "Quedan {{cantidad}} cosas por resolver",
        },
        secciones: {
          titulo: "Elegí qué secciones se ven",
          explicacion:
            "Mostrá u ocultá cada sección y cambiá su orden. El plan tiene un máximo de lugares y lo que ocultes no se publica. Las secciones con un ejemplo no se ocultan solas: están marcadas para que las revises.",
          accion: "Ir a las secciones",
          hecho: "Las secciones entran en los lugares del plan.",
          uno: "Queda 1 cosa por resolver",
          otros: "Quedan {{cantidad}} cosas por resolver",
        },
        logo: {
          titulo: "Subí tu logo",
          explicacion: "Es opcional. Sin logo, la cabecera escribe el nombre del sitio.",
          accion: "Subir el logo",
          hecho: "El logo está cargado.",
          uno: "Todavía no hay un logo",
          otros: "Todavía no hay un logo",
        },
        publicar: {
          titulo: "Publicá tu sitio",
          explicacion: "Hasta que lo publiques, el sitio no sale al público. Se publica desde el botón del editor.",
          accion: "Ir al editor",
          hecho: "El sitio ya se publicó.",
          uno: "Queda 1 cosa por resolver",
          otros: "Quedan {{cantidad}} cosas por resolver",
          /** Mientras falta alguno de los pasos de arriba. */
          bloqueado: "Primero resolvé los pasos de arriba.",
          /** Con todo lo de arriba hecho. */
          listo: "Está todo listo: publicalo desde el editor.",
        },
      },
      /** La tarjeta del inicio, hasta la primera publicación. */
      tarjeta: {
        titulo: "Primeros pasos",
        detalle: "Lo que falta para publicar el sitio.",
        enlace: "Ver los pasos",
      },
    },
    /** El menú lateral propio (reemplaza al `Nav` de Payload), con el selector de espacio y el buscador. */
    menu: {
      /** El nombre de la navegación del panel, para un lector de pantalla. */
      etiqueta: "Panel",
      /** Bajo el nombre del espacio: el de Axs y el de una clienta, según el plan del molde de su sitio. */
      plataforma: "Plataforma",
      sitioAMedida: "Sitio a medida",
      sitioGenerico: "Sitio genérico",
      /** El botón del espacio, para un lector de pantalla. `{{espacio}}` es el nombre del actual. */
      espacioActual: "Cambiar de espacio. Estás en {{espacio}}",
      cambiarDeEspacio: "Cambiar de espacio",
      opcionAxs: "Axs, plataforma",
      clientas: "Clientes",
      nuevaClienta: "Nuevo cliente",
      errorAlCambiar: "No se pudo cambiar de espacio. Revisá tu conexión y volvé a intentarlo.",
      achicar: "Achicar el menú",
      mostrar: "Mostrar el menú",
      buscar: "Buscar",
      atajoMac: "⌘K",
      atajoOtros: "Ctrl K",
      buscadorEtiqueta: "Buscar en el panel",
      buscadorCampo: "¿Qué querés hacer?",
      buscadorResultados: "Resultados",
      sinResultados: "No hay resultados.",
      cerrar: "esc",
      /** Lo lee un lector de pantalla junto a «Ver el sitio». */
      otraPestana: "(se abre en otra pestaña)",
      /** Lo lee un lector de pantalla junto al número de «Para revisar». `{{cantidad}}` es ese número. */
      abiertas: ", {{cantidad}} abiertas",
      /** Para alguien de Axs en el espacio de una clienta. `{{clienta}}` es su nombre. */
      estasEn: "Estás en el espacio de {{clienta}}",
      salirDelEspacio: "Salir",
      salirDelEspacioEtiqueta: "Salir del espacio de {{clienta}} y volver a Axs",
      cuenta: "Tu cuenta: {{nombre}}",
      miCuenta: "Mi cuenta",
      cambiarClave: "Cambiar contraseña",
      salir: "Salir",
    },
    /**
     * La suscripción del cliente del espacio (`/suscripcion`, diseño de suscripciones y cobros, sección 11). Los textos de la franja de cada
     * estado no están acá: son parámetros (`cobros.textosDeLaFranja`), que edita Axs.
     */
    suscripcion: {
      titulo: "Suscripción",
      descripcion: "Qué plan tiene el sitio, hasta cuándo está pagado y cada cobro.",
      sinSuscripcion: "Este cliente todavía no tiene una suscripción. Axs la da de alta: escribile si la necesitás.",
      resumenEtiqueta: "Lo contratado",
      plan: "Plan",
      periodicidad: "Cada cuánto",
      monto: "Monto",
      medio: "Medio de pago",
      pagadoHasta: "Pagado hasta",
      proximoCobro: "Próximo cobro",
      sinFecha: "Todavía sin pagar",
      /** `{{codigo}}` es el código del cupón y `{{descuento}}` lo que descuenta, como «$3.000». */
      cupon: "Con el cupón {{codigo}}: {{descuento}} menos",
      /** Detrás de `cupon`, cuando el descuento vale por algunos períodos. `{{fecha}}` es el último día que cubre. */
      cuponHasta: "hasta el {{fecha}}",
      planes: { generico: "Genérico", aMedida: "A medida" },
      periodicidades: { mensual: "Mensual", anual: "Anual" },
      medios: { automatico: "Débito automático", transferencia: "Transferencia", cortesia: "Sin cargo" },
      estados: {
        pendiente: "Esperando el primer pago",
        activa: "Al día",
        enGracia: "Pago atrasado",
        pausada: "Sitio pausado",
        vencida: "Vencida",
        dadaDeBaja: "Dada de baja",
        borrada: "Borrada",
      },
      /** Un aumento de precio que no salió por correo (un envío que no se pudo hacer): se lo dice acá, igual. */
      aumentoTitulo: "Hay un precio nuevo",
      /** `{{monto}}` es el precio nuevo por período y `{{fecha}}` desde cuándo rige la lista. */
      aumento: "La lista de precios que rige desde el {{fecha}} pasa este plan a {{monto}} por período. No te lo pudimos avisar por correo.",
      esperandoTitulo: "Estamos esperando la confirmación de Mercado Pago",
      esperando: "Cuando Mercado Pago confirme el pago, lo vas a ver acá. Puede tardar unos minutos.",
      pagarAhora: "Pagar ahora",
      cambiarMedio: "Cambiar el medio de pago",
      cambiarMedioDetalle: "Mercado Pago te pide la tarjeta nueva. Hasta que la confirmes, seguimos cobrando con la de ahora.",
      /** `{{monto}}` es el precio de la sección, como «$25.000». */
      comprarSeccion: "Comprar una sección adicional ({{monto}})",
      sinPagar: "Para pagar o cambiar el medio de pago hace falta el permiso de pagar. Pedíselo a quien administra este panel.",
      yendo: "Abriendo Mercado Pago…",
      errorAlPagar: "No se pudo abrir el pago. Revisá tu conexión y volvé a intentarlo.",
      cobros: "Cobros",
      cobrosEtiqueta: "Cobros de este cliente",
      sinCobros: "Todavía no hay cobros.",
      conceptos: {
        periodo: "Período",
        diseno: "Diseño del sitio",
        mitadDelDiseno: "Mitad del diseño",
        extra: "Extra",
      },
      /** El nombre de cada extra en su renglón, en lugar de «Extra». */
      extras: {
        seccionAdicional: "Sección adicional",
        seccionNueva: "Sección nueva a medida",
        cargaDeContenido: "Carga del contenido",
        dominio: "Configuración del dominio",
        productoDeLujo: "Producto en una sección de lujo",
      },
      /** El renglón de un período: `{{desde}}` y `{{hasta}}` son días como «10 de marzo de 2027». */
      periodoDesdeHasta: "Del {{desde}} al {{hasta}}",
      /** El renglón de un cobro sin período: `{{fecha}}` es el día en que se pidió. */
      pedidoEl: "Pedido el {{fecha}}",
      /** `{{dias}}` es un número de 2 o más. */
      diasAdelantados: "{{dias}} días adelantados",
      palabras: {
        pagado: "Pagado",
        noEntro: "No entró",
        esperando: "Esperando la confirmación",
        paraPagar: "Para pagar",
        devuelto: "Devuelto",
      },
      pagarEste: "Pagar",
      /** Arriba de los datos para transferir de Axs (el parámetro `datosDeTransferencia`). */
      paraTransferir: "Para transferir",
      yaTransferi: "Ya transferí",
      yaTransferiCampo: "Desde qué cuenta y cuándo transferiste",
      yaTransferiEnviar: "Avisar a Axs",
      yaTransferiError: "No se pudo avisar. Revisá lo que escribiste y volvé a intentarlo.",
      /** Dar de baja el sitio y deshacerlo (sección 14). */
      baja: {
        titulo: "Dar de baja el sitio",
        /** `{{fecha}}` es el último día pagado. */
        explicacion: "El sitio sigue en el aire hasta el {{fecha}}, que es hasta cuando está pagado, y no se cobra más. No se devuelve la parte del período que falta.",
        explicacionEnElMomento: "No queda un período pagado: el sitio sale del aire en el momento.",
        abrir: "Dar de baja el sitio",
        /** Arriba del campo; abajo va el nombre que hay que escribir. */
        campo: "Para confirmar, escribí el nombre del sitio:",
        motivo: "Por qué te vas (si querés contarnos)",
        confirmar: "Confirmar la baja",
        volver: "No, volver",
        enviando: "Dando de baja…",
        error: "No se pudo dar de baja. Volvé a intentarlo en unos minutos.",
        pedidaTitulo: "Pediste la baja",
        /** `{{fecha}}` es el día en que el sitio sale del aire. */
        pedida: "El sitio sigue en el aire hasta el {{fecha}} y no se cobra más. Hasta ese día podés deshacer la baja.",
        pedidaSinDeshacer: "El sitio sigue en el aire hasta el {{fecha}} y no se cobra más.",
        deshacer: "Deshacer la baja",
        deshacerDetalle: "Si pagás con débito automático, Mercado Pago te pide autorizarlo de nuevo.",
        deshaciendo: "Deshaciendo la baja…",
        errorAlDeshacer: "No se pudo deshacer la baja. Volvé a intentarlo en unos minutos.",
        terminadaTitulo: "El sitio está dado de baja",
        /** `{{fecha}}` es el último día en que se guarda el contenido. */
        terminada: "Tu contenido queda guardado hasta el {{fecha}}. Descargalo antes de esa fecha.",
        terminadaSinFecha: "Descargá tu contenido mientras esté guardado.",
      },
      /** Arrepentirse de la contratación desde el panel (sección 14, D14). */
      arrepentimiento: {
        abrir: "Arrepentirme de la contratación",
        /** `{{fecha}}` es el último día del plazo y `{{monto}}` lo que se devuelve, como «$29.900». */
        detalle: "Podés arrepentirte hasta el {{fecha}}. El sitio sale del aire en el momento y Axs te devuelve {{monto}} por Mercado Pago.",
        pregunta: "El sitio sale del aire ahora y la suscripción termina. ¿Seguís?",
        confirmar: "Sí, me arrepiento",
        volver: "No, volver",
        enviando: "Enviando el pedido…",
        error: "No se pudo hacer el pedido. Volvé a intentarlo en unos minutos.",
      },
      /** Descargar el contenido (sección 14, D13). */
      descarga: {
        titulo: "Tu contenido",
        detalle: "Un archivo con los textos de tu sitio, la dirección de cada foto y video, y tus productos.",
        enlace: "Descargar mi contenido",
      },
    },
    /**
     * Los cobros del espacio Axs (diseño de suscripciones y cobros, sección 12): la lista «Cobros», la ficha de una suscripción y «Para
     * revisar». Los nombres de los planes, medios, estados, conceptos y extras son los de `suscripcion`.
     */
    cobros: {
      titulo: "Cobros",
      descripcion: "Las suscripciones de los clientes, lo que entró este mes y lo que espera a Axs.",
      clienteSinNombre: "Cliente sin nombre",
      resumenEtiqueta: "Suscripciones por estado",
      todas: "Todas",
      /** El número de suscripciones de un estado, para un lector de pantalla: `{{estado}}` y `{{cantidad}}`. */
      filtroEtiqueta: "{{estado}}: {{cantidad}}",
      cobradoEnElMes: "Cobrado este mes",
      transferencias: "Transferencias que esperan confirmación",
      transferenciasDetalle: "Mientras esperan, el sitio del cliente sigue en el aire. Confirmala cuando la veas en la cuenta.",
      transferenciasEtiqueta: "Transferencias informadas sin confirmar",
      hoy: "Informada hoy",
      unDia: "Hace 1 día",
      /** `{{dias}}` es un número de 2 o más. */
      dias: "Hace {{dias}} días",
      informo: "Informó: {{datos}}",
      suscripciones: "Suscripciones",
      listaEtiqueta: "Suscripciones de los clientes",
      vacio: "Todavía no hay suscripciones.",
      vacioDelFiltro: "No hay suscripciones en este estado.",
      cliente: "Cliente",
      plan: "Plan",
      estado: "Estado",
      pagadoHasta: "Pagado hasta",
      monto: "Monto",
      sinPagar: "Sin pagar",
      noCorresponde: "No corresponde",
      aumentoSinAvisar: "Aumento sin avisar",
      cambioPedido: "Cambio de plan pedido",
      /** `{{cliente}}` es su nombre: lo lee un lector de pantalla en el enlace de la fila. */
      verFicha: "Ver la suscripción de {{cliente}}",
      sinSuscripcion: "Clientes sin suscripción",
      sinSuscripcionDetalle: "Su sitio no sale al público hasta que tengan una. Creala o dales una cortesía.",
      /** La ficha de una suscripción (`/cobros/<id>`). */
      volver: "Cobros",
      contratado: "Lo contratado",
      medio: "Medio",
      montoSinCupon: "Precio de lista",
      inicioDelServicio: "Empezó",
      sinEmpezar: "Todavía no empezó",
      correoDelPagador: "Correo de quien paga",
      sinCorreo: "Sin correo",
      referencia: "Referencia",
      motivoDeCortesia: "Motivo de la cortesía",
      bajaPedida: "Baja pedida el {{fecha}}",
      terminada: "Terminó el {{fecha}}",
      seBorraDesde: "El contenido se puede borrar desde el {{fecha}}",
      disenoEmpezado: "Diseño empezado el {{fecha}}",
      disenoSinEmpezar: "Diseño sin empezar: el arrepentimiento todavía lo devuelve.",
      cambioPendiente: "Cambio pedido: plan {{plan}}, {{periodicidad}}. Vale desde el período siguiente.",
      cambioPendienteDetalle: "Pedido el {{fecha}}.",
      aumentoTitulo: "Un aumento que no se le pudo avisar",
      /** `{{monto}}` y `{{fecha}}`, como en la vista del cliente. */
      aumento: "Con la lista que rige desde el {{fecha}} pasaría a pagar {{monto}} por período, pero el correo no le llegó.",
      acciones: "Acciones",
      historial: "Historial",
      historialEtiqueta: "Cambios de estado de la suscripción",
      sinHistorial: "Todavía no hay cambios.",
      /** Un renglón del historial: `{{de}}` y `{{a}}` son estados. */
      deA: "De «{{de}}» a «{{a}}»",
      soloA: "«{{a}}»",
      quien: "Por {{quien}}",
      debitos: "Débitos",
      debitosEtiqueta: "Débitos de la suscripción",
      sinDebitos: "Esta suscripción no tiene débitos.",
      intento: "Intento {{intento}}",
      vigente: "Vigente",
      sinIdDelDebito: "Sin id en Mercado Pago todavía",
      estadosDelDebito: {
        pedido: "Pedido",
        pendiente: "Esperando la autorización",
        autorizado: "Autorizado",
        pausado: "Pausado",
        cancelando: "Cancelándose",
        cancelado: "Cancelado",
      },
      cobros: "Cobros del cliente",
      cobrosEtiqueta: "Cobros del cliente",
      sinCobros: "Este cliente todavía no tiene cobros.",
      estadosDelCobro: {
        pendiente: "Pendiente",
        aprobado: "Aprobado",
        rechazado: "Rechazado",
        reembolsado: "Reembolsado",
        contracargo: "Contracargo",
        enDisputa: "En disputa",
        anulado: "Anulado",
      },
      medios: { mercadoPago: "Mercado Pago", transferencia: "Transferencia" },
      factura: "Factura: {{factura}}",
      rechazo: "Rechazada: {{motivo}}",
      /** El link de un cobro que espera el pago: `{{url}}`. */
      linkDelCobro: "Link de pago: {{url}}",
      revisiones: "Revisiones abiertas",
      /** Las acciones (cada una es un formulario o un botón). */
      crear: {
        abrir: "Crear la suscripción",
        abrirOtra: "Crear una suscripción nueva",
        enviar: "Crear",
        enviando: "Creando…",
        error: "No se pudo crear la suscripción. Revisá los datos y volvé a intentarlo.",
        plan: "Plan",
        periodicidad: "Cada cuánto",
        medio: "Medio de pago",
        cupon: "Cupón (si tiene)",
        correo: "Correo de quien paga",
        correoAyuda: "Mercado Pago le pide pagar con ese correo. Al plan a medida se le pide al publicar el sitio.",
      },
      cortesia: {
        abrir: "Pasar a cortesía",
        abrirNueva: "Dar una cortesía",
        enviar: "Pasar a cortesía",
        enviando: "Guardando…",
        error: "No se pudo pasar a cortesía. Volvé a intentarlo.",
        motivo: "Motivo (de 5 a 200 caracteres)",
        ayuda: "Deja de cobrar en el momento y se cancela su débito en Mercado Pago.",
      },
      cobro: {
        abrir: "Cobrar el diseño o un extra",
        enviar: "Crear el cobro",
        enviando: "Creando…",
        error: "No se pudo crear el cobro. Revisá los datos y volvé a intentarlo.",
        que: "Qué se cobra",
        diseno: "El diseño del sitio",
        medio: "Cómo paga",
        monto: "Monto acordado en pesos (solo un extra sin precio fijo)",
        ayuda: "El monto sale de la lista de precios. El diseño por transferencia se cobra en dos mitades.",
      },
      cambioDePlan: {
        abrir: "Cambiar de plan o de periodicidad",
        enviar: "Programar el cambio",
        enviando: "Guardando…",
        error: "No se pudo programar el cambio. Volvé a intentarlo.",
        ayuda: "Vale desde el período siguiente: hasta entonces sigue igual.",
        cancelar: "Cancelar el cambio pedido",
        cancelando: "Cancelando…",
        errorAlCancelar: "No se pudo cancelar el cambio. Volvé a intentarlo.",
      },
      disenoEmpezadoAccion: {
        abrir: "Marcar el diseño empezado",
        enviando: "Guardando…",
        error: "No se pudo marcar. Volvé a intentarlo.",
        pregunta: "Desde ahora el arrepentimiento ya no le devuelve el diseño. ¿Seguís?",
        confirmar: "Sí, empezamos",
        volver: "No, volver",
      },
      facturaAccion: {
        abrir: "Anotar la factura",
        cambiar: "Cambiar la factura",
        enviar: "Guardar",
        enviando: "Guardando…",
        error: "No se pudo guardar la factura. Volvé a intentarlo.",
        campo: "Número y fecha de la factura",
      },
      confirmar: {
        abrir: "Confirmar",
        enviando: "Confirmando…",
        error: "No se pudo confirmar. Volvé a intentarlo.",
        pregunta: "¿La viste en la cuenta? Al confirmarla se extiende el servicio.",
        confirmar: "Sí, la vi",
        volver: "No, volver",
      },
      rechazar: {
        abrir: "Rechazar",
        enviar: "Rechazar la transferencia",
        enviando: "Rechazando…",
        error: "No se pudo rechazar. Volvé a intentarlo.",
        motivo: "Motivo (le llega al cliente)",
      },
      borrar: {
        abrir: "Borrar el contenido",
        enviando: "Borrando…",
        error: "No se pudo borrar el contenido. Volvé a intentarlo.",
        pregunta: "Se borran el sitio, sus fotos, videos y productos, y las personas que solo eran de este cliente. Los cobros quedan. No se deshace. ¿Seguís?",
        campo: "Para confirmar, escribí el nombre del cliente: {{nombre}}",
        confirmar: "Sí, borrar",
        volver: "No, volver",
      },
      /** «Para revisar» (`/cobros/revisar`). */
      revisar: {
        titulo: "Para revisar",
        descripcion: "Lo que el sistema encontró y no resuelve solo. Al resolverla, anotá qué hiciste.",
        etiqueta: "Revisiones abiertas",
        vacio: "No hay nada para revisar.",
        creada: "Abierta el {{fecha}}",
        sinCliente: "Sin cliente",
        verFicha: "Ver la suscripción",
        resolver: "Resolver",
        resolverEnviar: "Marcar como resuelta",
        reembolso: "Reembolso hecho",
        reembolsoEnviar: "Marcar el reembolso hecho",
        reembolsoAyuda: "Primero devolvelo en Mercado Pago: esto solo anota que se hizo.",
        sinPermisoDelReembolso: "Marcar un reembolso hecho pide el permiso de confirmar transferencias.",
        cancelaLaPeriodicidad: "Al resolverla se cancela la periodicidad pedida: el débito automático no la toma.",
        nota: "Qué hiciste",
        enviando: "Guardando…",
        error: "No se pudo guardar. Volvé a intentarlo.",
      },
      /** El tipo de cada revisión en palabras. */
      tipos: {
        cobroDuplicado: "Cobro duplicado",
        montoDistinto: "Monto o periodicidad distinta",
        contracargo: "Contracargo",
        reembolsoPedido: "Reembolso pedido",
        debitoCanceladoPorMercadoPago: "Débito cancelado por Mercado Pago",
        avisoQueFalla: "Aviso de pago que falla",
        contenidoParaBorrar: "Contenido para borrar",
        pagoSinCobro: "Pago sin cobro",
        extraPagado: "Extra pagado",
        cancelacionQueNoEntra: "Cancelación que no entra",
      },
      /** Lo que comparten los formularios de las acciones. */
      cancelar: "Cancelar",
      /** El botón que confirma lo que el servidor preguntó antes de hacerlo (un cambio de cuenta de Mercado Pago, D95). */
      guardarIgual: "Guardar igual",
      linkTitulo: "Link de pago para mandarle al cliente",
      linkAyuda: "Copialo y mandáselo: el cliente paga desde ahí. También queda en la ficha de su suscripción.",
      listo: "Listo",
      datosParaTransferir: "Datos para transferir que tenés que mandarle",
    },
    /**
     * «Altas» (`/altas`, diseño del alta con vista previa, secciones 11 y 12): la lista con su embudo, la ficha de cada alta con sus acciones y
     * «Nueva alta», el alta hecha por Axs. Los textos de las acciones los usa `AccionDeAxs`; los botones de cancelar y de listo son los de cobros.
     */
    altas: {
      titulo: "Altas",
      descripcion: "Las vistas previas que se armaron, las que ya pagaron y las consultas del plan a medida.",
      nueva: "Nueva alta",
      /** El nombre de un cliente que ya no tiene sus datos (una vista previa vencida o descartada). */
      sinNombre: "Sin nombre",
      embudoEtiqueta: "Altas de los últimos 30 días",
      embudo: { creadas: "Vistas previas creadas", pagadas: "Pagadas", vencidas: "Vencidas" },
      embudoNota: "De las vistas previas que se armaron en los últimos 30 días, cuántas hoy están pagadas y cuántas vencieron.",
      pestanasEtiqueta: "Altas por etapa",
      pestanas: { vistasPrevias: "Vistas previas", pagadas: "Pagadas", consultas: "Consultas" },
      /** El número de una pestaña, para un lector de pantalla: `{{pestana}}` y `{{cantidad}}`. */
      pestanaEtiqueta: "{{pestana}}: {{cantidad}}",
      listaEtiqueta: {
        vistasPrevias: "Vistas previas sin pagar",
        pagadas: "Altas pagadas",
        consultas: "Consultas",
      },
      vacio: {
        vistasPrevias: "No hay vistas previas abiertas.",
        pagadas: "Todavía no hay altas pagadas en los últimos 30 días.",
        consultas: "No hay consultas.",
      },
      /** `{{marca}}` es su nombre: lo lee un lector de pantalla en el enlace de la fila. */
      verFicha: "Ver el alta de {{marca}}",
      /** Lo que pide atención en «Pagadas» (D44): los accesos que no llegaron. */
      atencion: {
        pendiente: "Los accesos quedaron sin enviar",
        fallido: "El correo de accesos no salió",
        correoEnUso: "Ese correo ya tenía una cuenta",
      },
      atencionTitulo: "Pide atención",
      estados: {
        vistaPrevia: "Vista previa",
        pagando: "Pagando",
        pagada: "Pagada",
        vencida: "Vencida",
        descartada: "Descartada",
        consulta: "Consulta",
        contactada: "Contactada",
      },
      origenes: { sola: "La persona sola", axs: "Armada por Axs" },
      planes: { generico: "Genérico", aMedida: "A medida" },
      rubros: { marcaPersonal: "Marca personal", perfumes: "Perfumería", comercios: "Comercio" },
      estado: "Estado",
      origen: "Origen",
      vence: "Vence",
      venceEl: "Vence el {{fecha}}",
      noVence: "No vence sola",
      creada: "Creada",
      pagadaEl: "Se pagó",
      /** La ficha (`/altas/<id>`). */
      volver: "Altas",
      datos: "Datos",
      referencia: "Referencia",
      plan: "Plan",
      rubro: "Rubro",
      rubroLibre: "Rubro (lo que escribió)",
      nombre: "Nombre",
      marca: "Marca",
      correo: "Correo",
      whatsapp: "WhatsApp",
      mensaje: "Mensaje",
      sinDato: "Sin dato",
      creadaPor: "Creada por",
      reabierta: "Se volvió a abrir el {{fecha}}",
      intentosDePago: "Intentos de pago",
      condiciones: "Condiciones aceptadas",
      condicionesDe: "El {{fecha}}, versión {{version}}",
      saltada: {
        pagoEnCurso: "La limpieza no la venció: hay un pago en curso.",
        transferenciaInformada: "La limpieza no la venció: hay una transferencia informada esperando la confirmación.",
        tocadaPorAxs: "La limpieza no la venció: Axs ya tocó este cliente.",
      },
      seEstaVenciendo: "La limpieza la está venciendo: las acciones esperan.",
      accesos: "Accesos",
      envios: { pendiente: "Pendiente", enviado: "Enviado", fallido: "Fallido", correoEnUso: "Correo ya en uso" },
      envio: "Correo de accesos",
      entregadosEn: "Último intento",
      intentos: "Intentos",
      enlaces: "Enlaces",
      enlaceDelCliente: "Ver el cliente",
      enlaceDelSitio: "Editar el sitio",
      enlaceDeLaSuscripcion: "Ver la suscripción",
      acciones: "Acciones",
      sinAcciones: "Esta alta no admite acciones.",
      historial: "Historial",
      historialEtiqueta: "Cambios de la alta",
      sinHistorial: "Todavía no hay cambios.",
      quien: "Por: {{quien}}",
      /** Lo que se muestra cuando una acción devuelve el enlace: una sola vez. */
      enlaceTitulo: "Enlace de la vista previa",
      enlaceAyuda: "Copiá el enlace ahora: no se vuelve a mostrar.",
      /** Las acciones de la ficha: el botón, su formulario o su pregunta, y lo que dice mientras espera o si falla. */
      enlaceNuevo: {
        abrir: "Enlace nuevo",
        enviando: "Armando el enlace…",
        error: "No se pudo armar el enlace. Probá de nuevo.",
        pregunta: { texto: "El enlace anterior deja de abrir esta vista previa. ¿Armar uno nuevo?", confirmar: "Armar el enlace", volver: "No, volver" },
      },
      extender: {
        abrir: "Extender",
        enviando: "Extendiendo…",
        error: "No se pudo extender. Probá de nuevo.",
        pregunta: { texto: "Suma los días de la vista previa que fijan los parámetros. ¿Extenderla?", confirmar: "Extender", volver: "No, volver" },
      },
      descartar: {
        abrir: "Descartar",
        enviando: "Descartando…",
        error: "No se pudo descartar. Probá de nuevo.",
        pregunta: {
          texto: "Se borran el cliente, su sitio y lo que cargó, y no se puede deshacer. ¿Descartar esta vista previa?",
          confirmar: "Sí, descartar",
          volver: "No, volver",
        },
        preguntaDeUnaConsulta: { texto: "La consulta queda descartada. ¿Seguir?", confirmar: "Sí, descartar", volver: "No, volver" },
      },
      cambiarCorreo: {
        abrir: "Cambiar el correo",
        correo: "Correo nuevo",
        enviar: "Cambiar el correo",
        enviando: "Cambiando…",
        error: "No se pudo cambiar el correo. Probá de nuevo.",
        ayuda: "Antes de entregar los accesos cambia solo el del alta. Después, también el de la cuenta de la persona.",
      },
      mandarEnlace: {
        abrir: "Mandar el enlace por correo",
        enviando: "Mandando…",
        error: "No se pudo mandar el correo. Probá de nuevo.",
        pregunta: { texto: "Se arma un enlace nuevo y se manda al correo del alta. El anterior deja de valer. ¿Mandarlo?", confirmar: "Mandar el enlace", volver: "No, volver" },
      },
      reenviarAccesos: {
        abrir: "Reenviar accesos",
        enviando: "Reenviando…",
        error: "No se pudieron reenviar los accesos. Probá de nuevo.",
        pregunta: { texto: "Se cambia la contraseña provisoria y se manda de nuevo. La anterior deja de valer. ¿Reenviar los accesos?", confirmar: "Reenviar los accesos", volver: "No, volver" },
      },
      marcarConsulta: {
        abrir: "Marcar como contactada",
        enviando: "Marcando…",
        error: "No se pudo marcar. Probá de nuevo.",
      },
      /** «Nueva alta» (`/altas/nueva`). */
      nuevaTitulo: "Nueva alta",
      nuevaDescripcion: "Armá la vista previa de una persona que te contactó. Es el mismo cliente y el mismo sitio que arma ella sola, sin vencimiento.",
      formulario: {
        etiqueta: "Datos de la nueva alta",
        rubro: "Rubro",
        nombre: "Nombre de la persona",
        marca: "Nombre de la marca",
        colores: "Colores (hasta tres)",
        oscuro: "Prefiere el fondo oscuro",
        correo: "Correo (para mandarle el enlace y entregarle los accesos)",
        whatsapp: "WhatsApp",
        crear: "Armar la vista previa",
        creando: "Armando…",
        error: "No se pudo armar la vista previa. Probá de nuevo.",
        cancelar: "Cancelar",
        listo: "Vista previa armada",
        copiar: "Copiar el enlace",
        copiado: "Enlace copiado",
        mandar: "Mandarlo por correo",
        mandando: "Mandando…",
        mandado: "Mandado al correo del alta.",
        verFicha: "Ver la ficha",
        otra: "Armar otra",
      },
    },
    /**
     * «Cobros · Mercado Pago» (`/cobros/mercado-pago`, D92): las credenciales de la cuenta de Mercado Pago de Axs. Nunca se muestra el
     * valor: solo cómo termina, si es de prueba, quién lo cambió y cuándo.
     */
    mercadoPago: {
      titulo: "Cobros · Mercado Pago",
      menu: "Mercado Pago",
      descripcion: "La cuenta de Mercado Pago con que cobra Axs. Para cambiar de cuenta, pegá las credenciales nuevas acá: no hace falta tocar el servidor.",
      etiqueta: "Credenciales de Mercado Pago",
      credenciales: { accessToken: "Token de acceso", secretoDeAvisos: "Clave secreta de los avisos" },
      ayudas: {
        accessToken: "Antes de guardarlo, se prueba contra Mercado Pago.",
        secretoDeAvisos: "Mercado Pago no deja probarla: revisá que sea la de los avisos de la misma cuenta.",
      },
      /** `{{terminacion}}` son los últimos cuatro caracteres. */
      configurado: "Configurado, termina en …{{terminacion}}",
      sinConfigurar: "Sin configurar",
      dePrueba: "De prueba",
      deProduccion: "De producción",
      /** `{{quien}}` es el correo de quien la cambió y `{{fecha}}`, el día. */
      cambiado: "Cambiado por {{quien}} el {{fecha}}",
      seUsanLasDelServidor: "Se usan las del servidor",
      seUsanLasDelServidorDetalle: "Mientras no estén las dos guardadas acá, Axs cobra con las credenciales del entorno del servidor.",
      sinCredenciales: "No hay credenciales ni acá ni en el servidor: todavía no se cobra con Mercado Pago.",
      incompletas: "Falta la otra credencial: hasta que estén las dos, no se usan las de acá.",
      sinClave: "Falta configurar la clave de cifrado del servidor: sin ella no se pueden guardar las credenciales.",
      /** Hay guardadas y la clave del servidor no las descifra (D92, regla 8): en producción, Axs no puede cobrar hasta arreglarlo. */
      ilegibles:
        "No se pueden leer las credenciales guardadas: la clave de cifrado del servidor no es la que se usó para guardarlas. Volvé a cargarlas o restaurá la clave.",
      cargar: "Cargar",
      reemplazar: "Reemplazar",
      guardar: "Guardar",
      campo: "Pegá el valor completo",
      borrar: "Borrar",
      preguntaDelBorrado: "Sin esta credencial, Axs vuelve a cobrar con las del servidor. ¿La borrás?",
      /** Sin Mercado Pago en el entorno del servidor no hay a qué volver (D96). */
      preguntaDelBorradoSinServidor: "El servidor no tiene otras credenciales de Mercado Pago: sin esta, Axs no puede cobrar con Mercado Pago. ¿La borrás?",
      confirmarBorrado: "Sí, borrar",
      volver: "No, volver",
      enviando: "Guardando…",
      error: "No se pudo guardar. Volvé a intentarlo.",
    },
    /** La franja arriba del espacio de un cliente cuando el pago está atrasado, el sitio pausado o la suscripción vencida. */
    franja: {
      /** Para quien no puede ver los cobros: no se le dice nada del pago, solo a quién avisar. */
      sinPermiso: "Hay un tema con el pago del sitio. Avisale a quien lo administra.",
      accion: "Ir a pagar",
    },
    /** La vista que reemplaza a `unauthorized` de Payload. */
    sinAcceso: {
      titulo: "No tenés acceso a esta parte del panel.",
      salir: "Salir",
    },
  },
};
