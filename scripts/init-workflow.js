const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const skillRoot = path.resolve(__dirname, "..");
const args = process.argv.slice(2);

function value(name) {
  const inline = args.find((item) => item.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] : "";
}

function writeIfMissing(file, content, created, skipped) {
  if (fs.existsSync(file)) {
    skipped.push(path.relative(projectRoot, file));
    return false;
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
  created.push(path.relative(projectRoot, file));
  return true;
}

const projectRoot = path.resolve(value("--project") || "");
if (!value("--project") || !fs.existsSync(projectRoot)) {
  console.error("Usage: node scripts/init-workflow.js --project <path> [--name name] [--appid id] [--env id] [--function name]");
  process.exit(1);
}

const projectConfigPath = path.join(projectRoot, "project.config.json");
if (!fs.existsSync(projectConfigPath)) {
  console.error("Target project has no project.config.json");
  process.exit(1);
}
const projectConfig = JSON.parse(fs.readFileSync(projectConfigPath, "utf8"));
const packagePath = path.join(projectRoot, "package.json");
const packageJson = fs.existsSync(packagePath)
  ? JSON.parse(fs.readFileSync(packagePath, "utf8"))
  : {
      name: path.basename(projectRoot),
      version: "1.0.0",
      private: true,
      scripts: {}
    };

const appid = value("--appid") || projectConfig.appid || "";
if (!/^wx[a-zA-Z0-9]{16}$/.test(appid)) {
  console.error("Provide a valid --appid or configure project.config.json");
  process.exit(1);
}

const name = value("--name") || projectConfig.projectname || packageJson.name;
const env = value("--env") || "";
const functionName = value("--function") || "api";
const miniRoot = projectConfig.miniprogramRoot
  ? projectConfig.miniprogramRoot.replace(/\/$/, "")
  : "miniprogram";
const cloudRoot = projectConfig.cloudfunctionRoot
  ? projectConfig.cloudfunctionRoot.replace(/\/$/, "")
  : "cloudfunctions";
const functionPath = `${cloudRoot}/${functionName}`;
const created = [];
const skipped = [];

const manifestPath = path.join(projectRoot, "project.manifest.json");
writeIfMissing(
  manifestPath,
  `${JSON.stringify(
    {
      name,
      appId: appid,
      cloud: {
        environmentId: env,
        functionName
      },
      paths: {
        miniprogramRoot: miniRoot,
        miniprogramConfig: `${miniRoot}/config/index.js`,
        cloudFunctionRoot: functionPath,
        businessTargets: [
          `${miniRoot}/config/business.generated.js`,
          `${functionPath}/business.generated.js`
        ]
      },
      release: {
        reviewingVersion: "",
        sourceVersion: packageJson.version,
        uploadedVersion: "0.0.0",
        uploadedCommit: "",
        reviewStatus: "not_started",
        lastUploadedAt: "",
        submittedAt: ""
      },
      compliance: {
        filing: "not_started",
        certification: "not_started",
        privacyGuide: "not_started"
      },
      ai: {
        enabled: fs.existsSync(path.join(projectRoot, miniRoot, "app.json")) &&
          Boolean(JSON.parse(fs.readFileSync(path.join(projectRoot, miniRoot, "app.json"), "utf8")).agent),
        status: "not_started"
      }
    },
    null,
    2
  )}\n`,
  created,
  skipped
);

writeIfMissing(
  path.join(projectRoot, "config/business.json"),
  `${JSON.stringify({ rules: {} }, null, 2)}\n`,
  created,
  skipped
);

writeIfMissing(
  path.join(projectRoot, miniRoot, "config/index.js"),
  `const business = require("./business.generated");\n\nmodule.exports = {\n  appName: ${JSON.stringify(
    name
  )},\n  business,\n  cloud: {\n    enabled: true,\n    environmentId: ${JSON.stringify(
    env
  )},\n    functionName: ${JSON.stringify(
    functionName
  )}\n  },\n  features: {}\n};\n`,
  created,
  skipped
);

[
  "sync-business-config.js",
  "verify-project.js",
  "verify-ai-skill.js",
  "check-devtools.js",
  "release-check.js"
].forEach((file) => {
  writeIfMissing(
    path.join(projectRoot, "scripts", file),
    fs.readFileSync(path.join(skillRoot, "scripts", file), "utf8"),
    created,
    skipped
  );
});

writeIfMissing(
  path.join(projectRoot, "docs/templates/功能需求.md"),
  "# 功能需求\n\n## 用户目标\n\n## 不做范围\n\n## 前端行为\n\n## 云端规则\n\n## AI 能力\n\n## 验收场景\n\n## 风险\n",
  created,
  skipped
);
writeIfMissing(
  path.join(projectRoot, "docs/templates/上线检查单.md"),
  "# 小程序上线检查单\n\n- [ ] 云环境正确\n- [ ] 云函数已部署\n- [ ] 隐私指引已生效\n- [ ] 服务类目已通过\n- [ ] 备案已通过\n- [ ] 模拟器验证通过\n- [ ] 真机验证通过\n- [ ] 新版本已上传\n- [ ] 审核状态已记录\n- [ ] `npm run publish:check` 通过\n",
  created,
  skipped
);

writeIfMissing(
  path.join(projectRoot, ".github/workflows/verify.yml"),
  "name: Verify mini program\n\non:\n  push:\n  pull_request:\n\njobs:\n  verify:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with:\n          node-version: 22\n      - run: npm run verify:workflow\n",
  created,
  skipped
);

packageJson.version = packageJson.version || "1.0.0";
packageJson.scripts = packageJson.scripts || {};
const scripts = {
  "config:sync": "node scripts/sync-business-config.js --write",
  "config:check": "node scripts/sync-business-config.js",
  "verify:project": "node scripts/verify-project.js",
  "verify:ai": "node scripts/verify-ai-skill.js",
  "verify:workflow":
    "npm run config:check && npm run verify:project && npm run verify:ai",
  "devtools:check": "node scripts/check-devtools.js",
  preflight:
    "npm run verify:workflow && npm run devtools:check && npm run release:status",
  "release:status": "node scripts/release-check.js --target status",
  "release:check": "node scripts/release-check.js --target upload",
  "publish:check": "node scripts/release-check.js --target publish"
};
Object.entries(scripts).forEach(([key, command]) => {
  if (!packageJson.scripts[key]) packageJson.scripts[key] = command;
});
fs.writeFileSync(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`);

const agentsPath = path.join(projectRoot, "AGENTS.md");
const marker = "<!-- wechat-miniapp-workflow -->";
if (!fs.existsSync(agentsPath) || !fs.readFileSync(agentsPath, "utf8").includes(marker)) {
  fs.appendFileSync(
    agentsPath,
    `\n${marker}\n## WeChat mini-program workflow\n\n- Run \`npm run verify:workflow\` after code changes.\n- Keep shared business rules in \`config/business.json\` and run \`npm run config:sync\`.\n- Never expose direct state-changing actions to WeChat AI; use read-only APIs and page handoff.\n- Run \`npm run release:check\` before upload and \`npm run publish:check\` before publishing.\n- Keep \`project.manifest.json\` aligned with verified platform status.\n`
  );
  created.push("AGENTS.md");
}

const sync = spawnSync(
  process.execPath,
  [path.join(projectRoot, "scripts/sync-business-config.js"), "--write"],
  { cwd: projectRoot, encoding: "utf8" }
);
if (sync.status !== 0) {
  console.error(sync.stderr || sync.stdout);
  process.exit(sync.status || 1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      project: projectRoot,
      created,
      skipped,
      next: "npm run verify:workflow"
    },
    null,
    2
  )
);

