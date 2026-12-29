"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MENSAJES_DE_LOS_CAMPOS_DEL_ALTA, PedidoDeConsultaSchema, type PedidoDeConsulta, type PruebaDeTrabajo } from "@axs/cms-client";
import type { ClaveDePlan } from "@axs/cms-client/claves";
import { Campo } from "@/components/alta/Campo";
import { MensajeDeError } from "@/components/alta/MensajeDeError";
import { Trampa } from "@/components/alta/Trampa";
import { CLASE_DEL_BOTON_PRINCIPAL } from "@/components/alta/estilos";
import { dependenciasReales, type DependenciasDelAlta } from "@/lib/alta/dependencias";
import { usePruebaDeTrabajo } from "@/lib/alta/prueba";
import { interpretarRechazo } from "@/lib/alta/rechazos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

const T = TEXTOS_DEL_SITIO.alta;

type Dato = "nombre" | "marca" | "rubroLibre" | "correo" | "whatsapp" | "mensaje";
type Datos = Record<Dato, string>;
type Fase = "escribiendo" | "esperando" | "enviando" | "enviada";

/** Los campos que el CMS rechaza por su forma, y con qué mensaje: el resto (marca, rubro, WhatsApp, mensaje) no tiene un mensaje propio. */
const MENSAJE_DEL_CAMPO: Partial<Record<Dato, string>> = {
  nombre: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.nombre,
  marca: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.marca,
  correo: MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.correo,
};

/** Lo que se manda: los campos recortados y sin los que quedaron vacíos (el CMS no acepta una marca de cero letras). */
function armarElPedido(plan: ClaveDePlan, datos: Datos, desafio: string, solucion: string, sitioWeb: string): PedidoDeConsulta {
  const lleno = (valor: string): string | undefined => (valor.trim() === "" ? undefined : valor.trim());
  const marca = lleno(datos.marca);
  const rubroLibre = lleno(datos.rubroLibre);
  const whatsapp = lleno(datos.whatsapp);
  const mensaje = lleno(datos.mensaje);
  return {
    plan,
    nombre: datos.nombre.trim(),
    ...(marca === undefined ? {} : { marca }),
    ...(rubroLibre === undefined ? {} : { rubroLibre }),
    correo: datos.correo.trim(),
    ...(whatsapp === undefined ? {} : { whatsapp }),
    ...(mensaje === undefined ? {} : { mensaje }),
    desafio,
    solucion,
    sitioWeb,
  };
}

/** El primer campo que no pasa el esquema del CMS (el mismo `PedidoDeConsultaSchema`), con su mensaje; `null` si todo vale. */
function primerProblema(datos: Datos): { dato: Dato; mensaje: string } | null {
  for (const dato of ["nombre", "marca", "rubroLibre", "correo", "whatsapp", "mensaje"] as const) {
    const valor = datos[dato].trim();
    if (valor === "" && dato !== "nombre" && dato !== "correo") continue;
    const resultado = PedidoDeConsultaSchema.shape[dato].safeParse(valor);
    if (!resultado.success) return { dato, mensaje: MENSAJE_DEL_CAMPO[dato] ?? T.errores.campo };
  }
  return null;
}

/**
 * El formulario breve (diseño, secciones 4 y 7): el del plan a medida y el del genérico cuando el alta está cerrada o al tope (el plan va
 * anotado). Nombre, correo y lo opcional (marca, a qué se dedica, WhatsApp y un mensaje). El WhatsApp solo se pide acá: el alta pública
 * nunca lo junta. Misma trampa y misma prueba de trabajo que las preguntas. Con lo mandado, dice que se recibió y no deja mandar otra.
 */
