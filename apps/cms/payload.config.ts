import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "path";
import { fileURLToPath } from "url";
import { CambiosDeAcceso } from "./src/collections/CambiosDeAcceso";
import { Clientas } from "./src/collections/Clientas";
import { Usuarios } from "./src/collections/Usuarios";
import { Medios } from "./src/collections/Medios";
import { Perfiles } from "./src/collections/Perfiles";
import { Videos, crearCarpetaDeVideos } from "./src/collections/Videos";
import { Parametros } from "./src/globals/Parametros";
import { SitioSabrina } from "./src/globals/SitioSabrina";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default buildConfig({
  admin: {
    user: Usuarios.slug,
    importMap: {
      baseDir: __dirname,
    },
  },
  collections: [Clientas, Usuarios, Perfiles, CambiosDeAcceso, Medios, Videos],
  globals: [SitioSabrina, Parametros],
  // La carpeta de videos existe desde el arranque: así ninguna foto puede ocupar su lugar.
  onInit: async () => {
    await crearCarpetaDeVideos();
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
  secret: process.env["PAYLOAD_SECRET"] ?? "",
  typescript: {
    outputFile: path.resolve(__dirname, "src/payload-types.ts"),
  },
  serverURL: process.env["PAYLOAD_SERVER_URL"] ?? "http://localhost:3001",
});
