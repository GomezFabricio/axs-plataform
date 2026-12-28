# Rediseño de los sitios de muestra y de decants

- **Tipo:** feat
- **Estado:** en curso
- **Áreas:** `sites/perfumerias/decants`, `sites/genericos`, `apps/cms/src/seed`, `packages/secciones`, se quita `sites/perfumerias/casa-benitez`

## Qué

1. Se quita el sitio de demostración Casa Benítez. Quedan cuatro sitios: Rocío (genérico de marca personal), Sabrina (a medida de marca personal), Perfumería Acosta (genérico de perfumes) y decants (a medida de perfumes).
2. Los sitios de muestra y decants se ven con fotos reales: bancos de fotos con licencia libre para ambientes y personas, y fotos del fabricante para los frascos (solo para mirar en local, nunca se publican).
3. Una pasada de diseño por sitio, con dirección visual propia, tipografías que no sean las genéricas ni las típicas de IA, y la guía de `modern-web-guidance` para la parte técnica. Cada dirección se aprueba como maqueta antes del código.
4. Decants suma una sección de lujo que no necesita video: una entrada animada por scroll con las fotos de los frascos. Cuando exista el rodaje, la pasarela con video toma su lugar.

## Por qué

Fabricio, el 2026-12-28: «Usa imagenes reales descargadas de intenert para los sitios, porque sin imagenes es dificil entenderlo. Tambien pasalas por el modern skill, usa fuentes que no sean genericas ni tipicas de inteligencia artificial. Haz que el sitio de decants tenga la seccion de lujo. […] Solo necesitamos 4 sitios, 2 de marca personal y dos de perfumes. Una de cada generico y 2 personalizadas». Y sobre Casa Benítez: «si, quitá casa benitez y dejá decants».

Decants, tal como quedó en el PR #10, reusa casi todas las secciones genéricas del molde de perfumerías con otra paleta: no se distingue de un sitio genérico.

## Alcance

Sabrina conserva su diseño y sus fuentes (Cormorant Garamond y Mulish, de su marca); solo recibe lo que la pasada técnica encuentre. Cobros (proyecto 5) sigue en su propia rama, que todavía tiene Casa Benítez: al juntar las ramas hay que resolver lo que dice D6.
