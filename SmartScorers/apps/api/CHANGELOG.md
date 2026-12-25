# Changelog — API (`@smartscorers/api`)

All notable changes to the backend service are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Initial project setup configuration and empty module/controller/repository layout.
- PostgreSQL (Prisma 7) and Valkey (`ioredis`) connection modules with startup retry and graceful shutdown.
- Express 5 skeleton (`app.ts`, `server.ts`, `helmet`, `cors`, `rateLimiter`, `requestId`, `requestLogger`, `validateRequest`, `errorHandler`) and `GET /health` + `GET /api/v1/health` endpoints returning live PostgreSQL and Valkey status.
- Sanitized public `/health` and `/api/v1/health` responses to return only `{ status, timestamp, services: { postgres: { ok }, valkey: { ok } } }` externally, keeping DB name/role/latencies on direct loopback only.
