/**
 * Los textos de la vidriera que llevan un dato (DP5, sección 10 del diseño): las marcas que reemplaza el sitio y las fechas de calendario
 * que manda el CMS.
 */

/**
 * Reemplaza cada marca `{nombre}` del texto por su valor (`completarMarcas("Hasta {lugares} secciones", { lugares: "6" })`). Una marca sin
 * valor queda como está: quien llama decide qué hacer si no puede llenarla (sin precios, el componente no dibuja el texto). El valor se
 * escribe tal cual, aunque traiga un `$`.
 */
export function completarMarcas(texto: string, valores: Readonly<Record<string, string>>): string {
  return texto.replace(/\{([A-Za-z]+)\}/g, (marca, nombre: string) => (Object.hasOwn(valores, nombre) ? valores[nombre]! : marca));
}

/**
 * Quita las marcas `{nombre}` que quedaron sin llenar, con el espacio que las separaba (D112): lo que se publica nunca muestra una llave. Es la
 * red de quien dibuja un texto del CMS, después de `completarMarcas`; la regla de cada guardado ya rechaza una marca que el campo no admite.
 */
export function sinMarcasSueltas(texto: string): string {
  return texto.replace(/ ?\{[A-Za-z]+\}/g, "");
}

const FECHA_LARGA = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/**
 * Un día de calendario `AAAA-MM-DD` (el `vigenteDesde` de una lista de precios, el `actualizadoEl` de un documento legal) como se dice en
 * Argentina: `"2027-04-01"` es «1 de abril de 2027». Es un día, no un instante: se escribe en UTC, donde se armó, así un servidor en
 * cualquier huso no lo corre al día anterior. Lo que no es un día de calendario vuelve tal cual.
 */
export function fechaLarga(dia: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  if (partes === null) return dia;
  const [ano, mes, numero] = [Number(partes[1]), Number(partes[2]), Number(partes[3])];
  const fecha = new Date(Date.UTC(ano, mes - 1, numero));
  if (fecha.getUTCFullYear() !== ano || fecha.getUTCMonth() !== mes - 1 || fecha.getUTCDate() !== numero) return dia;
  return FECHA_LARGA.format(fecha);
}
