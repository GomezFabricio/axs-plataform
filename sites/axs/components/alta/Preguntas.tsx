"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  MAXIMO_DE_COLORES_DEL_ALTA,
  MENSAJES_DE_LOS_CAMPOS_DEL_ALTA,
  PedidoDeAltaSchema,
  type ClaveDeColor,
  type OpcionesDelAlta,
  type ParametrosDelAlta,
  type PedidoDeAlta,
  type PruebaDeTrabajo,
} from "@axs/cms-client";
import type { ClaveMoldeGenerico } from "@axs/cms-client/claves";
import { BarraDeAvance } from "@/components/alta/BarraDeAvance";
import { FormularioDeConsulta } from "@/components/alta/FormularioDeConsulta";
import { PasoColores } from "@/components/alta/PasoColores";
import { PasoMarca } from "@/components/alta/PasoMarca";
import { PasoNombre } from "@/components/alta/PasoNombre";
import { PasoRubro } from "@/components/alta/PasoRubro";
import { Trampa } from "@/components/alta/Trampa";
import { CLASE_DEL_BOTON_PRINCIPAL, CLASE_DEL_BOTON_SECUNDARIO } from "@/components/alta/estilos";
import { dependenciasReales, type DependenciasDelAlta } from "@/lib/alta/dependencias";
import { direccionDeAbrir } from "@/lib/alta/direccion";
import { usePruebaDeTrabajo } from "@/lib/alta/prueba";
import { interpretarRechazo } from "@/lib/alta/rechazos";
import { TEXTOS_DEL_SITIO } from "@/lib/textos";

type Rubro = ClaveMoldeGenerico;
type NombreDelPaso = "rubro" | "nombre" | "marca" | "colores";

interface Respuestas {
  rubro: Rubro | null;
  nombre: string;
  marca: string;
  colores: ClaveDeColor[];
  prefiereOscuro: boolean;
}

/** Lo que pasa después de tocar el último botón: contestando, esperando la prueba de trabajo o con el pedido ya en camino. */
type Fase = "contestando" | "esperando" | "enviando";

const T = TEXTOS_DEL_SITIO.alta;

/** El mensaje del primer problema de un campo de `PedidoDeAltaSchema`, o `null` si vale. Es el mismo esquema que valida el CMS. */
function problemaDe(campo: "nombre" | "marca", valor: string): string | null {
  const resultado = PedidoDeAltaSchema.shape[campo].safeParse(valor);
  return resultado.success ? null : (resultado.error.issues[0]?.message ?? MENSAJES_DE_LOS_CAMPOS_DEL_ALTA[campo]);
}

/**
 * Las cuatro preguntas del alta (diseño, sección 5): rubro, nombre, marca y colores, un paso por pantalla. Con el rubro en la dirección
 * el primero se salta. Mientras la persona contesta, el worker busca la solución del desafío anti-bots; al terminar, el último botón
 * manda las respuestas y lleva a `/alta/abrir/<clave>`. Cada paso se valida al avanzar (nunca por tecla), el error se lee con `aria-live`
 * y el foco va al título del paso nuevo. Si el CMS dice que no hay lugar, pasa a la consulta con lo contestado.
 *
 * Nunca junta un correo ni un WhatsApp: el correo se pide después, al pagar.
 */
