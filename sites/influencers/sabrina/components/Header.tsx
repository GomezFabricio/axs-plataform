import type { Ajustes } from "@axs/cms-client";
import { atributosDeAccion, iconoDeAccion } from "@axs/secciones/acciones";
import { Icono } from "@axs/secciones/basicos";

export function Header({ ajustes }: { ajustes: Ajustes }) {
  const { nombre, cabecera } = ajustes;
  return (
    <header
      style={{
        position: "fixed",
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
}
