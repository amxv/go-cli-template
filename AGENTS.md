# AGENTS.md

Rules for coding agents working in this project. [GUIDE.md](GUIDE.md) explains how everything works and why. Read its section on whatever you're about to change.

## Commands

```bash
make check         # format, tests and vet; run before you commit
make build         # builds into dist/
make docs-check    # after changing the website
make docs-test     # after changing its deployment
```

## Code

- Keep `cmd/<cli>/` small. Commands and their tests go in `internal/app/`.
- Give every command its own `--help` text, with examples.
- Leave `internal/buildinfo` in place. Release builds write the version there.
- If you add a dependency, commit `go.sum`.
- When a command changes, update its docs page in the same change.

## Releases

- For any request to release, follow `.agents/skills/release/SKILL.md`.
- The project ships either directly or through npm. Never mix the two.
- Release files are named `<binary>_<goos>_<goarch>[.exe]`. The workflow, `scripts/postinstall.js` and the installers all rely on that, so change them together or not at all.
- Mac builds are for Apple silicon only. Don't add Intel or universal builds.
- Never print, log or commit a token or key.

## Updates (direct distribution)

- Automatic updates stay off until the user turns them on. A failed check never changes that setting and never causes repeated retries.
- Tests use a temporary home folder and a stand-in for the system scheduler. Never register real jobs.

## Mac menu bar app (only if `apps/menubar` exists)

- `apps/menubar/build.sh` puts the CLI inside the app (`Contents/Helpers/`) and signs both.
- `apps/menubar/signing/release.pem` is the public release certificate and `docs/public/install.sh` accepts only that one. Never create a new certificate, change the bundle identifier or sign releases another way. macOS would treat the update as a different app, and users would lose their permissions. If the certificate or its key is missing, stop and tell the user.
- `scripts/release-mac.sh` is the only way Mac downloads are published, in GitHub Actions and on a Mac.
- Hardened runtime is off. Turning it on needs entitlements for the microphone and similar access.
- The app isn't notarized. Never disable Gatekeeper, strip quarantine marks or promise that a browser download opens without a warning.
- Tests never touch the real Keychain or GitHub, and never register login items.

## Website

- Keep everything for the website in `docs/`, including its dependencies.
- Shared layouts, behavior and styles come from the `zuedocs` package. Keep only this project's content and settings here, instead of copying those files.
- Leave the deployment settings listed in [GUIDE.md](GUIDE.md#settings-to-leave-alone) as they are. Several look wrong but aren't.
- `make docs-check` is enough locally. GitHub Actions makes the production build.
