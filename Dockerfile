# SPA do CRM. O estágio de build gera o dist/; o nginx só publica os arquivos.
# O EasyPanel envia as variáveis do serviço como build args. O Vite grava
# cada VITE_* no JavaScript, então elas precisam existir neste estágio.

FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY
ARG VITE_ENABLE_INSTANCE_PERMISSIONS_DB
ARG VITE_ENABLE_PIPELINE_PERMISSIONS_DB
ARG VITE_ENABLE_STAGE_PERMISSIONS_DB
ARG VITE_ADMIN_API_URL
ARG VITE_META_EMBEDDED_SIGNUP_URL
ARG VITE_N8N_WHATSAPP_ONBOARD_WEBHOOK
ARG VITE_VAPID_PUBLIC_KEY
ARG VITE_FI_API_URL
ARG VITE_FI_AGENTE_DOWNLOAD_URL
ARG VITE_SITE_URL
ARG VITE_GREETING_UPLOAD_WEBHOOK_URL
ARG VITE_IA_ATENDIMENTO_URL
ARG VITE_MCP_SERVER_URL

# ARG sem valor chega como string vazia. Várias leituras do app tratam
# "não definida" com fallback; string vazia não cai nesse caminho.
RUN <<'EOF'
set -e
for name in \
  VITE_SUPABASE_URL \
  VITE_SUPABASE_ANON_KEY \
  VITE_ENABLE_INSTANCE_PERMISSIONS_DB \
  VITE_ENABLE_PIPELINE_PERMISSIONS_DB \
  VITE_ENABLE_STAGE_PERMISSIONS_DB \
  VITE_ADMIN_API_URL \
  VITE_META_EMBEDDED_SIGNUP_URL \
  VITE_N8N_WHATSAPP_ONBOARD_WEBHOOK \
  VITE_VAPID_PUBLIC_KEY \
  VITE_FI_API_URL \
  VITE_FI_AGENTE_DOWNLOAD_URL \
  VITE_SITE_URL \
  VITE_GREETING_UPLOAD_WEBHOOK_URL \
  VITE_IA_ATENDIMENTO_URL \
  VITE_MCP_SERVER_URL
do
  eval "value=\${$name-}"
  if [ -z "$value" ]; then
    unset "$name"
  fi
done
npm run build
EOF

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
