const fs = require("node:fs");
const path = require("node:path");

const projectRoot = process.argv.find((item) => item.startsWith("--project="))
  ?.slice("--project=".length) || process.cwd();
const issues = [];
const allowed = new Set([
  "not_started",
  "unknown",
  "draft",
  "reviewing",
  "approved",
  "rejected",
  "configured"
]);

function readJson(relativePath) {
  const file = path.join(projectRoot, relativePath);
  if (!fs.existsSync(file)) {
    issues.push(`${relativePath}: missing`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    issues.push(`${relativePath}: ${error.message}`);
    return null;
  }
}

const manifest = readJson("project.manifest.json");
const projectConfig = readJson("project.config.json");
const packageJson = readJson("package.json");
const business = readJson("config/business.json");

if (manifest && projectConfig && projectConfig.appid !== manifest.appId) {
  issues.push("project.config.json appid does not match project.manifest.json");
}
if (manifest && !/^wx[a-zA-Z0-9]{16}$/.test(manifest.appId || "")) {
  issues.push("project.manifest.json: invalid appId");
}
if (manifest && packageJson && manifest.release.sourceVersion !== packageJson.version) {
  issues.push("package.json version does not match release.sourceVersion");
}
if (manifest && !manifest.cloud.environmentId) {
  issues.push("project.manifest.json: cloud.environmentId is empty");
}
if (manifest && !manifest.cloud.functionName) {
  issues.push("project.manifest.json: cloud.functionName is empty");
}
if (manifest && manifest.paths) {
  const configFile = path.join(
    projectRoot,
    manifest.paths.miniprogramConfig || "miniprogram/config/index.js"
  );
  if (!fs.existsSync(configFile)) {
    issues.push(`${manifest.paths.miniprogramConfig || "miniprogram/config/index.js"}: missing`);
  } else {
    const source = fs.readFileSync(configFile, "utf8");
    if (manifest.cloud.environmentId && !source.includes(manifest.cloud.environmentId)) {
      issues.push("Mini program config does not contain the manifest cloud environment");
    }
    if (manifest.cloud.functionName && !source.includes(manifest.cloud.functionName)) {
      issues.push("Mini program config does not contain the manifest cloud function");
    }
  }
  (manifest.paths.businessTargets || []).forEach((relativePath) => {
    if (!fs.existsSync(path.join(projectRoot, relativePath))) {
      issues.push(`${relativePath}: generated business config is missing`);
    }
  });
}
if (manifest) {
  if (!allowed.has(manifest.release.reviewStatus)) {
    issues.push("project.manifest.json: invalid release.reviewStatus");
  }
  ["filing", "certification", "privacyGuide"].forEach((field) => {
    if (!allowed.has(manifest.compliance[field])) {
      issues.push(`project.manifest.json: invalid compliance.${field}`);
    }
  });
}
if (business && (Array.isArray(business) || typeof business !== "object")) {
  issues.push("config/business.json: must contain a JSON object");
}

if (issues.length) {
  console.error(`Project verification failed with ${issues.length} issue(s):`);
  issues.forEach((issue) => console.error(`- ${issue}`));
  process.exit(1);
}
console.log(`Project verification passed: ${manifest.name} ${packageJson.version}.`);

