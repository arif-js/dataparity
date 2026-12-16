# AGENTS.md: Dataparity

<!-- agent-protocol:start -->
> **Maintainer notes.** If a `STATUS.md` file exists in this folder, read it before any change and update it before you finish. It holds private working notes and is not part of this repository: never commit it, and never copy from it into tracked files.
<!-- agent-protocol:end -->

This is the single source of agent instructions for every tool. `CLAUDE.md` and `GEMINI.md` only point here. Edit this file, never those.

## 1. What this is

Dataparity is a cross database data diff and reconciliation tool for AI agents, with a portable row hash. It compares two tables (same database or Postgres, MySQL, SQLite and DuckDB across each other) and reports added, removed and modified rows, changed columns, and where changes concentrate. Ships as a CLI, an MCP server and a typed library. npm `dataparity` (MIT), Glama and Official MCP Registry. Stage: Live. Node >= 22.16.

## 2. Source of truth docs

- `docs/design.md`: design and hashing decisions. Wins over the README on internals.
- `README.md`: user facing CLI, MCP and library behavior, and the Status section.
- `server.json`: MCP Registry metadata, version must match `package.json`.

## 3. Commands

```
npm install
npm run lint
npm run typecheck
npm test
npm run build
```

Integration tests need live databases (see `test/integration`):

```
npm run test:integration
```

Feature audit and scale benchmark:

```
npm run test:audit
npm run bench
```

## 4. Architecture map

- `src/core/`: `canonical.ts` (portable value canonicalization and row hash), `diff.ts` (diff engine), `sources.ts`, `types.ts`.
- `src/engines/`: database engines (`sql.ts`, `duckdb.ts`, `source.ts`).
- `src/history/store.ts`: saved runs and baselines.
- `src/config/config.ts`: connection and run config.
- `src/interfaces/cli/` and `src/interfaces/mcp/`: the two front ends. `src/interfaces/format.ts`: shared output formatting.
- `src/index.ts`: library entry.
- `scripts/`: `audit-features.mjs`, `bench-scale.mjs`.

## 5. Non negotiable rules

- Read only by construction: never issue writes, DDL or locks against user databases.
- Credentials never reach the model: MCP tool inputs and outputs must not include connection strings or passwords.
- The row hash must stay portable across engines. Any change to canonicalization needs tests across every engine and a version note, because it changes stored baselines.

## 6. Conventions

- Biome for lint and format. TypeScript strict.
- Unit tests in `test/unit`, engine tests in `test/integration`.

## 7. Release, deploy and store sync

- Ask the maintainer before bumping the version or publishing.
- Keep the version equal in `package.json` and `server.json`. The CLI and MCP server read it from `package.json` through `src/version.ts`, so never type a version into the code.
- Releases run from GitHub Actions on a `v*` tag (`.github/workflows/release.yml`, `mcp-registry.yml`). Do not push tags unless the maintainer asks.

## 8. Known gaps and hazards

- The README Status section lists what works today and the sharp edges. Read it before promising a feature.

## 9. Definition of done

- `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` pass. Say whether integration tests were run.
