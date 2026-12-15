# Panel por espacios

**Tipo:** feat
**Estado:** diseño aprobado (2026-12-14), sin plan; arranca al cerrar `feat/perfiles-y-permisos`
**Nivel de ceremonia:** Completo
**Estructural:** true (navegación propia del panel, filtro por espacio y un campo nuevo en `usuarios`)
**Rama:** a definir; arranca cuando cierre `feat/perfiles-y-permisos`, porque toca los mismos archivos.
**Áreas afectadas:** `apps/cms/payload.config.ts`, `apps/cms/src/app/(payload)/`, `apps/cms/src/collections/`,
`apps/cms/src/panel/` (nueva), `apps/cms/src/migrations/`, `apps/cms/tests/`

---

## Qué

El panel deja de mostrar las cosas por tipo de dato ("Collections", "Medios", "Videos") y pasa a
organizarse por **espacios**:

- **Espacio Axs**, solo para la gente de Axs: Inicio, Clientas y, bajo "Accesos", Personas,
  Perfiles y Registro de cambios.
- **Espacio de cada clienta**: Resumen, Sitio, Fotos y videos, Equipo y "Ver el sitio". Es lo
  que ve la clienta. La gente de Axs entra eligiendo la clienta y ve un aviso de en qué espacio
  está.

Además: menú lateral nuevo (selector de espacio, buscador con ⌘K, se achica a íconos, cuenta
abajo), panel en español con la marca de Axs, fotos y videos en una sola biblioteca con filtro,
perfiles como tabla de casillas, y contraseña provisoria con cambio obligatorio al ingresar.

La maqueta aprobada está en `.superpowers/sdd/maqueta-panel/index.html` (fuera de git).

## Por qué

- El panel de Payload se ve técnico y está en inglés. Lo usan clientas que no son técnicas.
- La lista de medios junta los de todas las clientas. Con tres o cuatro clientas es ilegible
  (Fabricio, 2026-12-14).
- Hoy no hay forma de que alguien que olvidó su contraseña vuelva a entrar sin que otra persona
  le elija una y se la diga, y nada obliga a cambiarla después.

## Alcance

**Entra (parte 1, después del proyecto 2):**

- Espacios, menú lateral, buscador, inicio de Axs y resumen de la clienta.
- Biblioteca única de fotos y videos por espacio.
- Equipo de la clienta y Personas de Axs, con la ficha de la persona.
- Editor de perfiles como tabla de casillas, con los reservados marcados.
- Contraseña provisoria y cambio obligatorio.
- Español y marca de Axs en todo el panel, incluido el ingreso.

**Entra (parte 2, junto con el proyecto 3):** el editor del sitio en pestañas, con vista del
sitio al costado, paletas para elegir e íconos que se eligen viéndolos. Va con el proyecto 3
porque ese proyecto rehace el contenido del sitio sobre la biblioteca de secciones: hacerlo
antes sería hacerlo dos veces.

**No entra:** recuperar la contraseña por correo (necesita el envío de correos, que llega con el
alta), modo oscuro, y la marca definitiva de Axs (el verde y la tipografía de la maqueta son
provisorios).

## Riesgos

- **Seguridad:** la contraseña provisoria y el cambio obligatorio tocan el ingreso. Van con
  tests primero y revisión independiente.
- **Aislamiento:** el filtro por espacio es solo de presentación. Si alguien lo saltea, las
  reglas de acceso del proyecto 2 siguen decidiendo qué ve. Hay que testear que así sea.
- **Payload por dentro:** reemplazar la navegación y las pantallas de inicio usa componentes
  propios de Payload que pueden cambiar entre versiones.
