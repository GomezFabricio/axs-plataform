import type { Block, CollectionBeforeChangeHook, Field } from "payload";
import { MOLDES, esTipoDeLujo, type ClaveMoldeVigente, type MaterialDeLujo } from "@axs/cms-client";
import { PermisoDenegado } from "../../permisos/errores";
import { puede } from "../../permisos/motor";
import { idDeRelacion, resolverPersona } from "../../permisos/persona";
import { CAMPOS_QUE_ARMA_AXS, ES_MATERIAL_DE_LUJO } from "../bloques/lujo/comunes";
import type { Incumplimiento } from "./cadaGuardado";
import { recorrerCampos } from "./recorrer";

/**
 * Las reglas de las secciones de lujo (diseño del molde de perfumerías, secciones 8 y 10; D18 y D19): solo Axs suma o quita una
 * sección de lujo y arma qué producto va con qué material, y la clave de material tiene que estar en el material del molde del
 * sitio. El cliente la muestra, la oculta, la mueve y edita sus textos.
 *
 * La portada con giro (DP8 del rediseño de los sitios) se suma a las dos últimas: la portada no es una sección de lujo, así que
 * sumarla y quitarla sigue siendo del cliente, pero su producto y su material (`CAMPOS_QUE_ARMA_AXS`) los arma solo Axs y la clave
 * de su material tiene que estar en el `material.portada` del molde.
 */

export const MENSAJE_SOLO_AXS_SUMA_O_QUITA_EL_LUJO = "Solo Axs suma o quita una sección de lujo.";
export const MENSAJE_SOLO_AXS_ARMA_EL_LUJO = "Solo Axs cambia los productos y el material de una sección de lujo.";
export const MENSAJE_MATERIAL_AJENO = "Ese material no existe para este sitio.";

type Bloque = Record<string, unknown>;

