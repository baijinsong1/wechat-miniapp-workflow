const fs = require("node:fs");
const path = require("node:path");

const projectRoot = process.argv.find((item) => item.startsWith("--project="))
  ?.slice("--project=".length) || process.cwd();
const issues = [];

function readJson(file, label) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    issues.push(`${label}: ${error.message}`);
    return null;
  }
}

function check(relativePath, maxBytes) {
  const file = path.join(projectRoot, relativePath);
  if (!fs.existsSync(file)) {
    issues.push(`${relativePath}: missing`);
    return "";
  }
  if (fs.statSync(file).size > maxBytes) {
    issues.push(`${relativePath}: exceeds ${maxBytes} bytes`);
  }
  return fs.readFileSync(file, "utf8");
}

const manifest = readJson(path.join(projectRoot, "project.manifest.json"), "project.manifest.json");
if (!manifest || !manifest.ai || !manifest.ai.enabled) {
  console.log("AI Skill verification skipped (AI disabled).");
  process.exit(0);
}

const miniRootName = (manifest.paths && manifest.paths.miniprogramRoot) || "miniprogram";
const miniRoot = path.join(projectRoot, miniRootName);
const app = readJson(path.join(miniRoot, "app.json"), `${miniRootName}/app.json`);
if (!app || !app.agent || !Array.isArray(app.agent.skills)) {
  console.error("AI Skill verification failed: app.json agent.skills is missing.");
  process.exit(1);
}

if (app.agent.instruction) check(`${miniRootName}/${app.agent.instruction}`, 10000);
if (app.agent.skills.length > 30) issues.push("app.json declares more than 30 skills");

const writeActions =
  /\bcall(?:Cloud)?\s*\(\s*["'](create|join|leave|delete|remove|confirm|start|end)[A-Za-z0-9_]*["']/;
const subpackages = Array.isArray(app.subPackages) ? app.subPackages : [];

app.agent.skills.forEach((skill) => {
  if (!skill.name || !skill.description || !skill.path) {
    issues.push("app.json: each skill needs name, description and path");
    return;
  }
  const relative = String(skill.path).replace(/^\/+/, "");
  const root = `${miniRootName}/${relative}`;
  if (!subpackages.some((item) => item.independent && relative.startsWith(item.root))) {
    issues.push(`${skill.name}: not inside an independent subpackage`);
  }
  check(`${root}/SKILL.md`, 16000);
  check(`${root}/index.js`, 100000);
  const mcpSource = check(`${root}/mcp.json`, 24000);
  let apis = [];
  try {
    apis = JSON.parse(mcpSource).apis || [];
  } catch (error) {
    issues.push(`${root}/mcp.json: ${error.message}`);
  }
  const indexSource = fs.existsSync(path.join(projectRoot, root, "index.js"))
    ? fs.readFileSync(path.join(projectRoot, root, "index.js"), "utf8")
    : "";
  const names = apis.map((item) => item.name);
  const registered = [...indexSource.matchAll(/registerAPI\(\s*["']([^"']+)["']/g)]
    .map((match) => match[1]);
  if (
    names.length !== registered.length ||
    names.some((name) => !registered.includes(name))
  ) {
    issues.push(`${skill.name}: declared and registered APIs differ`);
  }
  names.forEach((name) => {
    if (!name) issues.push(`${root}/mcp.json: API without a name`);
    const source = check(`${root}/apis/${name}.js`, 100000);
    if (source && writeActions.test(source)) {
      issues.push(`${root}/apis/${name}.js: AI API directly calls a write action`);
    }
  });
});

if (issues.length) {
  console.error(`AI Skill verification failed with ${issues.length} issue(s):`);
  issues.forEach((issue) => console.error(`- ${issue}`));
  process.exit(1);
}
console.log(`AI Skill verification passed: ${app.agent.skills.length} skill(s).`);

