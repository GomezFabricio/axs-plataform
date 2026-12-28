# Decisiones: rediseño de los sitios de muestra y de decants

## D1: Cuatro sitios; Casa Benítez se quita (2026-12-28)

**Qué:** se quitan la aplicación `sites/perfumerias/casa-benitez`, su carga de datos y sus tests. Las secciones de lujo siguen en `@axs/secciones/lujo` y las usa decants. Los valores de enumerados que ya están en migraciones aplicadas no se tocan (las migraciones no se editan). **Por qué:** Fabricio pidió cuatro sitios, uno genérico y uno a medida por rubro, y que el a medida de perfumes sea decants. **Si está mal:** Casa Benítez se recupera de la historia de git (PR #9).

## D2: Fotos de bancos con licencia libre; frascos del fabricante solo en local (2026-12-28)

**Qué:** ambientes, personas y texturas salen de bancos de fotos con licencia que permite usarlas y publicarlas (Unsplash, Pexels), cada una con su fuente anotada. Los frascos de perfume salen de la web del fabricante, como en D35 del sitio de decants: sirven para mirar en local y no se publican sin permiso. Ninguna foto muestra a una persona real identificable como si fuera la clienta del sitio de muestra. Las fotos se cargan desde fuera de git. **Por qué:** Fabricio pidió fotos reales para entender los sitios, y más adelante va a generar las propias con Higgsfield. **Si está mal:** se reemplazan sin tocar código.
