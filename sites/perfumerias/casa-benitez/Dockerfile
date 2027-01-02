# Build context: repository root (pnpm workspace).
# La demo a medida de perfumerías. Copia del Dockerfile del sitio de Sabrina, ajustada a esta carpeta (D36). El material de lujo
# (`public/lujo/`) no está en git: se trae con `pnpm --filter @axs/casa-benitez lujo:traer <carpeta>` antes de construir la imagen.
FROM node:26.12.0-slim AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/cms/package.json apps/cms/
COPY packages/cms-client/package.json packages/cms-client/
COPY packages/secciones/package.json packages/secciones/
COPY sites/perfumerias/casa-benitez/package.json sites/perfumerias/casa-benitez/
RUN pnpm install --frozen-lockfile --filter "@axs/casa-benitez..."

FROM deps AS builder
# The home page is prerendered at build time, so the CMS must be reachable here.
ARG CMS_URL
ENV CMS_URL=${CMS_URL} \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
COPY tsconfig.base.json ./
COPY packages/cms-client packages/cms-client
COPY packages/secciones packages/secciones
COPY sites/perfumerias/casa-benitez sites/perfumerias/casa-benitez
RUN pnpm --filter @axs/casa-benitez build

FROM node:26.12.0-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /repo/sites/perfumerias/casa-benitez/.next/standalone ./
COPY --from=builder --chown=node:node /repo/sites/perfumerias/casa-benitez/.next/static ./sites/perfumerias/casa-benitez/.next/static
COPY --from=builder --chown=node:node /repo/sites/perfumerias/casa-benitez/public ./sites/perfumerias/casa-benitez/public
USER node
WORKDIR /app/sites/perfumerias/casa-benitez
EXPOSE 3000
CMD ["node", "server.js"]
