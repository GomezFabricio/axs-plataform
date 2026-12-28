/**
 * Rate limiter in-memory por clave con ventana fija.
 *
 * Decisión D1: ventana fija por clave, 60 requests / 60 s por omisión.
 * Sin dependencias externas. Limitación declarada: el estado in-memory no
 * resiste múltiples instancias ni serverless — revisar al cablear el deploy
 * real (multi-instancia/edge). Deuda explícita para el incremento de deploy.
 *
 * La función es pura respecto de sus argumentos: `ahora` se inyecta para
 * facilitar testing y triangulación futura sin manipular Date.now().
 *
 * Evicción lazy: al procesar cada request se purgan del Map los buckets cuya
 * ventana ya expiró. Esto amortigua el crecimiento de memoria ante rotación de
 * IPs sin afectar el comportamiento 60/60s ni la API pública.
 *
 * Tope y ventana por llamada (M4 del preflight de cobros, DP11): cada llamada
 * puede traer su tope y su ventana; el bucket guarda la ventana con la que
 * nació y la purga usa la de cada uno, así un límite por hora no se olvida al
 * minuto. `contar: false` pregunta sin sumar, y `sumarAlRateLimit` suma sin
 * preguntar: juntos cuentan solo lo que falló (las firmas inválidas de la ruta
 * de avisos, los cupones que no valen). Los buckets comparten un solo Map: cada
 * ruta usa su prefijo en la clave (`vista-en-vivo:`, `cobros:avisos:`, ...).
 */

const LIMITE = 60;        // requests máximas por ventana, por omisión
const VENTANA_MS = 60_000; // 60 segundos en ms, por omisión

interface Bucket {
  contador: number;
  inicioVentana: number;
  /** La ventana con la que nació el bucket: la usan la purga y el reinicio. */
  ventanaMs: number;
}

/** Dónde viven los buckets en el proceso: una clave de `Symbol.for`, la misma para todas las copias de este módulo. */
const CLAVE_DE_LOS_BUCKETS = Symbol.for("axs.rateLimit");

/**
 * Los buckets del proceso, uno solo para todas las copias de este módulo. En un servidor de Next las rutas de la API y las páginas del
 * panel cargan cada módulo por separado (D86): con un Map por copia, un tope (los cupones fallidos de la ruta de cotizar, el límite de
 * cada ruta con su prefijo) se repartía entre las copias y valía el doble. La primera copia crea el Map y lo deja en `globalThis` como
 * una propiedad que no se reescribe ni se borra; las demás lo leen. Se lee solo la propiedad propia: si hay otra cosa que un Map, el
 * módulo no carga.
 */
function bucketsDelProceso(): Map<string, Bucket> {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, CLAVE_DE_LOS_BUCKETS);
  if (descriptor !== undefined) {
    if (!(descriptor.value instanceof Map)) throw new Error("La clave del limitador tiene algo que no es el limitador.");
    return descriptor.value as Map<string, Bucket>;
  }
  const nuevo = new Map<string, Bucket>();
  Object.defineProperty(globalThis, CLAVE_DE_LOS_BUCKETS, { value: nuevo, writable: false, configurable: false, enumerable: false });
  return nuevo;
}

// Estado in-memory del proceso. Compartido entre requests y entre copias del módulo en la misma instancia.
const buckets = bucketsDelProceso();

export interface ResultadoRateLimit {
  /** Si la request está dentro del límite y debe procesarse. */
  permitido: boolean;
  /** Cuántas requests quedan disponibles en la ventana actual. */
  restantes: number;
  /** Epoch ms en que se reinicia la ventana actual. */
  reiniciaEn: number;
}

export interface OpcionesDeRateLimit {
  /** Cuántas se permiten en la ventana. Por omisión, 60. */
  tope?: number;
  /** El largo de la ventana en ms. Por omisión, 60 segundos. Un bucket que ya existe conserva la suya. */
  ventanaMs?: number;
  /** Si la consulta suma una al contador cuando está permitida. Por omisión, sí. */
  contar?: boolean;
}

/**
 * Purga perezosa: elimina del Map los buckets con ventana ya vencida, cada uno
 * con su propia ventana. Se llama en cada invocación para amortiguar el
 * crecimiento de memoria ante rotación de IPs (atacante o NAT).
 * Costo: O(n) sobre el tamaño actual del Map — aceptable dado que la
 * población real de claves activas en una ventana es acotada.
 */
