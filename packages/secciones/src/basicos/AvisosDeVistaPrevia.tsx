import { Icono } from "./Icono";

/**
 * La franja de la vista previa (sección 10 del diseño): lista, arriba de la página, lo que impediría publicar el
 * borrador, para que quien lo mira no lo descubra al apretar «Publicar». Los avisos llegan del CMS, ya escritos;
 * el componente no pone ningún texto visible. Sin avisos no dibuja nada.
 *
 * Sobria y en el flujo de la página: no es fija ni flota, así no tapa ninguna sección (la página la baja). Usa
 * solo las variables de la paleta del sitio, para que se vea como parte de él.
 */
export function AvisosDeVistaPrevia({ avisos }: { avisos: readonly string[] }) {
  if (avisos.length === 0) return null;
  return (
    <aside
      role="note"
      aria-label="Avisos de la vista previa"
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 14,
        padding: "clamp(12px,1.6vw,18px) clamp(20px,5vw,64px)",
        background: "var(--fondo-alterno)",
        color: "var(--texto)",
        borderBottom: "1px solid var(--borde)",
        borderLeft: "3px solid var(--acento)",
        fontFamily: "var(--fuente-texto)",
      }}
    >
      <Icono nombre="warning-circle" size={22} color="var(--acento-texto)" style={{ flexShrink: 0, marginTop: 1 }} />
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6, fontSize: 14, lineHeight: 1.5 }}>
        {avisos.map((aviso, indice) => (
          <li key={indice}>{aviso}</li>
        ))}
      </ul>
    </aside>
  );
}
