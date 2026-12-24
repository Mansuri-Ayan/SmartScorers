# Setup Notes — SmartScorers

Initial project setup assumptions and compatibility checks (recorded before installing dependencies or writing application code):

1. **Node.js & Prisma 7 Compatibility:**
   - Windows host runs Node `v24.4.0`; WSL box (`caelevate-t3`) runs Node `26.15.1`.
   - `prisma@7.10.1` and `@prisma/client@7.10.1` declare `"engines": { "node": "^20.19 || ^22.12 || >=24.0" }`, which supports both Node 24 and Node 26.
   - Prisma is pinned to `7.10.1` (`prisma`, `@prisma/client`, `@prisma/adapter-pg`) because Prisma 8 is outside the planned target.
2. **TypeScript Version Pin:**
   - Pinned `typescript` to `5.9.3` (instead of `7.1.2`) because `typescript-eslint@8.77.0` requires `typescript >=4.8.4 <6.1.0` and `prisma@7.10.1` requires `>=5.4.0`.
3. **Package Manager (`pnpm`):**
   - `pnpm` is not yet active in the Windows shell (`corepack` `0.33.0` is present); `packageManager` is pinned to `pnpm@12.30.1`.
4. **Reverse Proxy & Hosting:**
   - Uses Caddy (`infra/Caddyfile`) for the API on `t3.micro` and Cloudflare Pages for `apps/web` (no Docker, no Nginx).
5. **Deploy Script Package Names:**
   - Workspace packages use the `@smartscorers/*` scope (`@smartscorers/api`, `@smartscorers/db`). Update `deploy.sh` `--filter` targets when wiring deployment.
6. **Code Status:**
   - Configuration/setup manifests and docs are populated; all `.ts`/`.tsx` source files remain intentionally empty until Phase 1 implementation is approved.
