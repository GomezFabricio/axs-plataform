import type { Ajustes } from "@axs/cms-client";
import { Icono } from "./Icono";

/**
 * El pie de un sitio genérico (diseño, sección 10): el nombre de la marca, su descripción, las redes (si el cliente cargó
 * alguna: la plantilla nace sin, D51) y la nota. Sin «Hecho con Axs» por ahora (es de la vidriera, proyecto 7).
 */
export function PieGenerico({ ajustes }: { ajustes: Ajustes }) {
  const { pie } = ajustes;
  return (
    <footer
      style={{
        padding: "clamp(56px,8vw,96px) clamp(20px,5vw,64px) clamp(40px,5vw,56px)",
        background: "var(--fondo-alterno)",
        borderTop: "1px solid var(--borde-tenue)",
        color: "var(--texto-secundario)",
        fontFamily: "var(--fuente-texto)",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: 32, justifyContent: "space-between", alignItems: "flex-end" }}>
        <div style={{ maxWidth: 420 }}>
          <p style={{ margin: "0 0 12px", fontFamily: "var(--fuente-titulos)", fontWeight: 500, fontSize: "clamp(26px,3.4vw,38px)", lineHeight: 1.1, color: "var(--texto)" }}>
            {pie.nombre}
          </p>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6 }}>{pie.descripcion}</p>
        </div>
        {pie.enlaces.length > 0 ? (
          <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexWrap: "wrap", gap: 12 }}>
            {pie.enlaces.map((enlace, i) => (
              <li key={i}>
                <a
                  href={enlace.url}
                  target="_blank"
                  rel="noopener"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 18px",
                    borderRadius: "var(--radio-pill, 999px)",
                    border: "1px solid var(--borde)",
                    color: "var(--texto)",
                    textDecoration: "none",
                    fontSize: 14,
                  }}
                >
                  <Icono nombre={enlace.icono} size={18} color="var(--acento-texto)" />
                  {enlace.texto}
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
      <p
        style={{
          maxWidth: 1160,
          margin: "clamp(32px,5vw,48px) auto 0",
          paddingTop: 20,
          borderTop: "1px solid var(--borde-tenue)",
          fontSize: 13,
          color: "var(--texto-tenue)",
        }}
      >
        {pie.nota}
      </p>
    </footer>
  );
}
