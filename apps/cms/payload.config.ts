import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { es } from "@payloadcms/translations/languages/es";
import path from "path";
import sharp from "sharp";
import { fileURLToPath } from "url";
import { Altas } from "./src/collections/Altas";
import { CambiosDeAcceso } from "./src/collections/CambiosDeAcceso";
import { Clientas } from "./src/collections/Clientas";
import { AvisosDePago } from "./src/collections/cobros/AvisosDePago";
import { AvisosEnviados } from "./src/collections/cobros/AvisosEnviados";
import { CambiosDeParametros } from "./src/collections/cobros/CambiosDeParametros";
import { Cobros } from "./src/collections/cobros/Cobros";
import { Cupones } from "./src/collections/cobros/Cupones";
import { ListasDePrecios } from "./src/collections/cobros/ListasDePrecios";
import { RevisionesDeCobros } from "./src/collections/cobros/RevisionesDeCobros";
import { SucesosPendientes } from "./src/collections/cobros/SucesosPendientes";
import { PedidosDeArrepentimiento } from "./src/collections/cobros/PedidosDeArrepentimiento";
import { Suscripciones } from "./src/collections/cobros/Suscripciones";
import { Usuarios } from "./src/collections/Usuarios";
import { Medios } from "./src/collections/Medios";
import { Perfiles } from "./src/collections/Perfiles";
import { Productos } from "./src/collections/Productos";
import { Sitios } from "./src/collections/Sitios";
import { Videos, crearCarpetaDeVideos } from "./src/collections/Videos";
import { CredencialesDeMercadoPago } from "./src/globals/CredencialesDeMercadoPago";
import { Parametros } from "./src/globals/Parametros";
import { registrarLosCorreosDeCobros } from "./src/cobros/servicios/avisar";
import { registrarElOyenteDelAlta } from "./src/altas/servicios/entregarAccesos";
import { advertirSiNoHayAdaptadorDeCorreo } from "./src/cobros/adaptadores/correoDePayload";
import { advertirSiNoHayProxiesDeConfianza } from "./src/cobros/servicios/direccion";
import { BLOQUES } from "./src/secciones/bloques";
import {
  RUTA_DE_ALTAS,
  RUTA_DE_CLAVE_NUEVA,
  RUTA_DE_CLIENTAS,
  RUTA_DE_COBROS,
  RUTA_DE_EQUIPO,
  RUTA_DE_FOTOS_Y_VIDEOS,
  RUTA_DE_LA_FICHA,
  RUTA_DE_LA_FICHA_DEL_ALTA,
  RUTA_DE_MERCADO_PAGO,
  RUTA_DE_NUEVA_ALTA,
  RUTA_DE_PERSONAS,
  RUTA_DE_PRIMEROS_PASOS,
  RUTA_DE_SUSCRIPCION,
  RUTA_PARA_REVISAR,
} from "./src/panel/rutas";
import { ICONO_DE_LA_PESTANA } from "./src/panel/iconoDeLaPestana";
import { TEXTOS_DEL_PANEL } from "./src/panel/textos";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Los correos de cobros salen de los sucesos (sección 18, D53): el oyente se registra una vez por proceso, como el del proyecto 6.
registrarLosCorreosDeCobros();
// Los accesos de un alta pagada salen del mismo suceso (sección 10 del alta, D64): el oyente se registra una vez por proceso, en `globalThis`.
registrarElOyenteDelAlta();

