# Guide

How a project made from the Go CLI template is built, released and deployed. `<cli>` stands for your tool's name. Projects ship either directly or through npm, so skip the parts for the other way.

- [Development](#development)
- [Releases](#releases)
- [Direct distribution](#direct-distribution)
- [Mac menu bar app](#mac-menu-bar-app)
- [npm](#npm)
- [Website](#website)
- [GitHub secrets](#github-secrets)

## Development

### Commands

| Command | What it does |
| --- | --- |
| `make check` | Formats the code and runs the tests and `go vet`; npm projects also check the Node scripts |
| `make fmt`, `make test`, `make vet` | The same steps one at a time |
| `make build` | Builds `dist/<cli>` for this computer |
| `make build-all` | Builds for every platform |
| `make install-local` | Builds and copies the tool to `~/.local/bin` |
| `make clean` | Deletes `dist/` |
| `make docs-install`, `make docs-dev` | Set up the website, preview it locally |
| `make docs-check`, `make docs-test` | Check the website, check its deployment rules |

### Where things are

```text
cmd/<cli>/                   Entry point
internal/app/                Commands and their tests
internal/buildinfo/          The version shown by --version
go.mod                       Go module
Makefile                     Commands for development, the website and releases
docs/                        The website and, for direct distribution, the installers
apps/menubar/                Mac menu bar app, if the project has one
package.json, bin/           npm projects only
.github/workflows/           Releases and website deployment
.agents/skills/release/      Release checklist
```

### Adding a command

Add it to `internal/app/app.go`, with a test in `app_test.go`. Give each command its own help text, with an example. Split commands into their own files as the tool grows, and keep `cmd/<cli>/` small.

The version comes from `internal/buildinfo`. Release builds fill it in from the tag. Local builds use the version in `package.json`, or `dev` in direct projects.

## Releases

Follow the [release checklist](.agents/skills/release/SKILL.md) to make one. This is what happens when you push the tag:

1. GitHub Actions runs the tests and builds the tool for every platform.
2. It creates the GitHub Release with the downloads and their checksums.
3. For npm projects, it then publishes the npm package.
4. For projects with a Mac menu bar app, a separate workflow adds [the Mac download](#releasing-it).

| Platform | Built for |
| --- | --- |
| macOS | Apple silicon |
| Linux | ARM64 and x64 |
| Windows | ARM64 and x64 |

Downloads are named `<cli>_<system>_<processor>`, for example `<cli>_linux_amd64` or `<cli>_windows_arm64.exe`. The npm package and the installers look for exactly these names, so changing them means changing all three together.

Intel Macs aren't supported. The installers say so and stop.

The repository has to be public for normal installs. A private one blocks the downloads for anyone who isn't signed in.

## Direct distribution

### Installing

The website serves two install scripts, `docs/public/install.sh` and `docs/public/install.ps1`:

```bash
curl -fsSL https://your-site/install.sh | sh
```

On Windows, people use the PowerShell script at `https://your-site/install.ps1`.

The scripts download the right program from GitHub Releases and check it against `SHA256SUMS` before they replace anything. Because `upgrade` uses the same scripts, the website has to be online for updates too.

### Updating

```bash
<cli> upgrade --check      # is there a new version?
<cli> upgrade              # install it
<cli> auto-update on       # check every day and install new versions
<cli> auto-update status
<cli> auto-update off
```

Automatic updates are **off until the user turns them on**. Then:

- The system runs the check, so the tool doesn't have to be open: launchd on macOS, a systemd user timer on Linux, Task Scheduler on Windows.
- It checks at most once every 24 hours, looks only at stable releases, and skips a version that's already installed.
- The setting survives restarts and failed checks. After a failed check, for example offline, the next one runs a day later.

Two things to know:

- Linux needs a working systemd user session for the daily check.
- If your tool runs a background service, add your own check that it's safe to replace the program while that service is running.

## Mac menu bar app

Only in projects set up with `--macos-menubar`. `apps/menubar/` holds a small native Swift app. Its menu has **Check for Updates**, **Automatic Updates (Daily)**, **Launch Menu Bar at Login**, **Open Documentation** and **Quit**. The update items run your tool's own commands, so the app and the command always share one setting.

### Where it installs

The app goes in `~/Applications` with your tool inside it, and `~/.local/bin/<cli>` links to that copy. The two are always the same version and update together. An app that was open is reopened after an update. Linux and Windows users get just the command.

Scripts can turn opening at login on or off too:

```bash
~/Applications/<App>.app/Contents/MacOS/<cli>-menubar --launch-at-login on    # or off, or status
```

### Signing

macOS remembers permissions, such as microphone access, by the app's signature. Without a certificate, the signature changes with every build, and macOS can ask for every permission again after an update. So each project has one certificate that never changes. It was created once, when the project was set up:

- **The public certificate** is in `apps/menubar/signing/release.pem`, and `install.sh` accepts only apps signed with it. Both files are committed, and the website has to serve the new `install.sh` before the first release.
- **The private key** is the `MACOS_SIGNING_KEY_BASE64` GitHub Actions secret. A copy is in the login Keychain of the Mac that created it, as `<owner>/<repo> release signing key`. It's never printed or committed.

**Never lose or replace either of them.** Installed apps would refuse your updates, and users would have to allow every permission again.

If the certificate, the key or the `certificate` line in `install.sh` is missing, something went wrong. Don't create a new one, and don't release until the original is back:

- Restore `release.pem` and `install.sh` from Git history.
- Restore the GitHub secret on the Mac that has the key. This doesn't show it:

```bash
security find-generic-password -s "<owner>/<repo> release signing key" -w | gh secret set MACOS_SIGNING_KEY_BASE64
```

To try the app locally, run `make menubar-build VERSION=0.1.0`. It needs Xcode 27.3 or its command line tools (Swift 6.4.4), and compiles in Swift 6 mode. Those builds aren't signed with the certificate, so don't share them.

### Releasing it

The release tag also starts `release-macos.yml`. It builds with the Xcode version named there, and adds `<cli>_darwin_arm64.tar.gz` and its `.sha256` checksum. It runs on its own, so Linux and Windows never wait for a Mac. Until the Mac download is out, Mac users stay on the version they have.

GitHub sometimes has no Mac available. Then publish the same tag from your own Mac:

```bash
make release-mac VERSION=0.2.0
```

It uses the same script and the key from your Keychain, stops the waiting GitHub run, and never replaces a download that's already published.

### Apple's warnings

The certificate is your own, not Apple's, so the app is **not notarized**. Files downloaded by `curl` and unpacked by `tar` don't get the mark that triggers macOS's usual warning, so installing with the command normally works without one. An app downloaded in a browser may still be blocked. Never turn off macOS's protection or remove that mark to get around it.

## npm

The npm package is small: `package.json`, a JavaScript file in `bin/` that starts your program, and `scripts/postinstall.js`. When someone installs it, `postinstall.js` downloads the program for their platform from GitHub Releases. If that fails, it tries to build it on their computer, which works only if they have Go.

It finds the downloads through the name and repository in `package.json`, so keep those correct.

Releases need the `NPM_TOKEN` GitHub secret. Create an automation or granular token on npm and save it with `gh secret set NPM_TOKEN`. For the first release it needs write access to your whole scope, because the package doesn't exist yet. Check that the name is free before you tag.

## Website

An [Astro](https://astro.build) site built with [ZueDocs](https://www.npmjs.com/package/zuedocs). Everything it needs is in `docs/`, separate from the tool, with its own dependencies.

| File | What it's for |
| --- | --- |
| `docs/src/content/docs/*.md` | The docs pages |
| `docs/src/pages/index.astro` | The landing page |
| `docs/src/pages/docs/index.astro` | The docs overview |
| `docs/src/data/docs.ts` | Name, description, install command, links, navigation, categories and colors |
| `docs/public/` | Files served as they are, such as the installers |
| `docs/vercel.json` | Deployment settings |

Each docs page needs a `category` that's listed in `docs/src/data/docs.ts`. `make docs-check` is enough before you commit. You don't need a production build on your computer.

### Deployments

`.github/workflows/docs.yml` runs only when something in `docs/` changes:

- **On a pull request** it checks the site and doesn't deploy.
- **On `main`** it checks the site, builds it in GitHub Actions and sends the finished files to Vercel.
- You can also start it by hand from the Actions tab to deploy again.

Changes to Go code, release files or the Mac app never create a Vercel deployment, so they don't use up your Vercel quota.

### Settings to leave alone

| Setting | Why |
| --- | --- |
| Vercel stays connected to GitHub, with Root Directory `docs` | The deployment relies on it. New Vercel projects start with the repository root instead |
| `git.deploymentEnabled: false` in `docs/vercel.json` | Otherwise Vercel also deploys on every push |
| No `ignoreCommand` in `docs/vercel.json` | It cancels a deployment after creating it, and that still counts toward your quota |
| The workflow builds in `docs/` but deploys from the repository root | Vercel adds `docs` itself, so deploying from there would look for `docs/docs` |
| It sends finished files with `vercel deploy --prebuilt` | The project's limited token may not be allowed to read the settings a normal deployment needs |

`make docs-test` checks these rules. `docs/scripts/should-build.mjs` is only a helper for that test. Don't set it as Vercel's Ignored Build Step.

If Vercel asks for build settings, use the framework `astro`, the install command `bun install --frozen-lockfile`, the build command `bun run build` and the output folder `dist`.

### Your own domain

```bash
vercel domains add <subdomain.example.com> <project> --scope <team>
vercel domains verify <subdomain.example.com> --project <project> --scope <team> --json
```

Create the exact DNS record listed under `recommended.records`, then verify again. On Cloudflare, turn proxying off for it. `vercel domains inspect` can describe the parent domain instead, so don't take the record from there.

### The deployment token

The website is deployed with a Vercel token that works only for this project. It's the `VERCEL_TOKEN` GitHub secret. The two Vercel IDs are GitHub variables. The token is never printed or committed.

- **To replace the token,** create one for the project in your Vercel account settings and save it with `gh secret set VERCEL_TOKEN`. Then revoke the old one in Vercel, because changing the GitHub secret doesn't do that.
- **If an ID is missing,** run `vercel link` in `docs/`. It writes both to `docs/.vercel/project.json`. Save them with `gh variable set`.

## GitHub secrets

| Name | Kind | Needed for |
| --- | --- | --- |
| `NPM_TOKEN` | Secret | npm projects |
| `VERCEL_TOKEN` | Secret | The website |
| `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID` | Variables | The website |
| `MACOS_SIGNING_KEY_BASE64` | Secret | The Mac menu bar app; never replace it |
