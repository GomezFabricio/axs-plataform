"use client";

import { useState, type FormEvent } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeContacto } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { atributosDeAccion } from "../../enlaces";
import { enlaceDelFormulario } from "../../formulario";
import { Icono } from "../../basicos/Icono";

const ESTILO_INPUT = {
  width: "100%",
  padding: "14px 16px",
  border: "1px solid var(--campo-borde)",
  borderRadius: "var(--radio-sm, 12px)",
  fontFamily: "inherit",
  fontSize: 15,
  color: "var(--texto)",
  background: "var(--campo-fondo)",
  outline: "none",
} as const;

const ESTILO_LABEL = {
  display: "block",
  fontSize: 13,
  fontWeight: 600,
  color: "var(--texto-tenue)",
  marginBottom: 8,
} as const;

export function Formulario({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeContacto>) {
  const [enviado, setEnviado] = useState(false);
  const { formulario, confirmacion } = seccion;

  // El formulario no envía nada a un servidor: abre el WhatsApp del sitio con lo que se escribió (DP5) y
  // confirma en pantalla. El envío real (correo, CRM) queda fuera de este cambio.
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    const texto = (nombre: string) => String(datos.get(nombre) ?? "");
    const enlace = enlaceDelFormulario({ nombre: texto("nombre"), contacto: texto("contacto"), mensaje: texto("mensaje") }, ajustes);
    window.open(enlace.href, "_blank", "noopener");
    setEnviado(true);
  }

  return (
    <section
      id={anclaDe(seccion.tipo)}
      style={{
        fontFamily: "var(--fuente-texto)",
        position: "relative",
        padding: "clamp(80px,12vw,150px) clamp(20px,5vw,64px)",
        background: "linear-gradient(180deg,var(--fondo-tenido) 0%,var(--fondo-tenido-intenso) 100%)",
      }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto", textAlign: "center" }}>
        <h2
          style={{
            fontFamily: "var(--fuente-titulos)",
            fontWeight: 500,
            fontSize: "clamp(32px,5.2vw,62px)",
            lineHeight: 1.03,
            letterSpacing: "-.01em",
            margin: "0 0 18px",
            color: "var(--texto)",
          }}
        >
          {seccion.titulo}
        </h2>
        <p
          style={{
            margin: "0 auto clamp(40px,5vw,52px)",
            fontSize: "clamp(16px,1.6vw,18px)",
            lineHeight: 1.7,
            color: "var(--texto-secundario)",
            maxWidth: 520,
          }}
        >
          {seccion.descripcion}
        </p>

        {enviado ? (
          <div
            style={{
              background: "var(--superficie)",
              borderRadius: 22,
              padding: "clamp(40px,5vw,60px)",
              boxShadow: "var(--sombra-formulario)",
            }}
          >
            <Icono nombre="heart-straight" size={44} />
            <p style={{ fontFamily: "var(--fuente-titulos)", fontSize: "clamp(24px,3vw,34px)", color: "var(--texto)", margin: "18px 0 8px" }}>
              {confirmacion.titulo}
            </p>
            <p style={{ margin: 0, fontSize: 15, color: "var(--texto-secundario)" }}>
              {confirmacion.texto}{" "}
              <a
                {...atributosDeAccion({ tipo: "whatsapp", mensaje: null }, ajustes)}
                style={{ color: "var(--acento-texto)", fontWeight: 600 }}
              >
                {confirmacion.textoDelEnlace}
              </a>
              .
            </p>
          </div>
        ) : (
          // Sin JavaScript (o antes de hidratar) el formulario no puede abrir el WhatsApp: se manda por POST a la misma página, que no
          // lee nada de lo mandado, así lo escrito nunca queda en la dirección (el historial, los registros), y el <noscript> de abajo
          // ofrece el WhatsApp del sitio con el texto del CMS.
          <form
            method="post"
            onSubmit={enviar}
            style={{
              textAlign: "left",
              background: "var(--superficie)",
              borderRadius: 22,
              padding: "clamp(28px,4vw,44px)",
              boxShadow: "var(--sombra-formulario)",
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))",
                gap: 20,
                marginBottom: 20,
              }}
            >
              <label style={{ display: "block" }}>
                <span style={ESTILO_LABEL}>{formulario.etiquetaNombre}</span>
                <input type="text" name="nombre" required style={ESTILO_INPUT} />
              </label>
              <label style={{ display: "block" }}>
                <span style={ESTILO_LABEL}>{formulario.etiquetaContacto}</span>
                <input type="text" name="contacto" required style={ESTILO_INPUT} />
              </label>
            </div>
            <label style={{ display: "block", marginBottom: 24 }}>
              <span style={ESTILO_LABEL}>{formulario.etiquetaMensaje}</span>
              <textarea name="mensaje" rows={4} style={{ ...ESTILO_INPUT, resize: "vertical" }} />
            </label>
            <button
              type="submit"
              style={{
                width: "100%",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                background: "var(--acento)",
                color: "var(--texto-sobre-acento)",
                padding: 16,
                borderRadius: "var(--radio-pill, 999px)",
                fontWeight: 600,
                fontSize: 15.5,
                border: "none",
                cursor: "pointer",
                boxShadow: "var(--sombra-acento)",
              }}
            >
              {formulario.textoDelBoton}
              <Icono nombre="arrow-right" size={18} color="var(--texto-sobre-acento)" />
            </button>
          </form>
        )}
        {enviado ? null : (
          <noscript>
            <p style={{ margin: "24px 0 0", fontSize: 15, color: "var(--texto-secundario)" }}>
              <a {...atributosDeAccion({ tipo: "whatsapp", mensaje: null }, ajustes)} style={{ color: "var(--acento-texto)", fontWeight: 600 }}>
                {confirmacion.textoDelEnlace}
              </a>
            </p>
          </noscript>
        )}
      </div>
    </section>
  );
}
