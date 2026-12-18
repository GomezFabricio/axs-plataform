import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeProposito } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { Icono } from "../../basicos/Icono";

export function Frase({ seccion }: PropiedadesDeSeccion<SeccionDeProposito>) {
  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(70px,10vw,140px) clamp(20px,5vw,64px)",
        background: "linear-gradient(180deg,var(--fondo-proposito) 0%,var(--fondo-tenido) 100%)",
      }}
    >
      <Reveal style={{ maxWidth: 980, margin: "0 auto", textAlign: "center" }}>
        <Icono
          nombre={seccion.icono}
          size={48}
          style={{ marginBottom: 24, display: "inline-block" }}
        />
        <p
          style={{
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: "clamp(30px,5.2vw,62px)",
            lineHeight: 1.14,
            letterSpacing: "-.01em",
            margin: 0,
            color: "var(--texto)",
            textWrap: "balance",
          }}
        >
          {seccion.texto}
        </p>
      </Reveal>
    </section>
  );
}
