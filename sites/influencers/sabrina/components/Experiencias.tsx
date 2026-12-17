import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeSabrinaExperiencias } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { hayArchivo } from "@/lib/archivos";
import { Reveal } from "./Reveal";
import { Icono } from "./Icono";

export function Experiencias({ seccion }: PropiedadesDeSeccion<SeccionDeSabrinaExperiencias>) {
  // Una experiencia sin foto no se dibuja: no queda una figura con el texto y una caja en blanco.
  const experiencias = seccion.experiencias.filter((experiencia) => hayArchivo(experiencia.imagen));
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        position: "relative",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "linear-gradient(180deg,var(--fondo-alterno) 0%,var(--fondo-tenido) 100%)",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <Reveal style={{ maxWidth: 640, marginBottom: "clamp(40px,6vw,60px)" }}>
          <h2
            className="serif"
            style={{
              fontWeight: 500,
              fontSize: "clamp(30px,4.8vw,56px)",
              lineHeight: 1.04,
              letterSpacing: "-.01em",
              margin: "0 0 18px",
              color: "var(--texto)",
            }}
          >
            {seccion.titulo}
          </h2>
          <p style={{ margin: 0, fontSize: "clamp(16px,1.5vw,18px)", lineHeight: 1.7, color: "var(--texto-tenue)" }}>
            {seccion.copete}
          </p>
        </Reveal>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
          {experiencias.map((exp, i) => (
            <Reveal key={i} as="figure" style={{ flex: "1 1 380px", minWidth: 280, margin: 0 }}>
              <div style={{ borderRadius: "var(--radio-md)", overflow: "hidden", boxShadow: "var(--sombra-foto-experiencia)" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={exp.imagen.url}
                  alt={exp.imagen.textoAlternativo}
                  style={{ width: "100%", height: "clamp(240px,32vw,380px)", objectFit: "cover" }}
                />
              </div>
              <figcaption style={{ marginTop: 18 }}>
                <div className="serif" style={{ fontSize: "clamp(22px,2.4vw,28px)", color: "var(--texto)" }}>{exp.titulo}</div>
                <div style={{ fontSize: 14.5, color: "var(--texto-tenue)", marginTop: 4 }}>{exp.descripcion}</div>
              </figcaption>
            </Reveal>
          ))}
        </div>

        <Reveal style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: 30, alignItems: "center" }}>
          <span style={{ fontSize: 14.5, color: "var(--texto-tenue)" }}>{seccion.tituloTambienOrganizo}</span>
          {seccion.tambienOrganizo.map((etiqueta, i) => (
            <span
              key={i}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 9,
                background: "var(--superficie)",
                border: "1px solid var(--chip-borde)",
                borderRadius: "var(--radio-pill)",
                padding: "10px 20px",
                fontSize: 14.5,
                color: "var(--texto-de-tarjeta)",
              }}
            >
              <Icono nombre={etiqueta.icono} size={18} />
              {etiqueta.texto}
            </span>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
