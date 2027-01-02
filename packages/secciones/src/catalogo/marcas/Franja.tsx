import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeMarcas } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";

/**
 * Los nombres de las marcas van en `--texto-secundario`, sin transparencia: en el celular miden 22 px (texto normal para WCAG,
 * que llama grande desde 24 px) y piden 4,5:1 sobre el fondo alterno. Con `--texto-tenue` al 75 % daban 3,2:1 (D83).
 */
export function Franja({ seccion }: PropiedadesDeSeccion<SeccionDeMarcas>) {
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(64px,9vw,110px) clamp(20px,5vw,64px)",
        background: "var(--fondo-alterno)",
        borderTop: "1px solid var(--franja-borde)",
        borderBottom: "1px solid var(--franja-borde)",
      }}
    >
      <Reveal style={{ maxWidth: 1100, margin: "0 auto", textAlign: "center" }}>
        <p style={{ fontSize: 14, color: "var(--texto-secundario)", margin: "0 0 clamp(28px,4vw,44px)", letterSpacing: ".01em" }}>
          {seccion.copete}
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(28px,5vw,64px)", alignItems: "center", justifyContent: "center" }}>
          {seccion.marcas.map((marca, i) => (
            <span
              key={i}
              style={{ fontFamily: "var(--fuente-titulos)", fontSize: "clamp(22px,2.6vw,30px)", color: "var(--texto-secundario)" }}
            >
              {marca}
            </span>
          ))}
        </div>
      </Reveal>
    </section>
  );
}
