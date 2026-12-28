import { Icono } from "./Icono";

/**
 * La franja de la vista previa (sección 10 del diseño): lista, arriba de la página, lo que impediría publicar el
 * borrador, para que quien lo mira no lo descubra al apretar «Publicar». Los avisos llegan del CMS, ya escritos;
 * el componente no pone ningún texto visible. Sin avisos no dibuja nada.
 *
 * `advertencias` son lo que conviene saber y no impide publicar (el cliente sin suscripción, D57): van en una nota aparte, abajo de la de
 * los avisos y con otro ícono, para que no se lean como «esto impediría publicar». Tampoco llevan texto propio.
 *
 * Sobria y en el flujo de la página: no es fija ni flota, así no tapa ninguna sección (la página la baja). Usa
 * solo las variables de la paleta del sitio, para que se vea como parte de él.
 */
export function AvisosDeVistaPrevia({ avisos, advertencias = [] }: { avisos: readonly string[]; advertencias?: readonly string[] }) {
  if (avisos.length === 0 && advertencias.length === 0) return null;
  return (
    <>
      {avisos.length > 0 ? <Nota lineas={avisos} etiqueta="Avisos de la vista previa" icono="warning-circle" /> : null}
      {advertencias.length > 0 ? <Nota lineas={advertencias} etiqueta="Advertencias de la vista previa" icono="info" /> : null}
    </>
  );
}

function Nota({ lineas, etiqueta, icono }: { lineas: readonly string[]; etiqueta: string; icono: string }) {
  return (
    <aside
      role="note"
      aria-label={etiqueta}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 14,
        padding: "clamp(12px,1.6vw,18px) clamp(20px,5vw,64px)",
        background: "var(--fondo-alterno)",
        color: "var(--texto)",
        borderBottom: "1px solid var(--borde)",
        fontFamily: "var(--fuente-texto)",
      }}
    >
      <Icono nombre={icono} size={22} color="var(--acento-texto)" style={{ flexShrink: 0, marginTop: 1 }} />
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6, fontSize: 14, lineHeight: 1.5 }}>
        {lineas.map((linea, indice) => (
          <li key={indice}>{linea}</li>
        ))}
      </ul>
    </aside>
  );
}
