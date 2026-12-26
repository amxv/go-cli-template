const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");

const root = path.resolve(__dirname, "..");
const identity = JSON.parse(fs.readFileSync(path.join(root, "project.config.json"), "utf8"));
const templateOnly = identity.githubRepo === "go-cli-template" && identity.cliName === "mycli";

test("menu bar flag cannot accompany npm", { skip: !templateOnly }, (t) => {
  const fixture = fs.mkdtempSync(path.join(os.tmpdir(), "go-menubar-invalid-"));
  t.after(() => fs.rmSync(fixture, { recursive: true, force: true }));
  fs.cpSync(root, fixture, {
    recursive: true,
    filter(file) {
      return !path.relative(root, file).split(path.sep).some((part) =>
        [".git", "node_modules", ".astro", "dist", ".DS_Store"].includes(part)
      );
    }
  });
  const result = spawnSync(process.execPath, ["scripts/setup.js", "--macos-menubar"], {
    cwd: fixture, encoding: "utf8"
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /--macos-menubar.*distribution direct/);
  assert.equal(fs.existsSync(path.join(fixture, "apps/menubar")), false);
});
