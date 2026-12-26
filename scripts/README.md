# Working on the template

For changing the template itself. `make bootstrap-clean` deletes this file from new projects.

## What's here

| File | Job |
| --- | --- |
| `setup.js`, `project.js` | `make bootstrap`: fill in the new project's identity and chosen distribution |
| `cleanup.js` | `make bootstrap-clean` |
| `postinstall.js` | Part of npm projects; stays |
| `provision-vercel.mjs` | `make vercel-provision` |
| `provision-signing.mjs` | `make signing-provision` |
| `direct-templates/` | Files that direct projects get: installers, update commands, the Mac app |

## Rules

- Setup never edits `README.md`, `GUIDE.md`, `AGENTS.md` or the docs pages. New projects write their own README and pages, and keep the guide.
- So `GUIDE.md` and `AGENTS.md` must be true for a finished project. Anything about setting one up belongs in `README.md`.
- The same goes for every other file that stays: none may name a script or target that `make bootstrap-clean` removes. The cleanup test fails when one does. Above all, a finished project must treat a missing signing certificate as a mistake to undo, never as a reason to create one.
- A project gets only what it chose. npm projects have no installers or update commands, direct projects have no npm package, and without `--macos-menubar` there is no Swift code, Mac workflow or app installer.
- The setup scripts refuse to create tokens or keys for the template repositories.
- The Go and Rust templates share these files. Change them in both: `provision-vercel.mjs`, `provision-signing.mjs`, their tests, `mac-release.test.mjs`, and in `direct-templates/menubar/` everything except `build-cli.sh` and `release-macos.yml`.
- This repository checks its website but never deploys it.

## Tests

```bash
make check                                    # everything; about a minute on a Mac
node --test scripts/setup.test.js             # setup and cleanup only
node --test scripts/mac-release.test.mjs      # the whole Mac app release, Mac only
```

The Mac release test builds real apps, but uses stand-ins for GitHub and the Keychain.
