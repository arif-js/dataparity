---
name: release-mcp-package
description: >-
  Standard release, CI, npm OIDC Trusted Publishing, GitHub Release, Official MCP Registry,
  and Glama workflow for all npm MCP servers and agent CLI packages in LIVE/mcp-cli/
  (open-sdr, dataparity, cite-path, agentsensor-mcp, agenttrial). Use whenever bumping a
  version, preparing or cutting a release, publishing to npm or the Official MCP Registry,
  updating release/CI workflows, or debugging a failed release.
---

# Release & Pipeline Runbook (`LIVE/mcp-cli/`)

All 5 packages in `LIVE/mcp-cli/` share one standardized, zero-secret GitHub Actions pipeline:
**Git tag `vX.Y.Z`** → **Verify & build** → **npm OIDC Trusted Publish (`--provenance`)** → **GitHub Release** → **Official MCP Registry (`github-oidc`)** *(for the 4 MCP repos)* → **Glama manual release** *(Auto-Release is off)*.

## Non-Negotiable Rules

1. **Always ask Arif first** before bumping a version, creating a tag, publishing to npm / MCP Registry, or pushing to GitHub.
2. **Never run `npm publish` locally.** Releases publish from GitHub Actions via npm OIDC Trusted Publishing (`node-version: '24'`, `npm@^11.5.1`, `--provenance --access public`) with zero stored `NPM_TOKEN`.
3. **Never rename the release workflow filename.** npm Trusted Publisher is bound to the exact filename configured on npmjs.com:
   - `open-sdr`, `dataparity`, `cite-path`, `agenttrial` → `.github/workflows/release.yml`
   - `agentsensor-mcp` → `.github/workflows/publish.yml`
4. **Never add `.smithery.mcpb` bundles.** Smithery is not used; build only the standard Claude Desktop `.mcpb` bundle where applicable (`open-sdr`, `cite-path`).
5. **Keep CI actions on Node 24-native versions** (`actions/checkout@v7`, `actions/setup-node@v7`) and keep `mcp-publisher validate` + metadata sync checks in `ci.yml` on all MCP repos.

---

## Package Map & Version Files to Sync

Every file listed for a repo **must** carry the exact same `X.Y.Z` version before tagging `vX.Y.Z`:

