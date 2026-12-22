import type { Ajustes, Precio as PrecioDelContrato } from "@axs/cms-client";
import type { ReactNode } from "react";

/**
 * Pesos argentinos sin decimales: `$ 85.000`. El mínimo también va en 0: el de una moneda es 2, y los motores que no
 * relajaron esa regla tiran `RangeError` con un máximo menor que el mínimo, lo que rompería la importación de todos los básicos.
 */
const EN_PESOS = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", minimumFractionDigits: 0, maximumFractionDigits: 0 });

/**
 * El día y el mes, en UTC: el contrato trae un día de calendario (`AAAA-MM-DD`), no un instante. Con la zona de Buenos
 * Aires, un día guardado a las 00:00 UTC se leería el día anterior (D41 del molde de perfumerías).
 */
const DIA_Y_MES = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", timeZone: "UTC" });

/** El texto de la fecha de la promoción con el día puesto en `{fecha}`; `null` si el sitio no escribió ninguno o el día no se lee. */
function textoDeLaFecha(plantilla: string, dia: string): string | null {
  if (plantilla.trim() === "") return null;
  const fecha = new Date(`${dia}T00:00:00Z`);
  return Number.isNaN(fecha.getTime()) ? null : plantilla.replace("{fecha}", DIA_Y_MES.format(fecha));
}

/**
 * El precio de todo lo que se vende (diseño del molde de perfumerías, sección 4, y D31): pesos sin decimales, el «Desde» y
 * el «A consultar» que escribe el sitio (`ajustes.textosDePrecios`, ningún componente escribe un texto) y, si el contrato
 * trae una promoción, el precio anterior tachado en el tono tenue (`<del>`) y el de promoción en el acento del texto (`<ins>`, sin
 * subrayar), así el cambio también se anuncia y no solo se ve, y, debajo, el día
 * en que vence. Con `null` no dibuja nada, pero el CMS hoy no lo manda: un precio que se deja vacío llega con `monto: null` y se lee
 * «A consultar» (D54 del molde de perfumerías; la casilla de «sin precio» quedó para después, D80). Nunca un porcentaje de
 * descuento: el tachado ya lo dice.
 *
 * Quien lo usa se ocupa de dónde va y de su tamaño; acá solo se decide qué se lee.
 */
export function Precio({ precio, textos }: { precio: PrecioDelContrato | null; textos: Ajustes["textosDePrecios"] }): ReactNode {
  if (precio === null) return null;
  const { monto, desde, promocional, promocionHasta } = precio;
  const enPromocion = monto !== null && promocional !== null;
  const fecha = enPromocion && promocionHasta !== null ? textoDeLaFecha(textos.promocionHasta, promocionHasta) : null;

  return (
    <span
      data-precio=""
      style={{ display: "inline-flex", flexDirection: "column", alignItems: "flex-start", gap: 2, fontFamily: "var(--fuente-texto)", color: "var(--texto)" }}
    >
      <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "baseline", columnGap: 8 }}>
        {monto === null ? (
          <span data-precio-a-consultar="">{textos.aConsultar}</span>
        ) : (
          <>
            {desde ? (
              <span data-precio-desde="" style={{ color: "var(--texto-secundario)", fontSize: ".85em" }}>
                {textos.desde}
              </span>
            ) : null}
            {enPromocion ? (
              <>
                <del data-precio-anterior="" style={{ color: "var(--texto-tenue)", textDecorationThickness: "1px" }}>
                  {EN_PESOS.format(monto)}
                </del>
                <ins data-precio-promocional="" style={{ color: "var(--acento-texto)", fontWeight: 600, textDecoration: "none" }}>
                  {EN_PESOS.format(promocional)}
                </ins>
              </>
            ) : (
              <span data-precio-monto="">{EN_PESOS.format(monto)}</span>
            )}
          </>
        )}
      </span>
      {fecha !== null ? (
        <span data-precio-hasta="" style={{ color: "var(--texto-secundario)", fontSize: ".85em" }}>
          {fecha}
        </span>
      ) : null}
    </span>
  );
}
