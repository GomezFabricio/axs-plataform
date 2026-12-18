import type { Ajustes } from "@axs/cms-client";
import { atributosDeAccion, iconoDeAccion } from "../enlaces";
import { Icono } from "./Icono";

/*
 * Lo que los estilos en línea no pueden: subrayar el texto al pasar el puntero y marcar el foco del teclado. Va acá
 * porque el paquete no importa CSS: React 19 sube este `<style>` al `<head>` una sola vez por página (`href` +
 * `precedence`). Solo lo dibuja la bandera que lleva a algún lado: sin acción no hay nada que señalar. El enlace ocupa
 * la franja entera, así que el contorno va hacia adentro: por fuera caería sobre el borde de la ventana y sobre el
 * fondo claro de la página, y casi no se vería.
 */
const ESTILO_DEL_ENLACE = `.axs-bandera-enlace:hover .axs-bandera-texto,
.axs-bandera-enlace:focus-visible .axs-bandera-texto {
  text-decoration: underline;
  text-decoration-thickness: 1px;
  text-underline-offset: .22em;
}
.axs-bandera-enlace:focus-visible {
  outline: 2px solid var(--texto-sobre-acento);
  outline-offset: -4px;
}`;

/**
 * Si hay bandera que dibujar: el contrato la trae nula cuando no hay o venció. Lo preguntan la página (para dibujar la
 * franja) y la cabecera de un sitio (para correrse con ella), con el mismo criterio: si no coincidieran, la cabecera
 * podría correrse sin franja. Una bandera ausente cuenta como nula.
 */
export function hayBandera(ajustes: Pick<Ajustes, "bandera">): ajustes is { bandera: NonNullable<Ajustes["bandera"]> } {
  return Boolean(ajustes.bandera);
}

/**
 * La bandera de descuento (diseño, sección 5): una franja de una línea, en el flujo de la página y arriba de todo,
 * nunca encima de las fotos. El sitio la dibuja solo si el contrato la trae (el CMS ya filtra la vencida,
 * `banderaVigente`), antes de su cabecera, y corre la cabecera mientras la franja se ve.
 *
 * El fondo es el rosa del texto chico (`--acento-texto`, el mismo matiz del acento, apenas más oscuro) y el texto, el
 * que va sobre el acento: pasa AA en cada paleta (5,6:1 en la rosa y 7,4:1 en la frambuesa). Sobre `--acento` el
 * blanco de la rosa da 2,6:1 (D94). Con acción, la franja entera es un enlace con el ícono de lo que hace (el de
 * WhatsApp o una flecha, como los botones); sin acción es un párrafo.
 */
export function Bandera({ bandera, ajustes }: { bandera: NonNullable<Ajustes["bandera"]>; ajustes: Ajustes }) {
  // Un bloque centrado y no una fila flexible: con dos renglones (en el celular), el ícono sigue al final del texto en
  // lugar de quedar solo contra el borde. 12 px arriba y abajo con un renglón de 20 px: 44 px para el dedo. El ancho
  // deja entrar en un renglón, en la computadora, el texto más largo que admite el panel (120 caracteres): una franja
  // de dos renglones a 1440 px empuja la portada sin necesidad. En el celular, `balance` reparte los renglones.
  const estiloDelRenglon = {
    display: "block",
    maxWidth: "130ch",
    margin: "0 auto",
    padding: "12px 0",
    fontSize: 14,
    lineHeight: 1.45,
    fontWeight: 600,
    letterSpacing: ".01em",
    textAlign: "center",
    textWrap: "balance",
    color: "inherit",
    textDecoration: "none",
  } as const;

  return (
    <div
      data-bandera=""
      className="axs-bandera"
      style={{
        background: "var(--acento-texto)",
        color: "var(--texto-sobre-acento)",
        fontFamily: "var(--fuente-texto)",
        padding: "0 clamp(20px,5vw,64px)",
      }}
    >
      {bandera.accion ? (
        <a {...atributosDeAccion(bandera.accion, ajustes)} className="axs-bandera-enlace" style={estiloDelRenglon}>
          <style href="axs-bandera" precedence="default">
            {ESTILO_DEL_ENLACE}
          </style>
          <span className="axs-bandera-texto">{bandera.texto}</span>
          <Icono
            nombre={iconoDeAccion(bandera.accion)}
            peso="regular"
            size={16}
            color="var(--texto-sobre-acento)"
            style={{ display: "inline-block", marginLeft: 8, verticalAlign: "-2px" }}
          />
        </a>
      ) : (
        <p style={estiloDelRenglon}>{bandera.texto}</p>
      )}
    </div>
  );
}
