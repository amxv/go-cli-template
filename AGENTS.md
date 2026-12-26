# AGENTS.md

Guidance for coding agents working in `go-cli-template`.

## Purpose

This repo is a generic starter for Go command-line tools. Bootstrap can choose
`--distribution npm` or `--distribution direct` (GitHub Releases, website
install scripts, native `upgrade`, and optional daily background updates).

The sample command is `mycli`. Replace it with your actual CLI name and behavior.

## Architecture

- `cmd/mycli/main.go`: process entrypoint, error handling, exits non-zero on failure.
- `internal/app/app.go`: command parser + handlers.
- `internal/app/app_test.go`: starter tests.
- `bin/mycli.js`: npm shim that invokes packaged native binary.
- `scripts/postinstall.js`: downloads release binary on install, falls back to `go build`.
- `scripts/setup.js`: initializes command, module, repository, npm, docs, and license identity.
- `project.config.json`: canonical repeated project identity fields.
- `.github/workflows/release.yml`: tag-driven release pipeline.
- `docs/`: self-contained Astro/ZueDocs workspace with its own Bun lockfile and Vercel config.

## Local commands

Use `make` targets:

- `make fmt`
- `make test`
- `make vet`
- `make lint`
- `make check`
- `make build`
- `make build-all`
- `make install-local`
- `make bootstrap BOOTSTRAP_ARGS='...'`
- `make bootstrap-clean` (run once after final identity/docs setup)

Direct commands:

- `go test ./...`
- `go vet ./...`
- `npm run lint`
- `make docs-check`
- `make docs-test` (Vercel affected-path and production-branch regression tests)

## How to customize safely

1. Run `make bootstrap` with `--distribution npm|direct` to rename the CLI command consistently.
The bootstrap script updates the command path, npm wrapper, package metadata, Go
module (`go.mod` included), Makefile, workflow, postinstall, docs identity/config,
and license metadata. It intentionally does **not** rewrite `README.md` or the
Astro/Markdown documentation pages. Write those for the new project yourself.
For `direct`, don't pass `--npm-package`. Bootstrap removes npm packaging and
replaces it with website installers + GitHub Release checksums and `upgrade`.
It also adds `auto-update on|off|status` (off by default) and background
`upgrade --automatic`. Daily checks are managed by macOS LaunchAgents,
Linux systemd user timers, or Windows Task Scheduler. They compare the latest
stable version before installing and keep the opt-in after failed checks.
After all identity/deployment settings are finalized, run `make bootstrap-clean`
to retire bootstrap scripts, tests, and one-time config. Keep app/release/install
and docs files intact.

2. Keep binary naming convention unchanged unless you also update postinstall/workflow:
- release assets: `<binary>_<goos>_<goarch>[.exe]`
- npm-installed binary path: `bin/<binary>-bin` (or `.exe` on Windows)

3. If adding dependencies, commit `go.sum` and optionally enable Go cache in workflow.

4. Keep help output expressive and command-local (`<command> --help` should explain examples).

5. Update the bundled docs site when command behavior changes:
- `docs/src/data/docs.ts` has bootstrap-generated name, description, repo URL, and
  footer identity. Customize non-identity settings such as nav, colors, and categories as needed.
- `docs/src/pages/index.astro` for landing-page product copy
- `docs/src/content/docs/*.md` for guides and command reference

6. ZueDocs consumer pattern:
- import shared layouts from `zuedocs/layouts/*`
- import shared behavior/styles from `zuedocs/docsEnhancements` and `zuedocs/styles.css`
- keep repo-specific content/config local instead of forking shared shell files
- keep all web tooling under `docs/`; Vercel should use `docs` as the Root Directory

The committed `.github/workflows/docs.yml` filters `main` pushes through
`paths: ["docs/**"]` **before any Vercel deployment is requested**. It runs
Astro check and deploys to Vercel only after a docs change. Root code and Swift
app changes create no Vercel deployment/quota entry. Keep the Vercel project's
GitHub connection and Root Directory `docs`, but preserve
`git.deploymentEnabled: false` in `docs/vercel.json`, with no `ignoreCommand`
(which cancels *after* creating a counted deployment). After linking `docs/`
to Vercel, run `make vercel-provision` **before** `make bootstrap-clean`.
It uses the existing Vercel CLI credential (with macOS Keychain fallback) to
mint a project-scoped token. GitHub stores only `VERCEL_TOKEN` as an Actions
**secret**; `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID` are Actions **variables**.
Never print or commit tokens, or provision the canonical source template.
The GitHub Docs workflow builds static Astro output in CI and deploys with
`--prebuilt`, so project-scoped tokens need not fetch broad Vercel settings.
It builds in `docs/` but stages `docs/.vercel/output` at root `.vercel/output`
and deploys from the **repository root**. The Vercel Root Directory is already
`docs`; running `vercel deploy` from `docs/` resolves the nonexistent `docs/docs`.
Agents still use `make docs-check` for local validation.
`docs/scripts/should-build.mjs` remains a tested local helper only. Check
`make docs-test` before deploying a scaffold. Do not re-enable Vercel Git
auto-deploys or introduce duplicate deployment triggers.

## Optional macOS menu bar scaffold

The Swift/AppKit app is opt-in with `--macos-menubar`, only for direct distribution. README.md explains the
layout, signing and releases. What to keep intact:

- `apps/menubar/build.sh` puts the CLI inside the app (`Contents/Helpers/`) and signs both.
- `apps/menubar/signing/release.pem` is the public release certificate and `docs/public/install.sh` pins it.
  Never create a new one, change the bundle identifier or sign releases another way: macOS would treat
  the update as a different app and users would lose their permissions.
- `scripts/release-mac.sh` is the only way Mac downloads are published, in CI and on a Mac.
- Hardened runtime is off. Turning it on needs entitlements for the microphone and similar access.
- `scripts/mac-release.test.mjs` runs the whole release and upgrade path against stand-ins for GitHub and
  the Keychain. Tests must never touch the real ones, or register login items.

Without the flag, a project has no app, no Mac release job and no app installer.

## Release contract

Release pipeline triggers on `v*` tags and expects:

- For npm mode only: `NPM_TOKEN` GitHub secret is present before first release;
  the `package.json` name is publishable and postinstall points to the repo.
- For direct mode only: release workflow produces six native binaries and
  `SHA256SUMS`, the website serves `install.sh` and `install.ps1`, and the
  `upgrade [--check]` and `auto-update on|off|status` commands are implemented.
- public GitHub visibility is the normal anonymous npm install path.

## Guardrails

- Prefer additive changes; do not break the release asset naming contract unintentionally.
- If you change release artifacts or CLI binary name, update both workflow and postinstall script in the same PR.
- Use `make docs-check` for routine Astro validation; do not run a separate docs production build locally. Vercel handles production builds.

## Changelog and Release Skill

This template includes:

- `docs/src/content/docs/changelog.md` as a placeholder changelog page for generated projects.
- `.agents/skills/release/SKILL.md` as a release checklist that updates the changelog before tagging.

When customizing the template for a real CLI, keep both files and update the
placeholder changelog manually before each release. Run the checks and docs
validation, commit and push the changelog, then push a `v*` tag. GitHub Actions
builds the release assets and publishes npm only in npm mode.
