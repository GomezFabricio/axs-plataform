import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeComoTrabajo } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { Reveal } from "../../basicos/Reveal";

export function Pasos({ seccion }: PropiedadesDeSeccion<SeccionDeComoTrabajo>) {
  const ultimo = seccion.pasos.length - 1;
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
      <div style={{ maxWidth: 980, margin: "0 auto" }}>
        <Reveal style={{ maxWidth: 620, marginBottom: "clamp(40px,6vw,60px)" }}>
          <h2
            style={{
              fontFamily: "var(--fuente-titulos)",
              fontWeight: 500,
              fontSize: "clamp(30px,4.6vw,54px)",
              lineHeight: 1.05,
              letterSpacing: "-.01em",
              margin: 0,
              color: "var(--texto)",
            }}
          >
            {seccion.titulo}
          </h2>
        </Reveal>

        <div style={{ display: "flex", flexDirection: "column" }}>
          {seccion.pasos.map((paso, i) => (
            <Reveal
              key={i}
              style={{
                display: "flex",
                gap: "clamp(20px,4vw,48px)",
                alignItems: "flex-start",
                padding: "clamp(26px,3vw,38px) 0",
                borderTop: "1px solid var(--borde-tenue)",
                borderBottom: i === ultimo ? "1px solid var(--borde-tenue)" : undefined,
              }}
            >
              <div
                style={{ fontFamily: "var(--fuente-titulos)", fontSize: "clamp(34px,4vw,52px)", color: "var(--acento)", lineHeight: 1, flex: "0 0 auto", minWidth: 48 }}
              >
                {paso.numero}
              </div>
              <div>
                <h3
                  style={{ fontFamily: "var(--fuente-titulos)", fontWeight: 600, fontSize: "clamp(22px,2.6vw,30px)", margin: "0 0 10px", color: "var(--texto)" }}
                >
                  {paso.titulo}
                </h3>
                <p style={{ margin: 0, fontSize: "clamp(15px,1.5vw,17px)", lineHeight: 1.7, color: "var(--texto-secundario)", maxWidth: 560 }}>
                  {paso.descripcion}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