function purgarExpirados(ahora: number): void {
  for (const [clave, bucket] of buckets) {
    if (ahora >= bucket.inicioVentana + bucket.ventanaMs) {
      buckets.delete(clave);
    }
  }
}

/** El bucket vigente de la clave, o uno nuevo (sin guardar) si no hay o ya venció. */
function bucketVigente(clave: string, ahora: number, ventanaMs: number): Bucket {
  purgarExpirados(ahora);
  const bucket = buckets.get(clave);
  if (bucket && ahora < bucket.inicioVentana + bucket.ventanaMs) return bucket;
  return { contador: 0, inicioVentana: ahora, ventanaMs };
}

function resultado(bucket: Bucket, tope: number, permitido: boolean): ResultadoRateLimit {
  return {
    permitido,
    restantes: Math.max(0, tope - bucket.contador),
    reiniciaEn: bucket.inicioVentana + bucket.ventanaMs,
  };
}

/**
 * Consulta el rate limit para una clave (típicamente IP, con el prefijo de su ruta).
 * Incrementa el contador si la request está permitida, salvo con `contar: false`.
 *
 * @param clave - Identificador de la fuente (IP o "desconocido").
 * @param ahora - Timestamp epoch ms. Por defecto: Date.now(). Inyectable para tests.
 * @param opciones - Tope, ventana y si cuenta. Por omisión: 60 en 60 s, contando.
 */
export function consultarRateLimit(
  clave: string,
  ahora: number = Date.now(),
  opciones: OpcionesDeRateLimit = {}
): ResultadoRateLimit {
  const { tope = LIMITE, ventanaMs = VENTANA_MS, contar = true } = opciones;
  const estadoActual = bucketVigente(clave, ahora, ventanaMs);

  if (estadoActual.contador >= tope) {
    // No incrementamos — la ventana ya está agotada
    if (contar) buckets.set(clave, estadoActual);
    return { ...resultado(estadoActual, tope, false), restantes: 0 };
  }

  // Sin contar no se guarda nada: preguntar no crea buckets.
  if (!contar) return resultado(estadoActual, tope, true);

  estadoActual.contador += 1;
  buckets.set(clave, estadoActual);
  return resultado(estadoActual, tope, true);
}

/**
 * Suma una al contador de la clave sin preguntar si estaba permitida: lo que
 * falló cuenta aunque ya se haya pasado el tope. Devuelve cómo quedó: `permitido`
 * dice si con esta todavía no se pasó.
 *
 * @param clave - Identificador de la fuente, con el prefijo de su ruta.
 * @param ahora - Timestamp epoch ms. Por defecto: Date.now(). Inyectable para tests.
 * @param opciones - Tope y ventana. Por omisión: 60 en 60 s. `contar` no se mira.
 */
export function sumarAlRateLimit(
  clave: string,
  ahora: number = Date.now(),
  opciones: Omit<OpcionesDeRateLimit, "contar"> = {}
): ResultadoRateLimit {
  const { tope = LIMITE, ventanaMs = VENTANA_MS } = opciones;
  const estadoActual = bucketVigente(clave, ahora, ventanaMs);
  estadoActual.contador += 1;
  buckets.set(clave, estadoActual);
  return resultado(estadoActual, tope, estadoActual.contador <= tope);
}

/**
 * Devuelve un lugar que se reservó con `sumarAlRateLimit`: baja en uno el contador de la ventana vigente de la clave, sin bajar de
 * cero. Quien reserva antes de saber si el pedido cuenta (reservar y esperar a la base es la única forma de que pedidos en paralelo no
 * pasen el tope juntos) devuelve el lugar cuando el pedido resulta no contar. No toca una ventana que ya venció.
 *
 * @param clave - La misma que se sumó.
 * @param ahora - Timestamp epoch ms. Por defecto: Date.now(). Inyectable para tests.
 */
export function restarAlRateLimit(clave: string, ahora: number = Date.now()): void {
  purgarExpirados(ahora);
  const bucket = buckets.get(clave);
  if (bucket && bucket.contador > 0) bucket.contador -= 1;
}
