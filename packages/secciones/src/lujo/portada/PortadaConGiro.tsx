"use client";

import { anclaDe } from "@axs/cms-client/claves";
import type { Producto, SeccionDePortada } from "@axs/cms-client";
import { useCallback, useContext, useId, useState, type ReactNode } from "react";
import type { PropiedadesDeSeccion } from "../../renderizador/registro";
import { BotonDeAccion } from "../../basicos/BotonDeAccion";
import { RetratoAlCostado } from "../../catalogo/portada/RetratoAlCostado";
import { CON_MOVIMIENTO, ContextoDeMovimiento, useSeMueve } from "../../movimiento/seMueve";
import { seMueveSegun } from "../../movimiento/seMueveSegun";
import { ControlDelGiro } from "../giro/ControlDelGiro";
import { VideoDelGiro } from "../giro/VideoDelGiro";
import { materialDeGiro, type ManifiestoDeLujo, type MaterialDeGiro } from "../tipos";

/**
 * La portada con giro (DP8 del rediseño de los sitios, la portada de la maqueta `direccion-a-v5.html`): el giro de un perfume a sangre
 * en la mitad derecha (46 %) y el texto a la izquierda, sobre la banda de estudio (`data-estudio`, D7); en el celular, el giro arriba
 * (52 % del alto) y el texto debajo. El texto nunca va encima del material. Lo que dice es el hero de siempre (copete si hay, el título
 * con su énfasis en itálica, la bajada y los dos botones, invertidos sobre el estudio y con el ícono solo en el que lleva a WhatsApp) y,
 * debajo, el control del giro. Ocupa la pantalla menos la cabecera del sitio (`--alto-de-cabecera`). Sin leyenda de
 * imagen ilustrativa (D8): el giro se produce con el frasco y no hay foto del CMS que aclarar.
 *
 * Sin material de giro para la clave (o sin giro en el contrato, porque su producto no puede salir), la portada se dibuja como
 * `retratoAlCostado` con la foto del CMS, que es obligatoria para publicar: no se pide ningún video.
 *
 * El primer cuadro (el de inicio, que es el primero del bucle) es lo primero que se pinta: va con `fetchpriority="high"` y su `srcset`,
 * y un `<source media>` pone el final para quien pide menos movimiento sin esperar a JavaScript. Con el estilo `sin-animacion`, que el
 * servidor sí sabe, va el final. El video lo maneja `VideoDelGiro`: anda mientras la portada se ve, se pausa al salir de la pantalla
 * (o de la pestaña) y vuelve al entrar si no está en pausa. El control es `ControlDelGiro`: con movimiento, «Pausar el giro» y «Seguir
 * el giro»; sin movimiento, «Ver el giro», que pone en bucle este giro y pasa el control a la pausa. Si el giro falla, el control deja
 * de dibujarse y queda el cuadro.
 *
 * La entrada, solo con movimiento y en CSS (se ve sin JavaScript): el título, la bajada y los botones suben 18 px y el giro se asienta
 * de 1,05 a 1, con las curvas de la maqueta. Nada escucha el scroll.
 */
export function PortadaConGiro({ seccion, ajustes, manifiesto }: PropiedadesDeSeccion<SeccionDePortada> & { manifiesto: ManifiestoDeLujo }): ReactNode {
  const material = seccion.giro === null ? null : materialDeGiro(manifiesto, seccion.giro.material);
  if (seccion.giro === null || material === null) return <RetratoAlCostado seccion={seccion} ajustes={ajustes} />;
  return <ConElGiro seccion={seccion} ajustes={ajustes} material={material} producto={seccion.giro.producto} />;
}