export function FormularioDeConsulta({
  plan,
  aviso,
  iniciales,
  conEncabezado = true,
  enfocarElTitulo = false,
  dependencias,
}: {
  plan: ClaveDePlan;
  /** Por qué se ve este formulario cuando no es el del plan a medida (por ejemplo, que no hay lugar). */
  aviso?: string;
  /** Lo que la persona ya había contestado en las preguntas. */
  iniciales?: { nombre?: string; marca?: string };
  /** Falso cuando la página ya tiene el título y la bajada de la consulta arriba (el aviso, si lo hay, se sigue mostrando). */
  conEncabezado?: boolean;
  /**
   * Verdadero cuando este formulario reemplaza a las preguntas porque el CMS dijo que no hay lugar: el botón que tenía el foco ya no está,
   * y el foco va al título (como al cambiar de paso) para que quien usa teclado o lector de pantalla no vuelva al principio del documento.
   */
  enfocarElTitulo?: boolean;
  /** Solo para los tests: sin esto se usan las reales. */
  dependencias?: DependenciasDelAlta;
}) {
  const deps = dependencias ?? dependenciasReales();
  const prueba = usePruebaDeTrabajo(deps);
  const [datos, setDatos] = useState<Datos>({
    nombre: iniciales?.nombre ?? "",
    marca: iniciales?.marca ?? "",
    rubroLibre: "",
    correo: "",
    whatsapp: "",
    mensaje: "",
  });
  const [trampa, setTrampa] = useState("");
  const [error, setError] = useState<{ dato: Dato | "formulario"; mensaje: string } | null>(null);
  const [fase, setFase] = useState<Fase>("escribiendo");
  const formulario = useRef<HTMLFormElement>(null);
  const titulo = useRef<HTMLHeadingElement>(null);
  // Lo que se manda es lo que se ve al salir el pedido, no lo que se veía al tocar el botón: la prueba puede tardar unos segundos.
  const ultimo = useRef({ datos, trampa });
  useEffect(() => {
    ultimo.current = { datos, trampa };
  });

  useEffect(() => {
    if (fase === "enviada") titulo.current?.focus();
  }, [fase]);

  useEffect(() => {
    if (enfocarElTitulo) titulo.current?.focus();
  }, [enfocarElTitulo]);

  function cambiar(dato: Dato, valor: string): void {
    setDatos((anteriores) => ({ ...anteriores, [dato]: valor }));
    setError(null);
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (fase !== "escribiendo") return;
    const problema = primerProblema(datos);
    if (problema !== null) {
      setError({ dato: problema.dato, mensaje: problema.mensaje });
      formulario.current?.querySelector<HTMLElement>(`[name="${problema.dato}"]`)?.focus();
      return;
    }
    setError(null);
    // Con la prueba lista sale ya; si todavía se busca, queda pedido y sale solo cuando llegue.
    setFase("esperando");
    let resuelta: PruebaDeTrabajo;
    try {
      resuelta = await prueba.esperar();
    } catch {
      setFase("escribiendo");
      setError({ dato: "formulario", mensaje: T.errores.pruebaFallo });
      prueba.reiniciar();
      return;
    }
    setFase("enviando");
    const { datos: escritos, trampa: valorDeLaTrampa } = ultimo.current;
    try {
      await deps.mandarConsulta(armarElPedido(plan, escritos, resuelta.desafio, resuelta.solucion, valorDeLaTrampa));
      setFase("enviada");
    } catch (falla: unknown) {
      prueba.reiniciar();
      setFase("escribiendo");
      setError({ dato: "formulario", mensaje: interpretarRechazo(falla, "consulta").mensaje });
    }
  }

  const errorDe = (dato: Dato): string | null => (error?.dato === dato ? error.mensaje : null);

  if (fase === "enviada") {
    return (
      <div role="status">
        <h2
          ref={titulo}
          data-titulo-del-paso=""
          tabIndex={-1}
          className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight tracking-tight text-[var(--texto)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
        >
          {T.consulta.gracias.titulo}
        </h2>
        <p className="m-0 mt-3 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{T.consulta.gracias.cuerpo}</p>
      </div>
    );
  }

  const ocupado = fase !== "escribiendo";
  return (
    <form ref={formulario} method="post" noValidate data-consulta="" data-plan={plan} onSubmit={(evento) => void alEnviar(evento)} className="relative">
      {conEncabezado ? (
        <h2
          ref={titulo}
          data-titulo-del-paso=""
          tabIndex={-1}
          className="m-0 font-[family-name:var(--fuente-titulos)] text-[clamp(1.5rem,3.5vw,2rem)] font-semibold leading-tight tracking-tight text-[var(--texto)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--acento-texto)]"
        >
          {T.consulta.titulo[plan]}
        </h2>
      ) : null}
      {conEncabezado || aviso !== undefined ? (
        <p className="m-0 mb-6 mt-2 max-w-[60ch] text-base leading-relaxed text-[var(--texto-secundario)]">{aviso ?? T.consulta.bajada[plan]}</p>
      ) : null}
      <div className="flex flex-col gap-2">
        <Campo nombre="nombre" etiqueta={T.consulta.nombre.etiqueta} valor={datos.nombre} alCambiar={(valor) => cambiar("nombre", valor)} error={errorDe("nombre")} autoComplete="name" largoMaximo={30} ejemplo={T.consulta.nombre.ejemplo} />
        <Campo nombre="correo" etiqueta={T.consulta.correo.etiqueta} valor={datos.correo} alCambiar={(valor) => cambiar("correo", valor)} error={errorDe("correo")} autoComplete="email" largoMaximo={254} tipo="email" modoDeEntrada="email" ejemplo={T.consulta.correo.ejemplo} />
        <Campo nombre="marca" etiqueta={T.consulta.marca.etiqueta} valor={datos.marca} alCambiar={(valor) => cambiar("marca", valor)} error={errorDe("marca")} autoComplete="organization" largoMaximo={30} ejemplo={T.consulta.marca.ejemplo} />
        <Campo nombre="rubroLibre" etiqueta={T.consulta.rubro.etiqueta} valor={datos.rubroLibre} alCambiar={(valor) => cambiar("rubroLibre", valor)} error={errorDe("rubroLibre")} largoMaximo={60} ejemplo={T.consulta.rubro.ejemplo} />
        <Campo nombre="whatsapp" etiqueta={T.consulta.whatsapp.etiqueta} valor={datos.whatsapp} alCambiar={(valor) => cambiar("whatsapp", valor)} error={errorDe("whatsapp")} autoComplete="tel" largoMaximo={30} tipo="tel" modoDeEntrada="tel" ejemplo={T.consulta.whatsapp.ejemplo} />
        <Campo nombre="mensaje" etiqueta={T.consulta.mensaje.etiqueta} valor={datos.mensaje} alCambiar={(valor) => cambiar("mensaje", valor)} error={errorDe("mensaje")} largoMaximo={1000} multilinea />
      </div>
      <Trampa valor={trampa} alCambiar={setTrampa} />
      <MensajeDeError id="error-de-la-consulta" mensaje={error?.dato === "formulario" ? error.mensaje : null} />
      <div className="mt-6">
        <button type="submit" aria-busy={ocupado || prueba.estado === "buscando"} className={CLASE_DEL_BOTON_PRINCIPAL}>
          {ocupado ? T.consulta.enviando : T.consulta.enviar}
        </button>
      </div>
    </form>
  );
}