export default buildConfig({
  admin: {
    user: Usuarios.slug,
    // Un solo tema (el claro de la marca de Axs): sin selector de tema y sin el oscuro de Payload.
    theme: "light",
    // «15 de diciembre 2026, 14:30»: el mes sale en español por el idioma, pero el patrón por defecto
    // de Payload (`MMMM do yyyy, h:mm a`) agrega el ordinal inglés ("15°") y AM/PM. La zona horaria
    // del registro de cambios se decide aparte (DP24).
    dateFormat: "d 'de' MMMM yyyy, HH:mm",
    meta: {
      titleSuffix: " | Axs",
      description: "Panel de Axs",
      // El ícono de la pestaña: la «a» de Axs (texto en un SVG), en lugar del de Payload.
      icons: [{ rel: "icon", type: "image/svg+xml", url: ICONO_DE_LA_PESTANA }],
    },
    components: {
      // El menú lateral propio (espacio, buscador, ítems y cuenta), en lugar del de Payload. Calcula lo que
      // muestra en el servidor; no decide nada de seguridad.
      Nav: "/src/panel/componentes/Menu#Menu",
      // La franja de cobros arriba de todo el espacio de un cliente cuando el pago está atrasado, el sitio pausado o la suscripción
      // vencida (diseño de suscripciones y cobros, sección 11). La plantilla de Payload la dibuja arriba del menú en cada vista.
      header: ["/src/panel/componentes/FranjaDeCobros#FranjaDeCobros"],
      // La marca de Axs en el ingreso (`Logo`) y en el ícono chico del panel (`Icono`).
      graphics: {
        Logo: "/src/panel/componentes/Logo#Logo",
        Icon: "/src/panel/componentes/Icono#Icono",
      },
      views: {
        // El inicio: el de Axs o el resumen de la clienta, según el espacio. Payload ya lo envuelve en su
        // plantilla; la comprobación de permiso la hace `Inicio` con `exigirVista`.
        dashboard: { Component: "/src/panel/vistas/Inicio#Inicio" },
        // Quien tiene sesión pero no puede entrar al panel: con la marca de la contraseña provisoria,
        // se lo lleva a elegir la nueva; si no, un mensaje con "Volver al inicio" y "Salir".
        unauthorized: { Component: "/src/panel/vistas/SinAcceso#SinAcceso" },
        // "¿Te olvidaste la contraseña?": sin el formulario de correo mientras no haya envío de correos.
        forgot: { Component: "/src/panel/vistas/OlvidoDeClave#OlvidoDeClave" },
        // Fotos y videos en una sola biblioteca por espacio (`/admin/fotos-y-videos`). Pide su permiso con `exigirVista`.
        fotosYVideos: {
          Component: "/src/panel/vistas/FotosYVideos#FotosYVideos",
          path: RUTA_DE_FOTOS_Y_VIDEOS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.biblioteca.titulo },
        },
        // El equipo del espacio de una clienta (`/admin/equipo`). Pide `personas.ver` con `exigirVista`.
        equipo: {
          Component: "/src/panel/vistas/Equipo#Equipo",
          path: RUTA_DE_EQUIPO,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.equipo.titulo },
        },
        // Todas las personas del panel (`/admin/personas`): solo en el espacio Axs, y con `personas.ver`.
        personas: {
          Component: "/src/panel/vistas/Personas#Personas",
          path: RUTA_DE_PERSONAS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.personas.titulo },
        },
        // Las clientas de Axs (`/admin/clientas`): solo en el espacio Axs, y con `clientas.ver`.
        clientas: {
          Component: "/src/panel/vistas/Clientas#Clientas",
          path: RUTA_DE_CLIENTAS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.clientas.titulo },
        },
        // Las altas del espacio Axs (diseño del alta con vista previa, sección 12): la lista, «Nueva alta» y la ficha de cada una. La lista y la
        // ficha piden `altas.ver` con `exigirVista`; «Nueva alta», `altas.administrar`. «Nueva alta» va antes que la ficha: `/altas/:id`
        // también la cubriría.
        altas: {
          Component: "/src/panel/vistas/Altas#Altas",
          path: RUTA_DE_ALTAS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.altas.titulo },
        },
        nuevaAlta: {
          Component: "/src/panel/vistas/NuevaAlta#NuevaAlta",
          path: RUTA_DE_NUEVA_ALTA,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.altas.nuevaTitulo },
        },
        fichaDelAlta: {
          Component: "/src/panel/vistas/FichaDelAlta#FichaDelAlta",
          path: RUTA_DE_LA_FICHA_DEL_ALTA,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.altas.titulo },
        },
        // «Primeros pasos» del cliente del espacio (`/admin/primeros-pasos`, diseño del alta con vista previa, sección 11): pide `sitio.editar` con
        // `exigirVista`.
        primerosPasos: {
          Component: "/src/panel/vistas/PrimerosPasos#PrimerosPasos",
          path: RUTA_DE_PRIMEROS_PASOS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.primerosPasos.titulo },
        },
        // La suscripción del cliente del espacio (`/admin/suscripcion`): pide `cobros.ver` con `exigirVista` (sección 11 de cobros).
        suscripcion: {
          Component: "/src/panel/vistas/Suscripcion#Suscripcion",
          path: RUTA_DE_SUSCRIPCION,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.suscripcion.titulo },
        },
        // Los cobros del espacio Axs (sección 12 de cobros): la lista, «Para revisar» y la ficha de una suscripción. Las tres piden
        // `cobros.administrar` con `exigirVista`. «Para revisar» va antes que la ficha: `/cobros/:id` también la cubriría.
        cobros: {
          Component: "/src/panel/vistas/Cobros#Cobros",
          path: RUTA_DE_COBROS,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.cobros.titulo },
        },
        paraRevisar: {
          Component: "/src/panel/vistas/ParaRevisar#ParaRevisar",
          path: RUTA_PARA_REVISAR,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.cobros.revisar.titulo },
        },
        // Las credenciales de Mercado Pago de Axs (D92): pide `cobros.configurarCredenciales` con `exigirVista`. Va antes que la ficha, que
        // también cubriría `/cobros/mercado-pago`.
        mercadoPago: {
          Component: "/src/panel/vistas/CobrosMercadoPago#CobrosMercadoPago",
          path: RUTA_DE_MERCADO_PAGO,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.mercadoPago.titulo },
        },
        fichaDeSuscripcion: {
          Component: "/src/panel/vistas/FichaDeSuscripcion#FichaDeSuscripcion",
          path: RUTA_DE_LA_FICHA,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.cobros.titulo },
        },
        // La pantalla de la contraseña nueva. Es la única vista propia que no pasa por `exigirVista`.
        claveNueva: {
          Component: "/src/panel/vistas/ClaveNueva#ClaveNueva",
          path: RUTA_DE_CLAVE_NUEVA,
          exact: true,
          meta: { title: TEXTOS_DEL_PANEL.axs.claveNueva.titulo },
        },
      },
    },
    importMap: {
      baseDir: __dirname,
    },
  },
  // El panel habla en español rioplatense y no ofrece otro idioma: lo que Payload no traduce a voseo
  // queda como lo trae `es`, y `TEXTOS_DEL_PANEL` sobrescribe lo más visto.
  i18n: {
    supportedLanguages: { es },
    fallbackLanguage: "es",
    translations: { es: TEXTOS_DEL_PANEL },
  },
  collections: [
    Clientas,
    Usuarios,
    Perfiles,
    CambiosDeAcceso,
    Medios,
    Videos,
    Sitios,
    Productos,
    ListasDePrecios,
    Cupones,
    CambiosDeParametros,
    Suscripciones,
    Cobros,
    AvisosDePago,
    RevisionesDeCobros,
    AvisosEnviados,
    SucesosPendientes,
    PedidosDeArrepentimiento,
    Altas,
  ],
  // Las definiciones de los bloques de sección, que el campo `secciones` de `sitios` nombra.
  blocks: BLOQUES,
  // Las credenciales de Mercado Pago de Axs, cifradas y de solo escritura para las personas (D92).
  globals: [Parametros, CredencialesDeMercadoPago],
  // Sin GraphQL: el CMS solo sirve la API REST. La plantilla de Payload trae su ruta (`api/graphql`), y sumarla abriría un
  // camino que las reglas no esperan (restaurar como borrador por GraphQL pasa `draft` como argumento y
  // `soloAxsCambiaMoldeYClienta` lo lee de `req.query`, D66). Apagado, esa ruta responde 404 aunque alguien la sume.
  graphQL: { disable: true },
  // La carpeta de videos existe desde el arranque: así ninguna foto puede ocupar su lugar.
  onInit: async (payload) => {
    await crearCarpetaDeVideos();
    advertirSiNoHayAdaptadorDeCorreo(payload);
    advertirSiNoHayProxiesDeConfianza(payload);
  },
  editor: lexicalEditor({}),
  // Tope por archivo subido (10 MB): una foto de celular entra holgada.
  // abortOnLimit: sin esto Payload trunca el archivo en silencio y lo guarda corrupto.
  upload: {
    limits: {
      fileSize: 10_000_000,
    },
    abortOnLimit: true,
  },
  db: postgresAdapter({
    pool: {
      connectionString: process.env["DATABASE_URI"] ?? "",
    },
    // En desarrollo push crea/actualiza el esquema sin migrar.
    // En producción y en test el esquema sale de las migraciones (en test, para probarlas).
    push: process.env["NODE_ENV"] !== "production" && process.env["NODE_ENV"] !== "test",
    migrationDir: path.resolve(__dirname, "src/migrations"),
  }),
  // Procesa las fotos al subirlas (el tamaño y los metadatos, en `Medios`).
  sharp,
  secret: process.env["PAYLOAD_SECRET"] ?? "",
  typescript: {
    outputFile: path.resolve(__dirname, "src/payload-types.ts"),
  },
  serverURL: process.env["PAYLOAD_SERVER_URL"] ?? "http://localhost:3001",
});