function esRegistro(valor: unknown): valor is Bloque {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/** Las secciones de un documento de `sitios` que cumplen la condición, en su orden. */
function seccionesDe(documento: unknown, condicion: (tipo: unknown) => boolean): Bloque[] {
  const secciones = esRegistro(documento) && Array.isArray(documento["secciones"]) ? documento["secciones"] : [];
  return secciones.filter((seccion): seccion is Bloque => esRegistro(seccion) && condicion(seccion["blockType"]));
}

/** Las secciones de lujo de un documento de `sitios`, en su orden. */
function seccionesDeLujo(documento: unknown): Bloque[] {
  return seccionesDe(documento, esTipoDeLujo);
}

/** Si el tipo tiene algo que arma solo Axs: las de lujo y la portada (`CAMPOS_QUE_ARMA_AXS`). */
function tieneLoQueArmaAxs(tipo: unknown): tipo is string {
  return typeof tipo === "string" && Object.hasOwn(CAMPOS_QUE_ARMA_AXS, tipo);
}

/** Las secciones con algo que arma Axs: las de lujo y la portada. */
function seccionesConLoQueArmaAxs(documento: unknown): Bloque[] {
  return seccionesDe(documento, tieneLoQueArmaAxs);
}

/**
 * Qué secciones de lujo tiene el sitio, sin importar el orden ni si se ven: el tipo y el `id` de cada una. Una sección que llega sin
 * `id`, o con otro, es otra sección para Payload: nacería sin lo que armó Axs.
 */
function presencia(secciones: readonly Bloque[]): string {
  return JSON.stringify(secciones.map((seccion) => `${String(seccion["blockType"])}#${String(seccion["id"] ?? "")}`).sort());
}

/** Lo que arma Axs de una sección de lujo, en una forma que se puede comparar: los productos por id y las claves de material. */
function loQueArmaAxs(seccion: Bloque): string {
  const normalizar = (valor: unknown): unknown => {
    if (Array.isArray(valor)) return valor.map(normalizar);
    // Un texto vacío es lo mismo que nada: una portada común guarda el material vacío o nulo según quién la haya creado.
    if (!esRegistro(valor)) return valor === "" ? null : (valor ?? null);
    return { producto: idDeRelacion(valor["producto"]) ?? null, material: valor["material"] ?? null };
  };
  const campos = CAMPOS_QUE_ARMA_AXS[seccion["blockType"] as keyof typeof CAMPOS_QUE_ARMA_AXS] ?? [];
  return JSON.stringify(
    campos.map((campo) => (campo === "producto" ? (idDeRelacion(seccion[campo]) ?? null) : normalizar(seccion[campo] ?? null))),
  );
}

/** Lo que arma Axs en una sección, con su tipo. */
interface Armado {
  tipo: unknown;
  armado: string;
}

/** Lo que arma Axs en cada sección de lujo y en cada portada, por su `id`. */
function armadoPorSeccion(secciones: readonly Bloque[]): Map<string, Armado> {
  return new Map(secciones.map((seccion) => [String(seccion["id"] ?? ""), { tipo: seccion["blockType"], armado: loQueArmaAxs(seccion) }]));
}

/** Lo que arma Axs en una sección de ese tipo que todavía no armó nadie: lo que tiene una sección nueva. */
function sinArmar(tipo: unknown): string {
  return loQueArmaAxs({ blockType: tipo });
}

/**
 * Regla de cada guardado: sumar o quitar una sección de lujo, o cambiar lo que arma Axs en ella (las diapositivas de la pasarela,
 * el producto y el material del producto estrella, y los de la portada con giro), es solo de Axs (`clientas.editar`). Se juzga
 * comparando el documento guardado (`originalDoc`) con el resultado del cambio, nunca por las claves que trae el pedido. Por la
 * API, el acceso de campo ya deja lo guardado en lo que arma Axs (`ACCESO_DE_AXS`); esta es la segunda barrera, y la única con
 * `overrideAccess: true`, donde el acceso de campo no corre: por eso corre siempre, también así. El actor de sistema (la carga
 * inicial) pasa: el motor lo resuelve como una persona de Axs con todos los permisos, como en `soloAxsCambiaMoldeYClienta`.
 *
 * Sumar o quitar una portada no es del lujo: una portada que nadie armó se suma, se cambia y se quita como siempre (la de Rocío y
 * la de Acosta). Una portada con algo armado por Axs no se cambia ni se reemplaza por otra sin su `id` (nacería sin el producto y
 * el material), igual que una sección de lujo.
 */
export const soloAxsSumaOQuitaElLujo: CollectionBeforeChangeHook = async ({ data, operation, originalDoc, req }) => {
  if (operation !== "create" && operation !== "update") return data;
  const antes = seccionesDeLujo(operation === "update" ? originalDoc : undefined);
  // Un `PATCH` sin `secciones` no las cambia: quedan las guardadas.
  const despues = Array.isArray(data["secciones"]) ? seccionesDeLujo(data) : antes;
  const cambianLasSecciones = presencia(antes) !== presencia(despues);
  const armadoAntes = armadoPorSeccion(seccionesConLoQueArmaAxs(operation === "update" ? originalDoc : undefined));
  const armadoDespues = armadoPorSeccion(Array.isArray(data["secciones"]) ? seccionesConLoQueArmaAxs(data) : seccionesConLoQueArmaAxs(originalDoc));
  // Lo que una sección armó es lo que cambia, o lo que armó Axs y la sección que sigue ya no tiene (otra sin su `id`, o quitada).
  const cambiaLoQueArmaAxs = [...armadoDespues].some(([id, { tipo, armado }]) => armado !== (armadoAntes.get(id)?.armado ?? sinArmar(tipo)));
  const seQuedaSinLoQueArmoAxs = [...armadoAntes].some(([id, { tipo, armado }]) => armado !== sinArmar(tipo) && armadoDespues.get(id)?.armado !== armado);
  if (!cambianLasSecciones && !cambiaLoQueArmaAxs && !seQuedaSinLoQueArmoAxs) return data;
  if (puede(await resolverPersona(req), "clientas.editar")) return data;
  throw new PermisoDenegado(cambianLasSecciones ? MENSAJE_SOLO_AXS_SUMA_O_QUITA_EL_LUJO : MENSAJE_SOLO_AXS_ARMA_EL_LUJO);
};

/**
 * Restaurar una versión no le quita a una sección de lujo lo que armó Axs cuando quien restaura no puede escribirlo. Su acceso de
 * campo lo quita de lo que se restaura y Payload 3.93.0, al restaurar, no lo vuelve a completar con lo guardado
 * (`fields/hooks/beforeValidate/promise.js:238`, por `req.context.isRestoringVersion`): la pasarela quedaba sin diapositivas. Se
 * completa con lo de la misma sección guardada (por su `id`), solo si falta; quien sí puede escribirlo (Axs) restaura lo de la
 * versión. Una sección de la versión que ya no está guardada la juzga `soloAxsSumaOQuitaElLujo`. Va antes que esa regla, como
 * `conservarDuenoAlRestaurar`.
 */
export const conservarElLujoAlRestaurar: CollectionBeforeChangeHook = ({ data, originalDoc, req }) => {
  if (req.context?.["isRestoringVersion"] !== true || !Array.isArray(data["secciones"])) return data;
  const guardadas = new Map(seccionesConLoQueArmaAxs(originalDoc).map((seccion) => [String(seccion["id"] ?? ""), seccion]));
  for (const seccion of seccionesConLoQueArmaAxs(data)) {
    const guardada = guardadas.get(String(seccion["id"] ?? ""));
    if (!guardada) continue;
    for (const campo of CAMPOS_QUE_ARMA_AXS[seccion["blockType"] as keyof typeof CAMPOS_QUE_ARMA_AXS] ?? []) {
      if (seccion[campo] === undefined) seccion[campo] = guardada[campo];
    }
  }
  return data;
};

/**
 * Regla de cada guardado: la clave de material de una sección de lujo (los campos marcados con `ES_MATERIAL_DE_LUJO`) tiene que
 * estar en el material que el molde del sitio ofrece para ese tipo (D19). Lo que todavía no se eligió (vacío) no incumple: un
 * borrador puede quedar a mitad de camino y al publicar lo pide Payload. Una clave de otra sección de lujo del mismo molde tampoco
 * sirve: es otro material. Pura, como las demás de `cadaGuardado.ts`.
 */
export function reglaDelMaterial(datos: Record<string, unknown>, campos: Field[], bloques: Block[]): Incumplimiento[] {
  const molde = typeof datos["molde"] === "string" && Object.hasOwn(MOLDES, datos["molde"]) ? MOLDES[datos["molde"] as ClaveMoldeVigente] : undefined;
  const secciones = Array.isArray(datos["secciones"]) ? datos["secciones"] : [];
  return recorrerCampos(campos, bloques, datos).flatMap(({ ruta, campo, valor }) => {
    if (campo.custom?.[ES_MATERIAL_DE_LUJO] !== true || valor === undefined || valor === null || valor === "") return [];
    const indice = Number(/^secciones\.(\d+)\./.exec(ruta)?.[1]);
    const tipo = esRegistro(secciones[indice]) ? secciones[indice]["blockType"] : undefined;
    // El material que el molde ofrece para ese tipo: el de una sección de lujo o el de la portada con giro; otro tipo no ofrece ninguno.
    const ofrecido = typeof tipo === "string" && molde?.material && Object.hasOwn(molde.material, tipo) ? (molde.material[tipo as keyof MaterialDeLujo] ?? []) : [];
    return typeof valor === "string" && ofrecido.includes(valor) ? [] : [{ ruta, mensaje: MENSAJE_MATERIAL_AJENO, regla: "material" }];
  });
}
