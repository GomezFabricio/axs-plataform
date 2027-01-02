"use client";

import React from "react";
import type { TipoDePersona } from "../../permisos/tipos";
import { clavesQueMuestra, columnasDe, tablaDePermisos } from "../tablaDePermisos";
import { TEXTOS_DEL_PANEL } from "../textos";

const TEXTOS = TEXTOS_DEL_PANEL.axs.permisos;

/** Los ids de lo que nombra o explica la tabla: hay una sola por página. */
const ID_DEL_TITULO = "axs-permisos-titulo";
const ID_DEL_MOTIVO = "axs-permisos-motivo";

export interface PropsDeLaTabla {
  /** El tipo del perfil. Sin él (un perfil que se está creando) la tabla pide elegirlo antes. */
  tipo: TipoDePersona | undefined;
  /** Las claves de los permisos que tiene el perfil. */
  marcadas: readonly string[];
  /** Si quien mira reparte permisos reservados (solo el Dueño de Axs): si no, esas casillas no se tocan. */
  puedeReservados: boolean;
  /** Nada se puede tocar: el perfil es protegido o quien mira no lo puede editar. */
  soloLectura: boolean;
  /** El perfil tiene permisos reservados y quien mira no es el Dueño de Axs: el servidor no le deja cambiarlo. */
  bloqueadoPorReservados?: boolean;
  /** Un perfil protegido no guarda una lista: tiene todo lo de su tipo, y así se muestra. */
  protegido: boolean;
  /** Lo que respondió el servidor sobre este campo al guardar. */
  error?: string | null;
  alCambiar: (clave: string, marcada: boolean) => void;
}

/**
 * La tabla de casillas del editor de perfiles: los módulos en filas, las acciones en columnas. Solo
 * presenta: marcar o desmarcar llega al campo por `alCambiar`, y quien decide qué se guarda es el servidor
 * (los hooks de `perfiles`). No usa ganchos, así que se dibuja y se prueba sin el formulario de Payload.
 *
 * Cada casilla se llama «<acción>: <módulo>» (más «(reservado)» en las reservadas, que además llevan un
 * candado: el ícono no es lo único que lo dice). Las reservadas que quien mira no puede repartir se ven
 * deshabilitadas y apuntan con `aria-describedby` al motivo.
 */
export function TablaDeCasillas({ tipo, marcadas, puedeReservados, soloLectura, protegido, bloqueadoPorReservados, error, alCambiar }: PropsDeLaTabla): React.ReactElement {
  const filas = tipo ? tablaDePermisos(tipo) : [];
  const columnas = tipo ? columnasDe(tipo) : [];
  const conLasMarcadas = new Set<string>(protegido && tipo ? clavesQueMuestra(tipo) : marcadas);
  const hayReservadas = filas.some((fila) => Object.values(fila.celdas).some((celda) => celda.reservado));

  return (
    <section aria-labelledby={ID_DEL_TITULO} className="axs-permisos">
      <h2 className="axs-permisos__titulo" id={ID_DEL_TITULO}>
        {TEXTOS.titulo}
      </h2>
      {protegido ? <p className="axs-permisos__nota">{TEXTOS.protegido}</p> : null}
      {bloqueadoPorReservados ? <p className="axs-permisos__nota">{TEXTOS.bloqueadoPorReservados}</p> : null}
      {!tipo ? (
        <p className="axs-permisos__nota">{TEXTOS.sinTipo}</p>
      ) : (
        <>
          <div aria-label={TEXTOS.tablaEtiqueta} className="axs-permisos__desliza" role="region" tabIndex={0}>
            <table className="axs-permisos__tabla">
              <thead>
                <tr>
                  <th scope="col">{TEXTOS.modulo}</th>
                  {columnas.map(({ columna, etiqueta }) => (
                    <th key={columna} scope="col">
                      {etiqueta}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filas.map((fila) => (
                  <tr key={fila.modulo}>
                    <th scope="row">{fila.nombre}</th>
                    {columnas.map(({ columna, etiqueta }) => {
                      const celda = fila.celdas[columna];
                      if (!celda) return <td key={columna} />;
                      const sinPermiso = celda.reservado && !puedeReservados;
                      return (
                        <td key={columna}>
                          <label className="axs-permisos__casilla">
                            <input
                              aria-describedby={sinPermiso ? ID_DEL_MOTIVO : undefined}
                              aria-label={`${etiqueta}: ${fila.nombre}${celda.reservado ? ` (${TEXTOS.reservado})` : ""}`}
                              checked={conLasMarcadas.has(celda.clave)}
                              disabled={soloLectura || sinPermiso}
                              onChange={(evento) => alCambiar(celda.clave, evento.target.checked)}
                              type="checkbox"
                            />
                            {celda.reservado ? <i aria-hidden="true" className="ph ph-lock-simple axs-permisos__candado" /> : null}
                          </label>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {hayReservadas && !puedeReservados ? (
            <span className="axs-solo-lectores" id={ID_DEL_MOTIVO}>
              {TEXTOS.soloElDueno}
            </span>
          ) : null}
          {error ? (
            <p className="axs-permisos__error" role="alert">
              {error}
            </p>
          ) : null}
          <p className="axs-permisos__aviso">
            <i aria-hidden="true" className="ph ph-lock-simple" />
            <span>{TEXTOS.aviso}</span>
          </p>
        </>
      )}
    </section>
  );
}
