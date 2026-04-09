# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## AIOP ThreatVision Dashboard

Enterprise cyber/AI risk operations dashboard built in `artifacts/mockup-sandbox/`.

**Access**: `/preview/AIOPDashboard` (served at root `/` by default)

### Architecture
- **Data model**: `src/data/aiop-report-data.json` — all 13 sections, 33 findings, 12 MITRE tactics, 26 techniques
- **Data access**: `src/lib/data.ts` — single swap point for future API integration
- **State**: `src/store/DashboardStore.tsx` — React Context + useReducer, fully typed
- **Types**: `src/types/index.ts` — all domain types
- **Utilities**: `src/lib/severity.ts`, `src/lib/filters.ts`

### Sections
1. Overview & Risk Scorecard (KPI strip, domain scorecards, context)
2. MITRE ATT&CK Coverage (12 tactics × 26 techniques grid)
3. Attack Path Visualization (SVG diagram, 2 scenarios)
4. Kill Chain Analysis (8 phases, time windows)
5. Findings Table (sortable, filterable, 33 findings)
6. Risk Priority Matrix (4 assets × 4 severities)
7. AI Risk Assessment (4 domains, 20 scored items)
8. Component Analysis (6 architectural components)
9. Recommendations (13 items, P0/P1/P2 tabs)
10. Compliance Mapping (6 frameworks, gap table)
11. Action Plan (CRUD tracker, export)

### Interactions
- Left nav scrollspy, global search (⌘K), finding detail modal
- Severity filters, sortable findings table, drill-down cross-section navigation
- Attack path node click → evidence drawer
- Domain scorecard → findings drill-down
- MITRE technique click → linked findings
- Action plan add/remove/edit/export

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
