# syntax=docker/dockerfile:1

# 1. Сборка фронтенда
FROM node:22-alpine AS frontend
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci --ignore-scripts
COPY frontend/ ./
RUN npm run build \
    && npm test

# 2. Сборка backend + встраивание собранного фронтенда в static
FROM eclipse-temurin:25-jdk AS backend
WORKDIR /app
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle ./gradle
RUN sed -i 's/\r$//' gradlew && chmod +x gradlew
RUN ./gradlew generateJwtKeys --no-daemon
COPY src ./src
COPY --from=frontend /app/frontend/dist ./src/main/resources/static
RUN ./gradlew bootJar --no-daemon \
    && find build/libs -maxdepth 1 -name '*.jar' ! -name '*-plain.jar' -exec cp {} /app/app.jar \;

# 3. Runtime
FROM eclipse-temurin:25-jre

RUN groupadd --system nonroot \
    && useradd --system --gid nonroot --create-home nonroot \
    && mkdir -p /app/data /app/uploads \
    && chown -R nonroot:nonroot /app

WORKDIR /app
COPY --chown=nonroot:nonroot --from=backend /app/app.jar ./app.jar
# SPRING_DATASOURCE_URL задаётся compose/Makefile: H2 для local, PostgreSQL для web.
ENV SPRING_PROFILES_ACTIVE=local
ENV APP_STORAGE_DIR=/app/uploads
VOLUME ["/app/data", "/app/uploads"]
EXPOSE 8080

USER nonroot

# В образе нет curl/wget, поэтому проверяем порт и HTTP-статус через bash и /dev/tcp
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD ["bash", "-c", "exec 3<>/dev/tcp/127.0.0.1/8080 && printf 'GET /actuator/health HTTP/1.0\\r\\nHost: localhost\\r\\n\\r\\n' >&3 && head -n 1 <&3 | grep -q ' 200 '"]
ENTRYPOINT ["java", "-jar", "app.jar"]
