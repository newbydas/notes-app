# # Stage 1: Build the React app
# FROM node:20-alpine AS build

# WORKDIR /app

# # Copy package files and install dependencies
# COPY package*.json ./
# RUN npm install

# # Copy the rest of the source code
# COPY . .

# # Build the app (Vite will output to the /dist folder)
# RUN npm run build

# # Stage 2: Serve the static files with Nginx
# FROM nginx:stable-alpine

# # Remove default nginx static assets
# RUN rm -rf /usr/share/nginx/html/*

# # Copy static files from build stage
# COPY --from=build /app/dist /usr/share/nginx/html

# # Copy custom nginx config for SPA routing (optional but recommended)
# COPY nginx.conf /etc/nginx/conf.d/default.conf

# EXPOSE 80

# CMD ["nginx", "-g", "daemon off;"]


# # Stage 1: Build
# FROM node:18-alpine AS build
# WORKDIR /app
# COPY package*.json ./
# RUN npm install
# COPY . .
# RUN npm run build

# # Stage 2: Serve
# FROM nginx:alpine
# # We will use the main Nginx proxy to serve this, 
# # but we build it here so we can copy the /dist folder.
# COPY --from=build /app/dist /usr/share/nginx/html


# --- Stage 1: Build ---
FROM node:20-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# --- Stage 2: Production (Hardened Nginx) ---
# FROM nginx:alpine
# RUN adduser -D -u 1001 appuser
# COPY --from=build /app/dist /usr/share/nginx/html
# COPY nginx.conf /etc/nginx/conf.d/default.conf

# # Permissions for non-root
# RUN chown -R appuser:appuser /usr/share/nginx/html && \
#     chown -R appuser:appuser /var/cache/nginx && \
#     chown -R appuser:appuser /var/log/nginx && \
#     chown -R appuser:appuser /etc/nginx/conf.d && \
#     touch /var/run/nginx.pid && \
#     chown -R appuser:appuser /var/run/nginx.pid

# USER appuser
# HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
#     CMD curl -f http://localhost:8080/healthz || exit 1
# EXPOSE 8080

FROM nginx:alpine
RUN adduser -D -u 1001 appuser
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

RUN chown -R appuser:appuser /usr/share/nginx/html /var/cache/nginx /var/log/nginx /etc/nginx/conf.d && \
    touch /var/run/nginx.pid && \
    chown -R appuser:appuser /var/run/nginx.pid

RUN sed -i 's|/var/run/nginx.pid|/tmp/nginx.pid|g' /etc/nginx/nginx.conf

USER appuser
EXPOSE 8080