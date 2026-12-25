# Changelog — Web (`@smartscorers/web`)

All notable changes to the frontend application are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added
- Initial project setup configuration and empty feature/app layout.
- Configured Tailwind CSS v4, Zod env validation (`env.ts`), Axios client (`axiosInstance.ts`), TanStack Query + `ErrorBoundary` + `Toaster` providers, and the system health status view displaying live PostgreSQL and Valkey status from `GET /api/v1/health`.
- Created the SmartScorers home landing page (`AppShell` navbar/footer, hero with interactive Weak-Area & Proctoring preview, Practice vs. Graded modes, Multi-tenant Schools section, and ₹49/₹100 launch pricing) at `/` and moved diagnostics to `/status`.
- Updated `/status` `ServiceCard` to handle sanitized public health responses cleanly when `latencyMs` / `uptimeSec` are omitted.
