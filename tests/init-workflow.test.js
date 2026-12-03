const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const skillRoot = path.resolve(__dirname, "..");

function createProject() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "wmp-workflow-"));
  fs.mkdirSync(path.join(root, "miniprogram"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "project.config.json"),
    JSON.stringify(
      {
        appid: "wx1234567890abcdef",
        projectname: "Example App",
        miniprogramRoot: "miniprogram/",
        cloudfunctionRoot: "cloudfunctions/"
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify(
      {
        name: "example-app",
        version: "1.0.0",
        private: true,
        scripts: { test: "node --test" }
      },
      null,
      2
    )
  );
  fs.writeFileSync(
    path.join(root, "miniprogram/app.json"),
    JSON.stringify({ pages: [], lazyCodeLoading: "requiredComponents" }, null, 2)
  );
  return root;
}

function initialize(root) {
  return spawnSync(
    process.execPath,
    [
      path.join(skillRoot, "scripts/init-workflow.js"),
      "--project",
      root,
      "--name",
      "Example App",
      "--appid",
      "wx1234567890abcdef",
      "--env",
      "example-env",
      "--function",
      "api"
    ],
    { cwd: skillRoot, encoding: "utf8" }
  );
}

test("initializer adds an additive workflow to an existing mini program", () => {
  const project = createProject();
  const first = initialize(project);
  assert.equal(first.status, 0, first.stderr);

  const manifest = JSON.parse(
    fs.readFileSync(path.join(project, "project.manifest.json"), "utf8")
  );
  const packageJson = JSON.parse(
    fs.readFileSync(path.join(project, "package.json"), "utf8")
  );
  assert.equal(manifest.appId, "wx1234567890abcdef");
  assert.equal(manifest.cloud.environmentId, "example-env");
  assert.equal(packageJson.scripts.test, "node --test");
  assert.ok(packageJson.scripts["verify:workflow"]);
  assert.equal(
    fs.existsSync(path.join(project, "miniprogram/config/business.generated.js")),
    true
  );
  assert.equal(
    fs.existsSync(path.join(project, "cloudfunctions/api/business.generated.js")),
    true
  );

  const verify = spawnSync(
    process.execPath,
    [path.join(project, "scripts/verify-project.js")],
    { cwd: project, encoding: "utf8" }
  );
  assert.equal(verify.status, 0, verify.stderr);

  const second = initialize(project);
  assert.equal(second.status, 0, second.stderr);
  const agents = fs.readFileSync(path.join(project, "AGENTS.md"), "utf8");
  assert.equal(
    agents.match(/<!-- wechat-miniapp-workflow -->/g).length,
    1
  );
});