| Repo | npm Package | Release Workflow | MCP Registry (`mcp-registry.yml`) | Files That Must Match `X.Y.Z` |
| :--- | :--- | :--- | :--- | :--- |
| `open-sdr` | `opensdr-mcp` | `release.yml` | Yes (`io.github.arif-js/opensdr-mcp`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`), `mcpb/manifest.json` |
| `dataparity` | `dataparity` | `release.yml` | Yes (`io.github.arif-js/dataparity`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`), `src/interfaces/mcp/server.ts`, `src/interfaces/cli/index.ts` |
| `cite-path` | `citepath` | `release.yml` | Yes (`io.github.arif-js/citepath`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`) |
| `agentsensor-mcp` | `agentsensor-mcp` | `publish.yml` | Yes (`io.github.arif-js/agentsensor`) | `package.json`, `package-lock.json`, `server.json` (`version` & `packages[0].version`) |
| `agenttrial` | `agenttrial` | `release.yml` | N/A *(CLI only)* | `package.json`, `package-lock.json` |

*(For MCP repos, also confirm `package.json` `mcpName` == `server.json` `name` and `package.json` `name` == `server.json` `packages[0].identifier`.)*

---

## Step-by-Step Release Procedure

### 1. Pre-flight (before bumping)
- Confirm a clean working tree on `main` (`git status`, `git pull --ff-only`).
- Ask Arif to confirm the target semver bump (`patch`, `minor`, or `major`).
- Run the repo's full local verification suite:
  - `open-sdr`: `npm run lint && npm run typecheck && npm test && npm run build && npm run check:pack && npm run build:mcpb`
  - `dataparity`: `npm run lint && npm run typecheck && npm test && npm run build`
  - `cite-path`: `npm run lint && npm run typecheck && npm test && npm run build && npm run test:e2e && npm run eval:fixtures && npm audit --omit=dev --audit-level=high`
  - `agentsensor-mcp`: `npm run lint && npm run typecheck && npm run build && npm test`
  - `agenttrial`: `npm run build && npm test && npm run demo`

### 2. Bump & Sync Versions
1. Bump `package.json` + `package-lock.json`:
   ```bash
   npm version X.Y.Z --no-git-tag-version
   ```
2. Update every other version file listed in the **Package Map** table above (`server.json` both fields, `mcpb/manifest.json`, `dataparity` CLI/MCP constants).
3. Update `CHANGELOG.md` if the repo maintains one (e.g. `open-sdr` reads `## [X.Y.Z]` from `CHANGELOG.md` for release notes).
4. Re-run the repo's local verification suite. For the 4 MCP repos, also validate `server.json`:
   ```bash
   mcp-publisher validate
   ```

### 3. Commit, Tag & Push (only after Arif approves)
```bash
git add -A
git commit -m "chore: release vX.Y.Z"
git tag vX.Y.Z
git push origin main --tags
```

### 4. Verify the Automated Pipeline
Watch the GitHub Actions run triggered by `vX.Y.Z` (`gh run list --limit 3`):
1. **Version sync check** passes (`tag == package.json == server.json`).
2. **Build & tests** pass.
3. **npm OIDC Trusted Publish** succeeds (idempotent — skips if `X.Y.Z` is already on npm).
4. **GitHub Release** `vX.Y.Z` is created/updated (with `.tgz`, `.mcpb`, `SHA256SUMS` where configured).
5. **MCP Registry job** (`mcp-registry.yml`) waits for npm CDN propagation and publishes `server.json` via GitHub OIDC.
6. Confirm live:
   - `npm view <pkg> version` returns `X.Y.Z`
   - For MCP repos: `curl -s "https://registry.modelcontextprotocol.io/v0/servers?search=arif-js"` includes the server
   - **Glama** does not sync on its own anymore. Do step 4b.

### 4b. Release on Glama (manual, only after npm)
Auto-Release is turned **off** on every Glama server (AgentSensor, OpenSDR, dataparity, Citepath) since Dec 16, 2026. Seekpack was submitted on Dec 23, 2026 and needs Glama's approval before its first release; keep Auto-Release off there too. With it on, Glama made its own `0.1.4` of agentsensor from old code that npm never had. Glama version numbers can't be deleted or reused.
1. Only start when `npm view <pkg> version` already shows `X.Y.Z` and the GitHub Release `vX.Y.Z` exists.
2. Open `https://glama.ai/mcp/servers/arif-js/<server>/admin/dockerfile`.
3. Set **Pinned commit SHA** to the full commit of tag `vX.Y.Z` (`git rev-parse vX.Y.Z^{commit}`).
   Also read **Build steps**. If a step installs a fixed npm version (Citepath uses `npm install -g citepath@X.Y.Z`), change it to the new version, or Glama ships the old code under the new number.
4. Press **Build** once. Do not press it again while a build is running.
5. When the test shows Success, open it and check the log shows `serverInfo` version `X.Y.Z`.
6. Press **Make Release**, set Version to `X.Y.Z`, and publish. If Glama says the image is not in the registry yet, wait a few minutes and try again.
7. Check `/admin/releases` shows `X.Y.Z` as Latest.

Never turn Auto-Release back on, never use Build & Release without a matching npm version, and never make a Glama release with a version npm doesn't have.

### 5. Post-Release Docs Sync
- Update the package's version row in `Web & Others/STATUS.md` and `Web & Others/AGENTS.md`.
- Add a session log entry to the project's `STATUS.md`.

---

## Troubleshooting & Recovery

- **`mcp-registry` failed after npm publish succeeded** (e.g. `server.json` schema error or npm CDN timeout):
  - Do **not** bump npm again if the published npm tarball already contains the matching `mcpName`.
  - Fix `server.json` on `main`, push, and re-run only the registry job:
    ```bash
    gh workflow run mcp-registry.yml --ref main
    ```
- **`mcp-registry` rejected because `mcpName` was missing on npm**:
  - Ensure `"mcpName": "io.github.arif-js/<repo>"` is in `package.json`, bump a patch version, and cut a new `vX.Y.Z` tag.
- **First-time npm OIDC failure on a package** (e.g. `agenttrial`):
  - Confirm Trusted Publisher is configured on `npmjs.com → <package> → Settings → Trusted Publisher → GitHub Actions` with exact owner `arif-js`, repo name, and workflow filename (`release.yml` or `publish.yml`).
- **`cite-path` CI failed on `Dependency audit`**:
  - Run `npm audit fix`, verify `npm audit --omit=dev --audit-level=high` exits `0`, re-run tests/e2e/evals, and commit `package-lock.json`.
