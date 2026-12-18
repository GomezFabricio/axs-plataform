# ADR-002 — Colecciones/globals tipados de Payload en lugar del modelo generico `tipos_seccion` + `secciones` JSON

**Fecha:** 2026-06-22
**Estado:** reemplazado por el ADR-005 (2026-12-17). La parte que sigue en pie es la decisión de no usar el modelo genérico de `docs/esquema.sql`.
**Cambio origen:** `2026-06-feat-cms-headless-sabrina`

## Contexto

`docs/esquema.sql` propone un modelo generico: `tipos_seccion` define el contrato de cada tipo de seccion como JSON (`esquema jsonb`), y `secciones` guarda instancias con datos en `datos jsonb`. El mismo esquema aclara: "Con Payload estas tablas se generan desde la config; esto documenta la forma esperada."

Payload favorece colecciones y globals con campos tipados declarados en la config TypeScript, de los cuales el adaptador genera columnas SQL y el panel genera formularios de edicion.

## Decision

El contenido del sitio de Sabrina se modela como un **Global de Payload** (`sitio-sabrina`) con los 13 bloques como `group`/`array` fields tipados, espejando 1:1 las 13 partes de `SitioSabrinaSchema`. `medios` es una upload collection separada.

No se implementa el modelo generico `tipos_seccion` + `secciones` en Fase 1.

## Alternativas consideradas

**Modelo generico (`tipos_seccion` + `secciones` jsonb):** permite agregar tipos de seccion en runtime sin tocar codigo. El tradeoff es que la edicion requiere editar JSON crudo o construir un form-builder dinamico sobre los campos definidos en `esquema jsonb` — exactamente lo que Payload ya resuelve con su sistema de fields tipados. Ademas dificulta la generacion de tipos TypeScript estaticos para el DTO.

## Consecuencias

- El panel de Payload muestra formularios estructurados por seccion. La clienta no ve JSON.
- `payload generate:types` produce `apps/cms/src/payload-types.ts`. El endpoint puede usar estos tipos directamente (deuda: usa casts manuales en Fase 1).
- El adaptador `@payloadcms/db-postgres` genera columnas snake_case a partir de los campos camelCase de Payload, alineando con la convencion de `docs/esquema.sql`.
- La flexibilidad de agregar tipos de seccion en runtime queda diferida a Fase 3. Se reevalua entonces y puede derivar en un ADR que supersede este.
- El Global `sitio-sabrina` es un singleton por instalacion de Payload (no un documento por tenant). Coherente con Fase 1 donde Sabrina es la unica clienta. En Fase 3, con multiples clientas con estructuras distintas, se migrara a colecciones por tenant y este ADR sera supersedido.

## Actualizacion 2026-12-13

El contenido de Sabrina paso de 13 a 14 bloques: se sumo `reels`, con el mismo modelo de campos
tipados, y una segunda coleccion de archivos, `videos`. La decision original no cambia. El ADR
que la reemplaza llega con la biblioteca de secciones (proyecto 3). Detalle en
`docs/auditoria/cambios/2026-12-feat-sabrina-pasarela-reels/` (decision D10).

## Actualización 2026-12-17

El ADR-005 reemplaza esta decisión. El global `sitio-sabrina` ya no existe: el contenido de cada sitio es
un documento de la colección `sitios`, con una lista ordenada de secciones guardadas como bloques tipados, un
catálogo y unos moldes en código, borrador, versiones y publicación. Esto era lo que este ADR anticipaba
("con múltiples clientas con estructuras distintas, se migrará a colecciones por tenant"), con una diferencia:
no es una colección por clienta, es una sola colección con un documento por cliente.

Lo que este ADR decidió y sigue valiendo: el modelo genérico `tipos_seccion` + `secciones` (`jsonb`) se
descarta por las mismas razones (formularios estructurados de Payload y tipos estáticos). El ADR-005
conserva campos tipados y los bloques se guardan en tablas, no como JSON.

