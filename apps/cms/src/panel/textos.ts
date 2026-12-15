/**
 * Los textos del panel en español rioplatense. Payload trae `es` (`@payloadcms/translations`), que
 * tutea; acá van las sobrescrituras en voseo de lo que más se ve, y un grupo `axs` con los textos
 * propios de los componentes del panel. Payload los mezcla sobre su diccionario: lo que no está
 * acá queda como lo trae `es`. Sin raya larga (em-dash) en ningún texto.
 *
 * Es un módulo puro (sin imports): lo leen la configuración, los componentes y los tests.
 */
export const TEXTOS_DEL_PANEL = {
  authentication: {
    alreadyLoggedIn: "Ya iniciaste sesión",
    backToLogin: "Volver al ingreso",
    beginCreateFirstUser: "Para empezar, creá tu primera persona.",
    forgotPassword: "¿Te olvidaste la contraseña?",
    forgotPasswordEmailInstructions:
      "Escribí tu correo electrónico. Te vamos a mandar un mensaje con las instrucciones para restablecer tu contraseña.",
    forgotPasswordQuestion: "¿Te olvidaste la contraseña?",
    forgotPasswordUsernameInstructions:
      "Escribí tu nombre de usuario. Vas a recibir las instrucciones para restablecer tu contraseña en el correo asociado.",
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
    enterURL: "Escribí una URL",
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
  validation: {
    emailAddress: "Escribí un correo electrónico válido.",
    enterNumber: "Escribí un número válido.",
  },
  /** Los textos propios de los componentes del panel de Axs. */
  axs: {
    /** La palabra de la marca, en minúscula como en la maqueta: la dibuja `Logo`. */
    marca: "axs",
    /** La letra del ícono chico de la marca: la dibuja `Icono`. */
    inicial: "a",
  },
};
