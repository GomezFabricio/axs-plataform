"use client";

import { useState, type FormEvent } from "react";
import { anclaDe } from "@axs/cms-client/claves";
import type { SeccionDeContacto } from "@axs/cms-client";
import type { PropiedadesDeSeccion } from "@axs/secciones";
import { atributosDeAccion, enlaceDelFormulario } from "@axs/secciones/acciones";
import { CLASE_DEL_BOTON_DE_ACCION, FOCO_DEL_BOTON_DE_ACCION } from "@axs/secciones/basicos";
import { CLASE_DE_LA_ETIQUETA, CLASE_DEL_CAMPO } from "@/components/alta/estilos";
import {
  AIRE_DE_SECCION_ABAJO,
  CABEZA_DE_PAGINA,
  COLUMNA_ANCHA_A_LA_DERECHA,
  COLUMNA_ANGOSTA_A_LA_IZQUIERDA,
  CONTENEDOR,
  GRILLA,
  INTRO_DE_SECCION,
  TITULO_DE_PAGINA,
} from "./clases";
import { estiloDelBotonDelSitio } from "./EnlaceComoBoton";

/** El enlace al WhatsApp del sitio, en el acento y subrayado: el de la confirmación y el de quien no tiene JavaScript. */
const ENLACE =
  "font-semibold text-[var(--acento-texto)] underline decoration-[color-mix(in_srgb,var(--acento-texto)_40%,transparent)] underline-offset-[5px] hover:decoration-current";

/**
 * El contacto de la vidriera, variante `formulario` (D106): sobre la grilla, el título y la descripción en la columna angosta de la
 * izquierda y el formulario en la ancha de la derecha, con los campos del alta (el mismo borde, el mismo alto) y el botón con la forma de
 * todo botón del sitio, sin la sombra del acento (D100). Hace lo mismo que el del catálogo: no envía nada a un servidor, abre el WhatsApp del
 * sitio con lo escrito (`enlaceDelFormulario` del paquete, DP5) y confirma en pantalla. El componente del catálogo no cambia.
 *
 * El contacto no va al inicio (`VAN_AL_INICIO`): vive en `/contacto`, donde es lo único de la página. Por eso su título es el `h1`, con la
 * forma y la distancia a la cabecera del de las otras páginas propias (D109).
 */
export function AxsContacto({ seccion, ajustes }: PropiedadesDeSeccion<SeccionDeContacto>) {
  const [enviado, setEnviado] = useState(false);
  const ancla = anclaDe(seccion.tipo);
  const { formulario, confirmacion } = seccion;

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const texto = (nombre: string) => String(datos.get(nombre) ?? "");
    const enlace = enlaceDelFormulario({ nombre: texto("nombre"), contacto: texto("contacto"), mensaje: texto("mensaje") }, ajustes);
    window.open(enlace.href, "_blank", "noopener");
    setEnviado(true);
  }

  return (
    <section id={ancla} aria-labelledby={`${ancla}-titulo`} data-fondo="base" className={`${CABEZA_DE_PAGINA} ${AIRE_DE_SECCION_ABAJO}`}>
      <div className={`${CONTENEDOR} ${GRILLA} items-start`}>
        <div className={COLUMNA_ANGOSTA_A_LA_IZQUIERDA}>
          <h1 id={`${ancla}-titulo`} className={TITULO_DE_PAGINA}>
            {seccion.titulo}
          </h1>
          <p className={INTRO_DE_SECCION}>{seccion.descripcion}</p>
        </div>
        <div className={COLUMNA_ANCHA_A_LA_DERECHA}>
          {enviado ? (
            <div role="status" className="border-t border-[var(--borde)] pt-7">
              <p className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,2.4vw,2rem)] leading-[1.15] font-bold tracking-[-0.02em] text-[var(--texto)]">
                {confirmacion.titulo}
              </p>
              <p className="mt-3 mb-0 text-[var(--texto-secundario)]">
                {confirmacion.texto}{" "}
                <a
                  {...atributosDeAccion({ tipo: "whatsapp", mensaje: null }, ajustes)}
                  className={ENLACE}
                >
                  {confirmacion.textoDelEnlace}
                </a>
              </p>
            </div>
          ) : (
            <>
              {/*
                Sin JavaScript (o antes de hidratar) el formulario no puede abrir el WhatsApp: se manda por POST a la misma página, que no lee
                nada de lo mandado, así lo escrito nunca queda en la dirección (el historial, los registros), y el <noscript> ofrece el
                WhatsApp con el texto del CMS (D110).
              */}
              <form method="post" onSubmit={enviar} className="grid gap-5 border-t border-[var(--borde)] pt-7">
                <div className="grid grid-cols-2 gap-5 max-[760px]:grid-cols-1">
                  <label className="block">
                    <span className={CLASE_DE_LA_ETIQUETA}>{formulario.etiquetaNombre}</span>
                    <input type="text" name="nombre" required autoComplete="name" className={CLASE_DEL_CAMPO} />
                  </label>
                  <label className="block">
                    <span className={CLASE_DE_LA_ETIQUETA}>{formulario.etiquetaContacto}</span>
                    <input type="text" name="contacto" required className={CLASE_DEL_CAMPO} />
                  </label>
                </div>
                <label className="block">
                  <span className={CLASE_DE_LA_ETIQUETA}>{formulario.etiquetaMensaje}</span>
                  <textarea name="mensaje" rows={4} className={`${CLASE_DEL_CAMPO} resize-y`} />
                </label>
                <div>
                  <button type="submit" className={CLASE_DEL_BOTON_DE_ACCION} style={{ ...estiloDelBotonDelSitio("principal"), border: 0, cursor: "pointer" }}>
                    <style href={CLASE_DEL_BOTON_DE_ACCION} precedence="default">
                      {FOCO_DEL_BOTON_DE_ACCION}
                    </style>
                    {formulario.textoDelBoton}
                  </button>
                </div>
              </form>
              <noscript>
                <p className="mt-5 mb-0">
                  <a {...atributosDeAccion({ tipo: "whatsapp", mensaje: null }, ajustes)} className={ENLACE}>
                    {confirmacion.textoDelEnlace}
                  </a>
                </p>
              </noscript>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
