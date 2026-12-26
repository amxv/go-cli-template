# Go CLI Template

Make a Go command-line tool and publish it, without building the plumbing yourself. You write the tool. The template brings:

- **Releases** for macOS (Apple silicon), Linux and Windows, built by GitHub Actions when you push a tag.
- **Easy installs**, through one `curl` command from your own website or through npm.
- **Updates**, with `upgrade` and optional daily `auto-update` commands built into your tool.
- **A docs website** with a landing page, ready for Vercel.
- **A Mac menu bar app**, if you want one, signed so that updates keep the user's permissions.
- **Checks and tests** from the first commit, and clear rules for coding agents.

## Two ways to ship

Pick one when you set up the project. Switching later means starting from a fresh copy of the template.

| | Direct | npm |
| --- | --- | --- |
| Users install with | `curl -fsSL https://your-site/install.sh \| sh`, or PowerShell on Windows | `npm install -g @you/tool` |
| Users update with | `tool upgrade`, or automatic daily updates | npm |
| Can include a Mac menu bar app | Yes | No |
| You need | The website online, since it serves the installer | An npm token |

If you don't choose, you get npm.

## Start a project

The examples create a tool called `pluck`.

**You need** Go 1.26 or newer, Node.js, [Bun](https://bun.sh) for the website, and the GitHub CLI (`gh`).

### 1. Create the repository

```bash
gh repo create acme/pluck --public --template amxv/go-cli-template --clone
cd pluck
```

Keep it public. People download your tool from its GitHub Releases, which a private repository would block.

### 2. Name it

One command puts your tool's name, repository and website address everywhere they belong. For direct distribution:

```bash
make bootstrap BOOTSTRAP_ARGS='--cli-name pluck \
  --distribution direct \
  --description "A fast file picker" \
  --homepage https://pluck.example.com \
  --canonical-url https://pluck.example.com'
```

For npm:

```bash
make bootstrap BOOTSTRAP_ARGS='--cli-name pluck \
  --distribution npm \
  --npm-package @acme/pluck \
  --description "A fast file picker"'
```

| Other options | Use it when |
| --- | --- |
| `--macos-menubar` | You want a Mac menu bar app; direct distribution only |
| `--github-owner`, `--github-repo` | They can't be read from your clone |
| `--go-module` | Your Go module path isn't `github.com/<owner>/<repo>` |
| `--binary-name` | The released files need a different name from the command |
| `--license` | You want something other than Apache-2.0; needs the `license-generator` tool |

`make bootstrap BOOTSTRAP_ARGS=--help` lists them all.

It fills in the command folder, `go.mod`, build settings, the release workflow, the npm package or installers, the license and the website's name, description and links. It doesn't change this README or the docs pages. Write those for your tool.

### 3. Build your tool

Replace the small example command, `hello`, with your own. Your code goes in `internal/app/`.

```bash
make build && ./dist/pluck hello    # try it
make check                          # run this before you commit
```

### 4. Write the website

```bash
make docs-install   # once
make docs-dev       # preview it locally
make docs-check     # run this before you commit
```

The landing page already shows your tool's name, description and install command. The docs pages in `docs/src/content/docs/` are short starters. Replace them with your own.

### 5. Put it online

Create a [Vercel](https://vercel.com) project, connect it to your GitHub repository and set its **Root Directory** to `docs`. Then, once:

```bash
cd docs && vercel link --yes && cd ..
make vercel-provision
```

From then on, every push to `main` that changes `docs/` updates the site.

The second command creates a token that works only for this project and saves it in GitHub. Running it again keeps that token; `node scripts/provision-vercel.mjs --rotate` replaces it. If your Vercel login isn't allowed to create tokens, save a classic full-account token in your Mac's Keychain as `vercel bootstrap token`, or pass it as `VERCEL_BOOTSTRAP_TOKEN`. It's used only for this and never goes to GitHub.

### 6. Prepare the first release

- **npm:** save your npm token with `gh secret set NPM_TOKEN`.
- **Direct:** check that the website is online at the address from step 2.
- **Mac menu bar app:** run `make signing-provision` once, then commit and push the two files it names. Read [Signing](GUIDE.md#signing) first: this key can never be replaced.

### 7. Remove the setup files

```bash
make bootstrap-clean
make check
```

This deletes the one-time setup scripts, including `vercel-provision` and `signing-provision`, so finish steps 5 and 6 first. With a menu bar app, it stops if there is no signing certificate yet. Your code, website, release setup and the guide stay.

### 8. Release

```bash
make release-tag VERSION=0.1.0
```

The [release checklist](.agents/skills/release/SKILL.md) covers the version, release notes and checks before the tag.

## Learn more

- **[GUIDE.md](GUIDE.md)** explains how everything works: development, releases, updates, the Mac app, npm and the website. It stays with your project.
- **[AGENTS.md](AGENTS.md)** has the rules for coding agents. It stays too.
- **[scripts/README.md](scripts/README.md)** is for changing the template itself.

## License

Apache-2.0
