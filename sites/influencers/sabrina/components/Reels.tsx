import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeSabrinaReels } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { reelsParaLaPasarela } from "@/lib/reels";
import { Reveal } from "@axs/secciones/basicos";
import { PasarelaReels } from "./PasarelaReels";

/**
 * Sección de reels: decide si existe y dibuja su encabezado. La interacción (paso de un
 * reel a otro, reproducción, sonido) vive en PasarelaReels, que es de cliente.
 * Sin reels que se puedan dibujar (ninguno, o ninguno con su video) no se dibuja nada.
 */
export function Reels({ seccion }: PropiedadesDeSeccion<SeccionDeSabrinaReels>) {
  const lista = reelsParaLaPasarela(seccion.reels);
  if (lista.length === 0) return null;

  // En escritorio el encabezado ocupa la parte alta de la columna de texto, al lado del
  // video; en el celular va arriba de todo. Lo ubica la grilla de PasarelaReels.
  const encabezado =
    seccion.titulo || seccion.copete ? (
      <Reveal style={{ maxWidth: 640 }}>
        {seccion.titulo && (
          <h2
            id="reels-titulo"
            className="serif"
            style={{
              fontWeight: 500,
              fontSize: "clamp(30px,4.8vw,56px)",
              lineHeight: 1.04,
              letterSpacing: "-.01em",
              margin: "0 0 18px",
              color: "var(--texto)",
              textWrap: "balance",
            }}
          >
            {seccion.titulo}
          </h2>
        )}
        {seccion.copete && (
          <p style={{ margin: 0, fontSize: "clamp(16px,1.5vw,18px)", lineHeight: 1.7, color: "var(--texto-tenue)" }}>
            {seccion.copete}
          </p>
        )}
      </Reveal>
    ) : null;

  return (
    <section
      id={anclaDe(seccion.tipo)}
      aria-labelledby={seccion.titulo ? "reels-titulo" : undefined}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "linear-gradient(180deg,var(--fondo) 0%,var(--fondo-reels) 46%,var(--fondo) 100%)",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <PasarelaReels reels={lista} textoDelEnlace={seccion.textoDelEnlace} encabezado={encabezado} />
      </div>
    </section>
  );
}