export function Preguntas({
  opciones,
  parametros,
  dependencias,
}: {
  opciones: OpcionesDelAlta;
  parametros: ParametrosDelAlta;
  /** Solo para los tests: la página es de servidor y no pasa funciones, y sin esto se usan las reales. */
  dependencias?: DependenciasDelAlta;
}) {
  const deps = dependencias ?? dependenciasReales();
  const prueba = usePruebaDeTrabajo(deps);

  const rubroFijo = parametros.rubro ?? null;
  const pasos: readonly NombreDelPaso[] = rubroFijo === null ? ["rubro", "nombre", "marca", "colores"] : ["nombre", "marca", "colores"];
  const [indice, setIndice] = useState(0);
  const [respuestas, setRespuestas] = useState<Respuestas>({ rubro: rubroFijo, nombre: "", marca: "", colores: [], prefiereOscuro: false });
  const [trampa, setTrampa] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fase, setFase] = useState<Fase>("contestando");
  const [paraConsulta, setParaConsulta] = useState<string | null>(null);
  const [foco, setFoco] = useState<{ destino: string } | null>(null);
  const [cambioDePaso, setCambioDePaso] = useState(false);
  const formulario = useRef<HTMLFormElement>(null);

  // Lo que se manda es lo que se ve al salir el pedido, no lo que se veía al tocar el botón: la prueba puede tardar unos segundos.
  const ultimo = useRef({ respuestas, trampa });
  useEffect(() => {
    ultimo.current = { respuestas, trampa };
  });

  const paso = pasos[indice]!;
  const esElUltimo = indice === pasos.length - 1;

  useEffect(() => {
    if (foco === null) return;
    const destino = foco.destino === "titulo" ? "[data-titulo-del-paso]" : `[name="${foco.destino}"]`;
    formulario.current?.querySelector<HTMLElement>(destino)?.focus();
  }, [foco]);

  // La región de estado está siempre dibujada, en el mismo lugar, antes y después del cambio a la consulta: lo que se escribe en una región
  // que ya existe se anuncia; una que aparece con el texto puesto no siempre.
  const anuncio = (
    <p role="status" className="sr-only">
      {paraConsulta}
    </p>
  );

  if (paraConsulta !== null) {
    return (
      <>
        {anuncio}
        <FormularioDeConsulta
          plan="generico"
          aviso={paraConsulta}
          enfocarElTitulo
          iniciales={{ nombre: respuestas.nombre.trim(), marca: respuestas.marca.trim() }}
          dependencias={dependencias}
        />
      </>
    );
  }

  function cambiar(cambios: Partial<Respuestas>): void {
    setRespuestas((anteriores) => ({ ...anteriores, ...cambios }));
    setError(null);
  }

  function elegirColor(clave: string): void {
    const color = clave as ClaveDeColor;
    if (respuestas.colores.includes(color)) {
      cambiar({ colores: respuestas.colores.filter((elegido) => elegido !== color) });
    } else if (respuestas.colores.length >= MAXIMO_DE_COLORES_DEL_ALTA) {
      setError(MENSAJES_DE_LOS_CAMPOS_DEL_ALTA.colores);
    } else {
      cambiar({ colores: [...respuestas.colores, color] });
    }
  }

  /** El problema del paso actual, si lo tiene, y a qué campo va el foco. */
  function problemaDelPaso(): { mensaje: string; destino: string } | null {
    if (paso === "rubro") return respuestas.rubro === null ? { mensaje: T.errores.elegirRubro, destino: "rubro" } : null;
    if (paso === "nombre" || paso === "marca") {
      const mensaje = problemaDe(paso, respuestas[paso]);
      return mensaje === null ? null : { mensaje, destino: paso };
    }
    return null;
  }

  async function alEnviar(evento: FormEvent<HTMLFormElement>): Promise<void> {
    evento.preventDefault();
    if (fase !== "contestando") return;
    const problema = problemaDelPaso();
    if (problema !== null) {
      setError(problema.mensaje);
      setFoco({ destino: problema.destino });
      return;
    }
    setError(null);
    if (!esElUltimo) {
      setIndice(indice + 1);
      setCambioDePaso(true);
      setFoco({ destino: "titulo" });
      return;
    }
    // Con la prueba lista sale ya; si todavía se busca, queda pedido y sale solo cuando llegue.
    setFase("esperando");
    let resuelta: PruebaDeTrabajo;
    try {
      resuelta = await prueba.esperar();
    } catch {
      setFase("contestando");
      setError(T.errores.pruebaFallo);
      prueba.reiniciar();
      return;
    }
    setFase("enviando");
    const { respuestas: dichas, trampa: valorDeLaTrampa } = ultimo.current;
    const pedido: PedidoDeAlta = {
      rubro: dichas.rubro!,
      nombre: dichas.nombre.trim(),
      marca: dichas.marca.trim(),
      colores: dichas.colores,
      prefiereOscuro: dichas.prefiereOscuro,
      desafio: resuelta.desafio,
      solucion: resuelta.solucion,
      sitioWeb: valorDeLaTrampa,
    };
    try {
      const creada = await deps.crearAlta(pedido);
      deps.navegar(direccionDeAbrir(creada.clave, parametros));
    } catch (falla: unknown) {
      // Cada desafío vale una vez y el que se mandó ya se gastó, o no sirvió: se busca otro y la persona puede volver a tocar.
      prueba.reiniciar();
      setFase("contestando");
      const rechazo = interpretarRechazo(falla, "alta");
      if (rechazo.tipo === "consulta") {
        setParaConsulta(rechazo.mensaje);
        return;
      }
      setError(rechazo.mensaje);
      if (rechazo.tipo === "campo") {
        setIndice(pasos.indexOf(rechazo.paso));
        setFoco({ destino: rechazo.paso });
      }
    }
  }

  function volver(): void {
    setIndice(indice - 1);
    setCambioDePaso(true);
    setError(null);
    setFoco({ destino: "titulo" });
  }

  const ocupado = fase !== "contestando";
  const etiquetaDelBoton = !esElUltimo
    ? T.navegacion.siguiente
    : fase === "enviando"
      ? T.navegacion.creando
      : fase === "esperando" || prueba.estado === "buscando"
        ? T.navegacion.esperando
        : T.navegacion.crear;

  return (
    <>
      {anuncio}
      <form ref={formulario} method="post" noValidate onSubmit={(evento) => void alEnviar(evento)} className="relative">
        <BarraDeAvance pasos={pasos.map((nombre) => T.pasos[nombre].nombre)} actual={indice} />
        <div key={paso} className={cambioDePaso ? "entrada-de-paso" : undefined}>
          {paso === "rubro" ? (
            <PasoRubro rubros={opciones.rubros} valor={respuestas.rubro} alCambiar={(rubro) => cambiar({ rubro })} error={error} />
          ) : null}
          {paso === "nombre" ? <PasoNombre valor={respuestas.nombre} alCambiar={(nombre) => cambiar({ nombre })} error={error} /> : null}
          {paso === "marca" ? (
            <PasoMarca
              rubro={respuestas.rubro!}
              valor={respuestas.marca}
              alCambiar={(marca) => cambiar({ marca })}
              error={error}
              alUsarMiNombre={() => cambiar({ marca: respuestas.nombre.trim() })}
            />
          ) : null}
          {paso === "colores" ? (
            <PasoColores
              colores={opciones.colores}
              elegidos={respuestas.colores}
              alElegir={elegirColor}
              prefiereOscuro={respuestas.prefiereOscuro}
              alCambiarElFondo={(prefiereOscuro) => cambiar({ prefiereOscuro })}
              error={error}
            />
          ) : null}
        </div>
        <Trampa valor={trampa} alCambiar={setTrampa} />
        <div className="mt-8 flex flex-wrap items-center gap-3">
          {indice > 0 ? (
            <button type="button" onClick={volver} className={CLASE_DEL_BOTON_SECUNDARIO} disabled={ocupado}>
              {T.navegacion.volver}
            </button>
          ) : null}
          <button type="submit" aria-busy={ocupado || (esElUltimo && prueba.estado === "buscando")} className={CLASE_DEL_BOTON_PRINCIPAL}>
            {etiquetaDelBoton}
          </button>
        </div>
      </form>
    </>
  );
}
