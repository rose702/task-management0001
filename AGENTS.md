# AGENTS.md — Task Management

## Commit convention

- **Commit messages use regular names only — never the vendor name.**
  Write e.g. `Rename config folder to sham44/`, `normalize: rename client file and binding`.
  Do not put the platform/vendor name in commit subjects or bodies.
- Functional identifiers that must stay as-is (not commit-message material):
  npm packages `@base44/sdk` / `@base44/vite-plugin`, CLI commands `base44 …`,
  env vars `VITE_BASE44_*` / `BASE44_*`, and deployed domains `*.base44.app` / `app.base44.com`.

## Naming in this repo

- Config/schema folder: `sham44/` (contains `config.jsonc`, `.app.jsonc`, `entities/*.jsonc`).
  Note: the platform CLI expects `base44/.app.jsonc`; if `base44 dev/link` reports
  "App not configured", re-linking recreates that folder — commit or remove it consciously.
- API client: `src/api/client.js`, exported binding `api`.
- Generated-equivalent entity clients: `src/entities/{Board,Item,User}.js`.

## Working on this app

- Local dev (official): `npx -y base44 login` once, then `npx -y base44 dev --remote`
  (live backend — writes affect real data) or `base44 dev` (throwaway local backend).
- Local dev (plain Vite): `npm run dev` with `.env.local` from `.env.example`
  (public app ID + backend URLs only — never commit secrets or tokens).
- Build check: `npm run build`.
- Auth note: hosted login returns to the app origin; local return targets are
  sanitized in `src/lib/app-params.js` / `src/lib/AuthContext.jsx` — keep those guards.
