# Build context: repository root (pnpm workspace).
# La aplicación genérica: una imagen para todos los sitios de los moldes genéricos (cada uno por su subdominio). Copia del
# Dockerfile del sitio de Sabrina, ajustada a esta carpeta (D107 del proyecto 3).
FROM node:26.12.0-slim AS base
RUN npm install -g pnpm@10.33.0
WORKDIR /repo

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/cms/package.json apps/cms/
COPY packages/cms-client/package.json packages/cms-client/
COPY packages/secciones/package.json packages/secciones/
COPY sites/genericos/package.json sites/genericos/
RUN pnpm install --frozen-lockfile --filter "@axs/genericos..."

FROM deps AS builder
# Cada sitio se dibuja al pedirlo (el slug sale del host): el build no le pide nada al CMS.
ENV NEXT_TELEMETRY_DISABLED=1 \
    NODE_ENV=production
COPY tsconfig.base.json ./
COPY packages/cms-client packages/cms-client
COPY packages/secciones packages/secciones
COPY sites/genericos sites/genericos
RUN pnpm --filter @axs/genericos build

FROM node:26.12.0-slim AS runtime
WORKDIR /app
# CMS_URL, DOMINIO_DE_SITIOS y URL_DEL_PANEL se pasan al arrancar el contenedor: el proxy lee el dominio al arrancar y el panel en
# cada pedido. El proxy inverso de adelante conserva Host y no registra /vista-previa?token= (README del expediente, «Despliegue»).
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
COPY --from=builder --chown=node:node /repo/sites/genericos/.next/standalone ./
COPY --from=builder --chown=node:node /repo/sites/genericos/.next/static ./sites/genericos/.next/static
COPY --from=builder --chown=node:node /repo/sites/genericos/public ./sites/genericos/public
USER node
WORKDIR /app/sites/genericos
EXPOSE 3000
CMD ["node", "server.js"]
