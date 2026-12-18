"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import type { ContenidoDeSitio } from "@axs/cms-client";
import { DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS, DemasiadosPedidos, ESPERA_MAXIMA_PARA_REINTENTAR_EN_SEGUNDOS, avisarQueEstaLista, datosDelMensaje } from "./mensajes";

/**
 * La vista al costado del editor (DP26): dibuja el sitio con lo que la persona tiene escrito en el formulario del panel,
 * sin guardarlo. Muestra `inicial` (lo guardado) y, cuando el panel manda datos nuevos, espera
 * `DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS` sin más cambios, le pide a `pedirContenido` el contenido armado y lo dibuja.
 *
 * - **Solo la respuesta del último pedido:** si mientras llega una respuesta ya hay datos más nuevos, la vieja se
 *   descarta.
 * - **Si `pedirContenido` da `null`** (el token venció, la persona ya no puede) o falla, deja lo último que dibujó: no
 *   hay un aviso que dar desde acá. Si falla con `DemasiadosPedidos` (el límite del CMS), reintenta **una vez** con los
 *   últimos datos cuando pasa el tiempo que el CMS pidió (hasta un minuto), salvo que antes lleguen datos nuevos.
 * - **Si `dibujar` falla** con un contenido (algo que el panel ofrece y el sitio no sabe dibujar), deja lo último que
 *   dibujó bien y sigue escuchando: el siguiente mensaje se dibuja sin recargar el editor.
 * - **No escribe ningún texto:** los avisos de lo que falta llegan del CMS dentro del contenido.
 *
 * `pedirContenido` tiene que ser estable entre dibujos (si cambia, la vista vuelve a avisar que está lista).
 */
export function VistaEnVivo({
  inicial,
  origenDelPanel,
  pedirContenido,
  dibujar,
}: {
  inicial: ContenidoDeSitio;
  origenDelPanel: string;
  pedirContenido: (datos: unknown) => Promise<ContenidoDeSitio | null>;
  dibujar: (contenido: ContenidoDeSitio) => ReactNode;
}): ReactNode {
  const [contenido, setContenido] = useState(inicial);

  useEffect(() => {
    // Cuántos mensajes con datos llegaron: una respuesta vale solo si no llegó otro después de pedirla.
    let ultimoMensaje = 0;
    let espera: ReturnType<typeof setTimeout> | undefined;
    let reintento: ReturnType<typeof setTimeout> | undefined;
    let montada = true;

    const alRecibir = (evento: MessageEvent): void => {
      const datos = datosDelMensaje(evento, origenDelPanel);
      if (datos === undefined) return;
      ultimoMensaje += 1;
      const deEsteMensaje = ultimoMensaje;
      clearTimeout(espera);
      clearTimeout(reintento);
      espera = setTimeout(() => {
        pedir(datos, deEsteMensaje, true);
      }, DEMORA_DE_LA_VISTA_EN_VIVO_EN_MS);
    };

    /** Pide el contenido de esos datos y lo dibuja si siguen siendo los últimos; con el límite del CMS, reintenta una vez. */
    const pedir = (datos: unknown, deEsteMensaje: number, puedeReintentar: boolean): void => {
      pedirContenido(datos).then(
        (armado) => {
          if (montada && deEsteMensaje === ultimoMensaje && armado !== null) setContenido(armado);
        },
        (error: unknown) => {
          if (!puedeReintentar || !(error instanceof DemasiadosPedidos) || !montada || deEsteMensaje !== ultimoMensaje) return;
          const segundos = Math.min(Math.max(error.reintentarEnSegundos, 1), ESPERA_MAXIMA_PARA_REINTENTAR_EN_SEGUNDOS);
          reintento = setTimeout(() => pedir(datos, deEsteMensaje, false), segundos * 1000);
        },
      );
    };

    // Primero se escucha y después se avisa: Payload manda los datos apenas sabe que el marco está listo.
    window.addEventListener("message", alRecibir);
    avisarQueEstaLista(origenDelPanel);
    return () => {
      montada = false;
      clearTimeout(espera);
      clearTimeout(reintento);
      window.removeEventListener("message", alRecibir);
    };
  }, [origenDelPanel, pedirContenido]);

  return <DibujoSeguro contenido={contenido} dibujar={dibujar} />;
}

/** Quien llama a `dibujar`: un componente aparte para que su falla la atrape `DibujoSeguro` (no puede atrapar la propia). */
function Dibujo({ contenido, dibujar }: { contenido: ContenidoDeSitio; dibujar: (contenido: ContenidoDeSitio) => ReactNode }): ReactNode {
  return dibujar(contenido);
}

interface PropiedadesDelDibujo {
  contenido: ContenidoDeSitio;
  dibujar: (contenido: ContenidoDeSitio) => ReactNode;
}

/**
 * Dibuja el contenido y, si `dibujar` falla con él, deja lo último que dibujó bien (la vista no queda muerta hasta
 * recargar). Un contenido nuevo vuelve a intentarse. Si lo que falla es lo primero que se dibuja, el error sigue de largo.
 */
class DibujoSeguro extends Component<PropiedadesDelDibujo, { fallo: boolean; de: ContenidoDeSitio }> {
  private ultimoBueno: ContenidoDeSitio;

  constructor(props: PropiedadesDelDibujo) {
    super(props);
    this.state = { fallo: false, de: props.contenido };
    this.ultimoBueno = props.contenido;
  }

  static getDerivedStateFromError(): { fallo: boolean } {
    return { fallo: true };
  }

  static getDerivedStateFromProps(props: { contenido: ContenidoDeSitio }, estado: { fallo: boolean; de: ContenidoDeSitio }): { fallo: boolean; de: ContenidoDeSitio } | null {
    return props.contenido === estado.de ? null : { fallo: false, de: props.contenido };
  }

  override componentDidMount(): void {
    if (!this.state.fallo) this.ultimoBueno = this.props.contenido;
  }

  override componentDidUpdate(): void {
    if (!this.state.fallo) this.ultimoBueno = this.props.contenido;
  }

  override render(): ReactNode {
    return <Dibujo contenido={this.state.fallo ? this.ultimoBueno : this.props.contenido} dibujar={this.props.dibujar} />;
  }
}
