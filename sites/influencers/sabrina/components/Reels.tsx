import type { SeccionReels } from "@axs/cms-client";
import { Reveal } from "./Reveal";
import { PasarelaReels } from "./PasarelaReels";
import { esEnlaceSeguro } from "@/lib/reels";

/**
 * Sección de reels: decide si existe y dibuja su encabezado. La interacción (paso de un
 * reel a otro, reproducción, sonido) vive en PasarelaReels, que es de cliente.
 * Sin reels cargados no se dibuja nada (un CMS viejo manda la sección vacía).
 */
export function Reels({ reels }: { reels: SeccionReels }) {
  if (reels.reels.length === 0) return null;

  // Un enlace que no es https:// no llega al cliente: ni como href ni dentro de los datos
  // que viajan al componente de cliente. PasarelaReels lo vuelve a comprobar.
  const lista = reels.reels.map((reel) => (esEnlaceSeguro(reel.enlace) ? reel : { ...reel, enlace: "" }));

  // En escritorio el encabezado ocupa la parte alta de la columna de texto, al lado del
  // video; en el celular va arriba de todo. Lo ubica la grilla de PasarelaReels.
  const encabezado =
    reels.titulo || reels.copete ? (
      <Reveal style={{ maxWidth: 640 }}>
        {reels.titulo && (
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
            {reels.titulo}
          </h2>
        )}
        {reels.copete && (
          <p style={{ margin: 0, fontSize: "clamp(16px,1.5vw,18px)", lineHeight: 1.7, color: "var(--texto-tenue)" }}>
            {reels.copete}
          </p>
        )}
      </Reveal>
    ) : null;

  return (
    <section
      id="reels"
      aria-labelledby={reels.titulo ? "reels-titulo" : undefined}
      style={{
        position: "relative",
        overflow: "hidden",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "linear-gradient(180deg,var(--fondo) 0%,var(--fondo-reels) 46%,var(--fondo) 100%)",
      }}
    >
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <PasarelaReels reels={lista} encabezado={encabezado} />
      </div>
    </section>
  );
}
