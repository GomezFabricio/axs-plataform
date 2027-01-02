import type { Ajustes } from "@axs/cms-client";
import { Icono } from "@axs/secciones/basicos";

export function Footer({ ajustes }: { ajustes: Ajustes }) {
  const { pie, datosDeContacto } = ajustes;
  return (
    <footer
      style={{
        position: "relative",
        padding: "clamp(64px,9vw,110px) clamp(20px,5vw,64px) clamp(48px,6vw,72px)",
        background: "var(--pie-fondo)",
        color: "var(--banda-acento)",
      }}
    >
      <div
        style={{
          maxWidth: 1160,
          margin: "0 auto",
          display: "flex",
          flexWrap: "wrap",
          gap: 40,
          justifyContent: "space-between",
          alignItems: "flex-end",
        }}
      >
        <div>
          <div className="serif" style={{ fontWeight: 500, fontSize: "clamp(30px,4vw,46px)", lineHeight: 1.05, color: "var(--pie-titulo)", marginBottom: 14 }}>
            {pie.nombre}
          </div>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--pie-texto)", maxWidth: 340 }}>{pie.descripcion}</p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
          {pie.enlaces.map((enlace, i) => (
            <a
              key={i}
              href={enlace.url}
              target="_blank"
              rel="noopener"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 22px",
                borderRadius: "var(--radio-pill)",
                border: "1px solid var(--pie-borde-enlace)",
                color: "var(--banda-acento)",
                textDecoration: "none",
                fontSize: 14.5,
              }}
            >
              <Icono nombre={enlace.icono} size={20} color="var(--banda-acento)" />
              {enlace.texto}
            </a>
          ))}
        </div>
      </div>
      <div
        style={{
          maxWidth: 1160,
          margin: "clamp(40px,6vw,60px) auto 0",
          paddingTop: 26,
          borderTop: "1px solid var(--pie-divisor)",
          display: "flex",
          flexWrap: "wrap",
          gap: 10,
          justifyContent: "space-between",
          fontSize: 13,
          color: "var(--pie-texto-tenue)",
        }}
      >
        <span>{datosDeContacto.ubicacion}</span>
        <span>{pie.nota}</span>
      </div>
    </footer>
  );
}
