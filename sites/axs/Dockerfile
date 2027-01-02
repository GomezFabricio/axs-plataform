# Build context: repository root (pnpm workspace).
# La vidriera de Axs y el alta (`@axs/sitio-axs`). Copia del Dockerfile de decants (`sites/perfumerias/decants/Dockerfile`), sin el
# material de lujo (`public/lujo/`, fuera de git), que este sitio no tiene, ni la carpeta `public/`, que tampoco tiene (tarea 12, D109).
# El build necesita el CMS (D47, sección 16 del diseño): las páginas de la vidriera se arman al construir con el contenido publicado del
# cliente `sitio-de-axs`, los precios y las opciones del alta, así que el CMS tiene que responder en URL_DEL_CMS durante el build.
FROM node:26.12.0-slim AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/cms/package.json apps/cms/
COPY packages/cms-client/package.json packages/cms-client/
COPY packages/secciones/package.json packages/secciones/
COPY sites/axs/package.json sites/axs/
RUN pnpm install --frozen-lockfile --filter "@axs/sitio-axs..."

FROM deps AS builder
# The CMS must be reachable here (see above). URL_DEL_CMS is the server-side address (it may be internal); NEXT_PUBLIC_URL_DEL_CMS is the
# public one, inlined into the browser bundle and used for the image patterns, so it is fixed at build time. URL_DEL_SITIO_DE_AXS and
# INDEXAR_SITIO_DE_AXS decide the canonicals and the noindex of the pages prerendered here: pass the same values the runtime gets.
ARG URL_DEL_CMS
ARG NEXT_PUBLIC_URL_DEL_CMS
ARG URL_DEL_SITIO_DE_AXS
ARG INDEXAR_SITIO_DE_AXS
ENV URL_DEL_CMS=${URL_DEL_CMS} \
    NEXT_PUBLIC_URL_DEL_CMS=${NEXT_PUBLIC_URL_DEL_CMS} \
    URL_DEL_SITIO_DE_AXS=${URL_DEL_SITIO_DE_AXS} \
    INDEXAR_SITIO_DE_AXS=${INDEXAR_SITIO_DE_AXS} \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
COPY tsconfig.base.json ./
COPY packages/cms-client packages/cms-client
COPY packages/secciones packages/secciones
# `next build` checks the types of the site's tests too, and one of them reads the list of screenshots of the CMS seed (D86): a file with
# no imports, so Payload does not come along.
COPY apps/cms/src/seed/capturasDelSitioDeAxs.ts apps/cms/src/seed/
COPY sites/axs sites/axs
RUN pnpm --filter @axs/sitio-axs build

FROM node:26.12.0-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /repo/sites/axs/.next/standalone ./
COPY --from=builder --chown=node:node /repo/sites/axs/.next/static ./sites/axs/.next/static
USER node
WORKDIR /app/sites/axs
EXPOSE 3000
CMD ["node", "server.js"]
