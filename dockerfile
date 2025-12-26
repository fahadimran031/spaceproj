#stage 1: Build Frontend
# ================= FRONTEND BUILD =================
FROM node:22-alpine AS frontend-build

WORKDIR /app/frontend

# Copy ONLY lockfiles first
COPY spaceproj/package.json spaceproj/package-lock.json ./

# Clean, deterministic install
RUN npm ci

# 🔑 FORCE esbuild native binary rebuild (this fixes your error)
RUN npm rebuild esbuild

# Copy rest of frontend
COPY spaceproj/ .

# Build
RUN npm run build

#stage 2: Build Backend
FROM maven:3.9.6-eclipse-temurin-21 AS backend-build

WORKDIR /app/backend

COPY ./myproject/pom.xml ./
COPY ./myproject/src/ ./src/

COPY --from=frontend-build /app/frontend/dist /app/backend/src/main/resources/static

RUN mvn clean package -DskipTests
#stage 3 : Create final image

FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Copy built JAR
COPY --from=backend-build /app/backend/target/*.jar ./app.jar

# Expose Spring Boot port
EXPOSE 7860

# JVM tuning + env support
ENTRYPOINT ["java", "-jar", "app.jar"]
