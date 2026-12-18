import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeTestimonios, Testimonio } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";
import { Icono } from "../../basicos/Icono";

export function DestacadoYLista({ seccion }: PropiedadesDeSeccion<SeccionDeTestimonios>) {
  const destacado = seccion.testimonios.find((t) => t.destacado);
  const resto = seccion.testimonios.filter((t) => !t.destacado);

  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "var(--fondo)",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <Reveal style={{ marginBottom: "clamp(40px,6vw,60px)", maxWidth: 560 }}>
          <h2
            style={{
              fontFamily: "var(--fuente-titulos)",
              fontWeight: 500,
              fontSize: "clamp(30px,4.8vw,56px)",
              lineHeight: 1.04,
              letterSpacing: "-.01em",
              margin: 0,
              color: "var(--texto)",
            }}
          >
            {seccion.titulo}
          </h2>
        </Reveal>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 22 }}>
          {destacado && <TestimonioDestacado testimonio={destacado} />}

          {resto.length > 0 && (
            <div style={{ flex: "1 1 280px", minWidth: 240, display: "flex", flexDirection: "column", gap: 22 }}>
              {resto.map((testimonio, i) => (
                <TestimonioSimple key={i} testimonio={testimonio} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function TestimonioDestacado({ testimonio }: { testimonio: Testimonio }) {
  return (
    <Reveal
      as="div"
      style={{
        flex: "2 1 420px",
        minWidth: 300,
        margin: 0,
        background: "linear-gradient(160deg,var(--destacado-inicio) 0%,var(--destacado-fin) 100%)",
        borderRadius: 20,
        padding: "clamp(30px,3.6vw,48px)",
        boxShadow: "var(--sombra-destacado)",
      }}
    >
      <blockquote style={{ margin: 0 }}>
        <Icono nombre="quotes" peso="fill" size={38} style={{ opacity: 0.55 }} />
        <p
          style={{ fontFamily: "var(--fuente-titulos)", fontSize: "clamp(24px,3vw,38px)", lineHeight: 1.28, color: "var(--texto)", margin: "14px 0 26px", fontWeight: 500 }}
        >
          {testimonio.cita}
        </p>
        <footer style={{ fontSize: 15, color: "var(--texto-secundario)" }}>
          <strong style={{ fontWeight: 700 }}>{testimonio.nombre}</strong>, {testimonio.rol}
        </footer>
      </blockquote>
    </Reveal>
  );
}

function TestimonioSimple({ testimonio }: { testimonio: Testimonio }) {
  return (
    <Reveal
      as="div"
      style={{
        margin: 0,
        background: "var(--superficie)",
        borderRadius: 20,
        padding: "clamp(26px,2.8vw,34px)",
        boxShadow: "var(--sombra-testimonio)",
        flex: 1,
      }}
    >
      <blockquote style={{ margin: 0 }}>
        <p style={{ fontSize: 16, lineHeight: 1.6, color: "var(--texto-de-tarjeta)", margin: "0 0 18px" }}>{testimonio.cita}</p>
        <footer style={{ fontSize: 14, color: "var(--texto-secundario)" }}>
          <strong style={{ fontWeight: 700 }}>{testimonio.nombre}</strong>, {testimonio.rol}
        </footer>
      </blockquote>
    </Reveal>
  );
}
