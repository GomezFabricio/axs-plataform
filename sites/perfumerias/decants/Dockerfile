# Build context: repository root (pnpm workspace).
# El sitio a medida de decants. Copia del Dockerfile de Casa Benítez (D18, D36; ese sitio se quitó, D1 del rediseño),
# ajustada a esta carpeta. Las fotos del fabricante
# (D35) no entran a la imagen: las manda el CMS. El material de lujo (`public/lujo/`) no está en git y se trae con `pnpm --filter @axs/decants lujo:traer <carpeta>` antes de construir la imagen.
FROM node:26.12.0-slim AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/cms/package.json apps/cms/
COPY packages/cms-client/package.json packages/cms-client/
COPY packages/secciones/package.json packages/secciones/
COPY sites/perfumerias/decants/package.json sites/perfumerias/decants/
RUN pnpm install --frozen-lockfile --filter "@axs/decants..."

FROM deps AS builder
# The home page is prerendered at build time, so the CMS must be reachable here.
ARG CMS_URL
ENV CMS_URL=${CMS_URL} \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
COPY tsconfig.base.json ./
COPY packages/cms-client packages/cms-client
COPY packages/secciones packages/secciones
COPY sites/perfumerias/decants sites/perfumerias/decants
RUN pnpm --filter @axs/decants build

FROM node:26.12.0-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /repo/sites/perfumerias/decants/.next/standalone ./
COPY --from=builder --chown=node:node /repo/sites/perfumerias/decants/.next/static ./sites/perfumerias/decants/.next/static
COPY --from=builder --chown=node:node /repo/sites/perfumerias/decants/public ./sites/perfumerias/decants/public
USER node
WORKDIR /app/sites/perfumerias/decants
EXPOSE 3000
CMD ["node", "server.js"]
