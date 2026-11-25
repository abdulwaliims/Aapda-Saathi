# Aapda Saathi

A multilingual disaster-preparedness companion helping families in Pakistan prepare for floods and earthquakes.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (managed port 8080, bound to `0.0.0.0`)
- `pnpm --filter @workspace/aapda-saathi-web run dev` — primary browser preview; managed workflow supplies the port and base path
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- AI plan service requires the Replit-managed OpenAI integration. Do not expose its server credentials in the browser.
- No database is used for Aapda Saathi.

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/aapda-saathi-web/` — primary Vite/React browser app at `/`
- `artifacts/aapda-saathi/` — original mobile code retained separately at `/native`; not the active preview
- `artifacts/api-server/src/routes/family-plan.ts` — stateless personalised plan generation
- `lib/api-spec/openapi.yaml` — source of truth for the plan API; regenerate clients after changes

## Architecture decisions

- Keep plans and checkbox progress on the user's device, without accounts or server-side persistence. **Why:** the user explicitly requested no login or database yet.
- Treat seven-day rainfall totals as a preparation heuristic, never as an official flood prediction or guarantee of safety. **Why:** river flows, drainage, terrain and upstream conditions are not captured by local rainfall alone.
- The primary product must be standard Vite/React, not Expo or React Native. **Why:** the user explicitly requested a browser app after private preview blocked the mobile build. Keep browser routing at `/`.
- Family adults, children and elderly counts are separate age groups; disability can overlap them. **Why:** adding accessibility needs must not double-count household members.

## Product

- English, Urdu and Pashto, defaulting to Urdu with right-to-left reading.
- District-based seven-day Open-Meteo rainfall forecasts.
- AI family emergency checklists, offline saved plans, and printable family cards.
- Immediate flood and earthquake steps and tap-to-call emergency numbers.

## User preferences

- Calm, trustworthy blue and white; red reserved for emergencies.
- Large tap targets and readable Noto Naskh Arabic for Urdu and Pashto.
- No login or database in the initial product scope.
- Do not use Expo or React Native for the browser app.
- Keep the original mobile artifact development-only, without production build/run commands. Publishing must start only the browser app and its API, not the retained Expo server.

## Gotchas

- Never log family profiles, prompts or generated plan text.
- A saved plan keeps its original language; changing interface language must not imply it was translated.
- Offline saved guidance remains usable; fresh forecasts and new AI plans require internet.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
