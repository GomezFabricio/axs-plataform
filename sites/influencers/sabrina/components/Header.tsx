import type { Ajustes } from "@axs/cms-client";
import { atributosDeAccion, iconoDeAccion } from "@axs/secciones/acciones";
import { hayBandera, Icono } from "@axs/secciones/basicos";

/**
 * La cabecera fija. Con bandera, la franja va arriba en el flujo de la página y la cabecera se corre solo mientras
 * la franja se ve (diseño, sección 5), sin escuchar el scroll: cuelga de un contenedor `sticky` de alto cero que va
 * justo después de la franja. Mientras la franja se ve, el contenedor queda debajo de ella; cuando la franja se va,
 * se pega arriba de la ventana y la cabecera queda donde siempre. Sin bandera, la cabecera de siempre, fija a la
 * ventana: el HTML es el de antes (`tests/bandera.test.tsx`).
 */
export function Header({ ajustes }: { ajustes: Ajustes }) {
  const { nombre, cabecera } = ajustes;
  const conBandera = hayBandera(ajustes);
  const cabeza = (
    <header
      style={{
        position: conBandera ? "absolute" : "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 50,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "clamp(14px,2vw,22px) clamp(20px,5vw,64px)",
      }}
    >
      <a
        href="#top"
        className="serif"
        style={{
          fontWeight: 500,
          fontSize: "clamp(22px,2.4vw,28px)",
          letterSpacing: ".01em",
          color: "var(--texto)",
          textDecoration: "none",
          lineHeight: 1,
        }}
      >
        {nombre}
      </a>
      <a
        {...atributosDeAccion(cabecera.boton.accion, ajustes)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 9,
          background: "var(--acento)",
          color: "var(--texto-sobre-acento)",
          padding: "14px 20px",
          borderRadius: "var(--radio-pill)",
          fontWeight: 600,
          fontSize: 14,
          textDecoration: "none",
          boxShadow: "var(--sombra-acento)",
        }}
      >
        <Icono nombre={iconoDeAccion(cabecera.boton.accion)} size={18} color="var(--texto-sobre-acento)" />
        <span>{cabecera.boton.texto}</span>
      </a>
    </header>
  );
  return conBandera ? <div style={{ position: "sticky", top: 0, height: 0, zIndex: 50 }}>{cabeza}</div> : cabeza;
}
