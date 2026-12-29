/**
 * Lo que se ve cuando una vista previa venció o no se pudo abrir: nunca el sitio publicado en lugar del borrador. La comparten la del panel
 * (`/vista-previa/no-disponible`) y la del alta (`/vista-previa/alta`), cada una con sus textos (`lib/textosDeLaAplicacion.ts`): la persona
 * del alta no tiene panel al cual volver. El color y las fuentes son los de la paleta del layout de la vista previa.
 */
export function VistaNoDisponible({ titulo, explicacion }: { titulo: string; explicacion: string }) {
  return (
    <main
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: "clamp(24px,6vw,80px)",
        background: "var(--fondo)",
        color: "var(--texto)",
      }}
    >
      <div style={{ maxWidth: "34rem" }}>
        <h1 style={{ margin: 0, fontFamily: "var(--fuente-titulos)", fontWeight: 500, fontSize: "clamp(30px,4vw,44px)", lineHeight: 1.1 }}>{titulo}</h1>
        <p style={{ margin: "16px 0 0", fontFamily: "var(--fuente-texto)", color: "var(--texto-secundario)", fontSize: 17, lineHeight: 1.6 }}>{explicacion}</p>
      </div>
    </main>
  );
}
