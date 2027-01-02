import type { Horario } from "@axs/cms-client";
import type { CSSProperties, ReactNode } from "react";

/*
 * Lo que dibujan en común las dos variantes del local (diseño del molde de perfumerías, sección 6.4): la dirección, la
 * referencia, la tabla de horarios y la hoja de estilos que los estilos en línea no pueden escribir. No usa ningún hook ni
 * ningún texto: todo sale de la sección. Sin mapa incrustado (decidido el 2026-12-17): un mapa de terceros pesa, trae
 * seguimiento y en el celular atrapa el scroll, así que el botón abre el mapa del teléfono.
 */

/** Un texto largo se parte donde haga falta: los topes (120 la dirección, 80 la referencia) no pueden desbordar un celular. */
const SE_PARTE: CSSProperties = { overflowWrap: "anywhere" };

/**
 * La dirección, en la tipografía de los títulos. Es una `<address>`: lo que un lector de pantalla y un buscador entienden como
 * el lugar. `tamano` es lo que cambia entre las variantes (la de solo datos la pone grande).
 */
export function Direccion({ direccion, tamano }: { direccion: string; tamano: string }): ReactNode {
  return (
    <address
      style={{
        ...SE_PARTE,
        margin: 0,
        fontStyle: "normal",
        fontFamily: "var(--fuente-titulos)",
        fontWeight: 500,
        fontSize: tamano,
        lineHeight: 1.12,
        letterSpacing: "-.005em",
        color: "var(--texto)",
        textWrap: "balance",
      }}
    >
      {direccion}
    </address>
  );
}

/** La referencia, si hay. Sin ella no se dibuja nada: ni un párrafo vacío ni el aire que lo acompañaría. */
export function Referencia({ referencia }: { referencia: string | null }): ReactNode {
  if (referencia === null) return null;
  return (
    <p data-referencia="" style={{ ...SE_PARTE, margin: "14px 0 0", maxWidth: "46ch", fontSize: "clamp(16px,1.3vw,18px)", lineHeight: 1.5, color: "var(--texto-secundario)", textWrap: "pretty" }}>
      {referencia}
    </p>
  );
}

/**
 * Los horarios en una tabla de líneas finas: el día es el encabezado de su fila (`scope="row"`), así un lector de pantalla lo
 * lee junto a sus horas, y la tabla se nombra con el título de la sección (`aria-labelledby`), sin ningún texto del componente.
 */
export function TablaDeHorarios({ horarios, idDelTitulo }: { horarios: readonly Horario[]; idDelTitulo: string }): ReactNode {
  return (
    <table data-horarios="" aria-labelledby={idDelTitulo} className="local-horarios">
      <tbody>
        {horarios.map((horario, posicion) => (
          // El contrato no pide días distintos: la posición es la clave.
          <tr key={posicion}>
            <th scope="row">{horario.dias}</th>
            <td>{horario.horas}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Las reglas que los estilos en línea no pueden escribir: la tabla, las columnas y lo que cambia en el celular. Debajo de 480 px
 * cada horario pone el día encima de las horas: en dos columnas, el máximo se salía de un celular de 390 px.
 */
export const ESTILO_DEL_LOCAL = `.local-horarios {
  width: 100%;
  margin: 0;
  border-collapse: collapse;
  font-size: clamp(16px, 1.3vw, 18px);
  line-height: 1.4;
}
.local-horarios th,
.local-horarios td {
  padding: 14px 0;
  border-top: 1px solid var(--borde-tenue);
  vertical-align: baseline;
  overflow-wrap: anywhere;
}
.local-horarios tr:last-child th,
.local-horarios tr:last-child td {
  border-bottom: 1px solid var(--borde-tenue);
}
.local-horarios th {
  padding-right: 24px;
  text-align: left;
  font-weight: 400;
  color: var(--texto-secundario);
}
.local-horarios td {
  text-align: right;
  font-variant-numeric: tabular-nums;
  color: var(--texto);
}
.local-foto-y-datos {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: clamp(32px, 5vw, 84px);
  align-items: start;
}
.local-foto-y-datos[data-sin-foto] {
  grid-template-columns: minmax(0, 560px);
}
.local-datos-fila {
  max-width: 640px;
  margin-top: clamp(40px, 5vw, 72px);
}
.local-datos-fila > a {
  margin-top: clamp(28px, 3vw, 40px);
}
@media (max-width: 859px) {
  .local-foto-y-datos {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 479px) {
  .local-horarios,
  .local-horarios tbody {
    display: block;
  }
  .local-horarios tr,
  .local-horarios th,
  .local-horarios td {
    display: block;
  }
  .local-horarios th {
    padding: 14px 0 2px;
  }
  .local-horarios td {
    padding: 0 0 14px;
    border-top: 0;
    text-align: left;
  }
  .local-horarios tr:last-child th {
    border-bottom: 0;
  }
}`;