function ConElGiro({
  seccion,
  ajustes,
  material,
  producto,
}: PropiedadesDeSeccion<SeccionDePortada> & { material: MaterialDeGiro; producto: Producto }): ReactNode {
  // El estilo de la clienta lo sabe el servidor; lo que pide el dispositivo, recién el cliente (`useSeMueve`).
  const conEstiloQueSeMueve = seMueveSegun(useContext(ContextoDeMovimiento), false);
  const seMueve = useSeMueve();
  const [pedido, setPedido] = useState(false);
  const [fallo, setFallo] = useState(false);
  const alFallar = useCallback(() => setFallo(true), []);
  const alPedir = useCallback(() => setPedido(true), []);
  // Su nombre en la pausa: «Ver el giro» de la portada no saca de la pausa a los giros de la pasarela.
  const idDelGiro = useId();

  return (
    <section id={anclaDe(seccion.tipo)} className="portada-giro" data-estudio="" {...(conEstiloQueSeMueve ? { "data-entrada": "" } : {})}>
      <style href="axs-portada-giro" precedence="default">
        {ESTILO_DE_LA_PORTADA}
      </style>
      <div className="portada-giro-escena">
        <VideoDelGiro
          material={material}
          activo
          quieto={conEstiloQueSeMueve ? "inicio" : "final"}
          alt={producto.imagen?.textoAlternativo ?? ""}
          prioridad
          pedido={pedido}
          idDelGiro={idDelGiro}
          alFallar={alFallar}
        />
      </div>
      <div className="portada-giro-texto">
        {seccion.copete === null ? null : <p className="portada-giro-copete">{seccion.copete}</p>}
        <h1 className="portada-giro-titulo">
          <TituloConEnfasis titulo={seccion.titulo} enfasis={seccion.enfasis} />
        </h1>
        <p className="portada-giro-bajada">{seccion.bajada}</p>
        <div className="portada-giro-acciones" data-botones="">
          <BotonDeAccion boton={seccion.botonPrincipal} ajustes={ajustes} variante="principal" icono="soloWhatsApp" />
          {seccion.botonSecundario === null ? null : <BotonDeAccion boton={seccion.botonSecundario} ajustes={ajustes} variante="secundario" icono="soloWhatsApp" />}
        </div>
        {fallo ? null : (
          <div className="portada-giro-control">
            <ControlDelGiro textos={seccion.textos} modo={seMueve || pedido ? "pausa" : "pedido"} idDelGiro={idDelGiro} alPedir={alPedir} />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * El título con su énfasis en `<em>`: la primera vez que aparece, escrito igual (la regla de cada guardado lo exige). Si no aparece
 * (un contenido armado a mano), el título va entero sin énfasis.
 */
function TituloConEnfasis({ titulo, enfasis }: { titulo: string; enfasis: string | null }): ReactNode {
  const donde = enfasis === null || enfasis === "" ? -1 : titulo.indexOf(enfasis);
  if (enfasis === null || donde === -1) return titulo;
  return (
    <>
      {titulo.slice(0, donde)}
      <em>{enfasis}</em>
      {titulo.slice(donde + enfasis.length)}
    </>
  );
}

/*
 * La banda de estudio con su luz detrás del giro, de la maqueta. Los botones del paquete (`BotonDeAccion`) se pintan con variables de la
 * paleta: sobre el estudio se las redefine en el grupo, así el lleno va claro con el texto en `--estudio` (nunca `--acento`, que en la
 * paleta Noche es claro: M3) y el secundario lleva un borde claro. El giro llena su columna (o, en el celular, el 52 % del alto) y se
 * recorta al centro. Toda animación vive dentro de `CON_MOVIMIENTO` y de `data-entrada`, que el servidor no pone
 * con el estilo `sin-animacion`: solo `translate`, `scale` y `opacity`.
 */
const ESTILO_DE_LA_PORTADA = `.portada-giro {
  display: grid;
  grid-template-columns: minmax(0, 54fr) minmax(0, 46fr);
  min-height: calc(100svh - var(--alto-de-cabecera, 76px));
  background: radial-gradient(48% 70% at 56% 50%, var(--estudio-luz), transparent 72%), var(--estudio);
  color: var(--texto-sobre-estudio);
  font-family: var(--fuente-texto);
}
.portada-giro-escena {
  grid-column: 2;
  grid-row: 1;
  position: relative;
  overflow: hidden;
  min-height: 560px;
}
.portada-giro-escena .giro {
  position: absolute;
  inset: 0;
  aspect-ratio: auto;
}
.portada-giro-escena .giro-cuadro img,
.portada-giro-escena .giro-video {
  object-position: 50% 46%;
}
.portada-giro-texto {
  grid-column: 1;
  grid-row: 1;
  align-self: center;
  padding-block: clamp(40px, 8vh, 96px);
  padding-left: max(clamp(20px, 5vw, 64px), calc((100vw - 1360px) / 2 + clamp(20px, 5vw, 64px)));
  padding-right: clamp(24px, 3.5vw, 64px);
}
.portada-giro-copete {
  margin: 0 0 20px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--texto-sobre-estudio-secundario);
}
.portada-giro-titulo {
  margin: 0;
  font-family: var(--fuente-titulos);
  font-size: clamp(2.5rem, 1.1rem + 3.4vw, 4.25rem);
  font-weight: 600;
  line-height: 1.02;
  letter-spacing: -0.018em;
  text-wrap: balance;
}
.portada-giro-titulo em {
  font-style: italic;
  font-weight: 440;
}
.portada-giro-bajada {
  max-width: 30ch;
  margin: 1.6rem 0 0;
  font-size: 1.375rem;
  line-height: 1.45;
  color: var(--texto-sobre-estudio-secundario);
  text-wrap: pretty;
}
.portada-giro-acciones {
  --acento-texto: var(--texto-sobre-estudio);
  --texto-sobre-acento: var(--estudio);
  --sombra-acento: none;
  --boton-secundario-fondo: transparent;
  --boton-secundario-borde: var(--texto-sobre-estudio-tenue);
  --texto-secundario: var(--texto-sobre-estudio);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem 1rem;
  margin-top: 2.25rem;
}
.portada-giro-control {
  margin-top: clamp(40px, 7vh, 88px);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--texto-sobre-estudio);
}
.portada-giro-control:has(> .giro-control[hidden]) {
  display: none;
}
.portada-giro-control .giro-control:focus-visible {
  outline-color: var(--texto-sobre-estudio);
}
@media (max-width: 899px) {
  .portada-giro {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto;
    min-height: calc(100svh - var(--alto-de-cabecera, 64px));
    background: radial-gradient(120% 50% at 50% 0%, var(--estudio-luz), transparent 70%), var(--estudio);
  }
  .portada-giro-escena {
    grid-column: 1;
    grid-row: 1;
    min-height: 0;
    height: 52svh;
  }
  .portada-giro-texto {
    grid-column: 1;
    grid-row: 2;
    align-self: start;
    padding: 24px clamp(20px, 5vw, 64px) 28px;
  }
  .portada-giro-titulo {
    font-size: clamp(2.25rem, 1.5rem + 3.4vw, 2.75rem);
  }
  .portada-giro-bajada {
    margin-top: 0.9rem;
    font-size: 1.0625rem;
  }
  .portada-giro-acciones {
    gap: 0.6rem;
    margin-top: 1.25rem;
  }
  .portada-giro-acciones > * {
    flex: 1 1 auto;
    justify-content: center;
  }
  .portada-giro-control {
    margin-top: 1rem;
  }
}
@media ${CON_MOVIMIENTO} {
  .portada-giro[data-entrada] .portada-giro-copete,
  .portada-giro[data-entrada] .portada-giro-titulo {
    animation: portada-giro-subir 0.9s cubic-bezier(0.22, 1, 0.36, 1) both;
  }
  .portada-giro[data-entrada] .portada-giro-bajada {
    animation: portada-giro-subir 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both;
  }
  .portada-giro[data-entrada] .portada-giro-acciones {
    animation: portada-giro-subir 0.9s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both;
  }
  .portada-giro[data-entrada] .portada-giro-control {
    animation: portada-giro-aparecer 0.8s cubic-bezier(0.22, 1, 0.36, 1) 0.7s both;
  }
  .portada-giro[data-entrada] .portada-giro-escena .giro {
    animation: portada-giro-asentar 1.8s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
}
@keyframes portada-giro-subir {
  from {
    opacity: 0;
    translate: 0 18px;
  }
}
@keyframes portada-giro-aparecer {
  from {
    opacity: 0;
  }
}
@keyframes portada-giro-asentar {
  from {
    scale: 1.05;
  }
}`;
