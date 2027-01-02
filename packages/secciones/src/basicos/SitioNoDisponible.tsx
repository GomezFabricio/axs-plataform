/**
 * La página neutra que ve el público de un sitio sin servicio (diseño de suscripciones y cobros, sección 18, D12 y D61): el mensaje
 * que manda el CMS (`textoDelSitioNoDisponible`, un parámetro), centrado. Sin cabecera, sin pie y sin ninguna marca: ni la del cliente
 * ni la de Axs. El componente no escribe ningún texto propio.
 *
 * Pinta con el fondo y el texto de la paleta de la raíz, que el sitio pone neutra (`PALETA_NEUTRA`) cuando dibuja esta página. Como
 * todo básico, no nombra ninguna fuente: pide la variable del texto y el sitio decide cuál es.
 */
export function SitioNoDisponible({ mensaje }: { mensaje: string }) {
  return (
    <main
      style={{
        boxSizing: "border-box",
        minHeight: "100dvh",
        margin: 0,
        display: "grid",
        placeItems: "center",
        padding: "clamp(24px,6vw,64px)",
        background: "var(--fondo)",
        color: "var(--texto)",
        fontFamily: "var(--fuente-texto)",
      }}
    >
      <p style={{ margin: 0, maxWidth: "36ch", fontSize: "clamp(17px,1.6vw,20px)", lineHeight: 1.5, textAlign: "center", textWrap: "balance" }}>{mensaje}</p>
    </main>
  );
}
