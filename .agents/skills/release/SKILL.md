---
name: release
description: Prepare a Go CLI changelog and push a tag for the GitHub Actions release workflow.
allowed-tools: Bash, Read, Write, Edit
---

# Release this Go CLI

Use this skill when cutting a release. The release is intentionally controlled by the repository:
edit the changelog, commit it, and push a `v*` tag. GitHub Actions builds the
native binaries and creates a GitHub Release. npm publishing is included **only**
if the project bootstrapped with `--distribution npm`.

## Preconditions

- You are on `main` and synced with `origin/main`.
- The working tree is clean except intentional release edits.
- In npm mode only, the package name in `package.json` is publishable and
  the `NPM_TOKEN` GitHub secret is configured.
- In direct mode, `docs/public/install.sh`, `install.ps1`, and the `upgrade`
  and `auto-update on|off|status` commands exist, and the release workflow
  generates `SHA256SUMS`.
- The release workflow exists at `.github/workflows/release.yml`.

## Optional macOS menu bar artifacts

Projects with `apps/menubar` publish their Mac app from `.github/workflows/release-macos.yml`, which waits for
the GitHub Release and then runs `scripts/release-mac.sh`. Before every release, check that
`apps/menubar/signing/release.pem` is committed and that `docs/public/install.sh` has a `certificate` value.

**If either is missing, stop and tell the user: something is wrong.** The project got its certificate when it was
set up. Never create another one, because everyone who has the app would stop getting updates. "Signing" in
`GUIDE.md` says how to restore it.

**If no Mac runner has started about 10 minutes after the release appeared**, tell the user and offer to publish
from their Mac. When they agree, run this on the Mac that has the signing key:

```bash
make release-mac VERSION=${VERSION}
```

It builds the pushed tag, signs it with the same key, tests the installer, stops the waiting run and publishes.
Never build a Mac download by hand, replace a published one, or create a new certificate.

Afterwards the release must have `<cli>_darwin_arm64.tar.gz` and its `.sha256`.
Without `apps/menubar`, expect none of this.

## Changelog first

Before tagging, manually update `docs/src/content/docs/changelog.md`:

- prepend a section for the exact version being released
- keep the newest version at the top
- summarize code and product changes since the previous version tag
- rewrite technical commit subjects into clear release notes
- omit docs-site-only changes such as styling, layout, and navigation changes
- if the release contains only tag/version plumbing, write: `Maintenance release. No direct code behavior changes beyond release preparation.`

Do not use a script or release target to generate the changelog. The release
notes are part of the normal project work and should be reviewed with the
other changes.

## Validate and tag

Run the checks from the repository root. Astro's check is sufficient for local
documentation validation; the deployment platform performs the production build:

```bash
make check
make docs-check
```

Commit and push the changelog, then push the tag:

```bash
git add docs/src/content/docs/changelog.md
git commit -m "docs: update changelog for v${VERSION}"
git push origin HEAD
make release-tag VERSION=${VERSION}
```

`make release-tag` only creates and pushes `v${VERSION}`. Use the equivalent
Git commands when you need different tag or remote control.

## Verify

```bash
gh run list --limit 5 --json databaseId,displayTitle,headBranch,headSha,status,conclusion,url,workflowName
gh run watch <run-id>
gh release view "v${VERSION}" --json tagName,name,url,assets
npm view "$(node -p "require('./package.json').name")" version
```

Run the final `npm view` command **only** for npm distribution. For direct
distribution, verify the GitHub Release has five native binaries and `SHA256SUMS`,
the website serves both installers, and `<cli> upgrade --check` works without
modifying the installed CLI. Verify the CLI's opt-in daily auto-update controls
in a sandbox before publication, without registering a real scheduler on the
maintainer's machine.

Report the tag, workflow URL, release URL, asset names, and the chosen
distribution path (npm package/version or direct installer verification).
The template does not sync local keychains, validate release secrets,
or orchestrate the workflow from a local `ship` command.
