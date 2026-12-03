const fs = require("node:fs");
const path = require("node:path");
const { execFileSync, spawnSync } = require("node:child_process");

const root = process.cwd();
const manifest = JSON.parse(
  fs.readFileSync(path.join(root, "project.manifest.json"), "utf8")
);
const packageJson = JSON.parse(
  fs.readFileSync(path.join(root, "package.json"), "utf8")
);
const release = manifest.release || {};
const compliance = manifest.compliance || {};
const blockers = [];

function arg(name) {
  const inline = process.argv.find((item) => item.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : "";
}

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

function compare(left, right) {
  const a = String(left || "0.0.0").split(".").map(Number);
  const b = String(right || "0.0.0").split(".").map(Number);
  for (let index = 0; index < Math.max(a.length, b.length); index += 1) {
    const difference = (a[index] || 0) - (b[index] || 0);
    if (difference) return difference;
  }
  return 0;
}

const target = arg("--target") || "status";
if (target === "status") {
  console.log(
    JSON.stringify(
      {
        project: manifest.name,
        packageVersion: packageJson.version,
        sourceVersion: release.sourceVersion,
        reviewingVersion: release.reviewingVersion,
        uploadedVersion: release.uploadedVersion,
        reviewStatus: release.reviewStatus,
        filing: compliance.filing,
        certification: compliance.certification,
        privacyGuide: compliance.privacyGuide,
        ai: manifest.ai,
        head: git(["rev-parse", "--short", "HEAD"]),
        dirty: Boolean(git(["status", "--porcelain"]))
      },
      null,
      2
    )
  );
  process.exit(0);
}

const config = spawnSync(
  process.execPath,
  [path.join(root, "scripts/sync-business-config.js"), `--project=${root}`],
  { cwd: root, encoding: "utf8" }
);
if (config.status !== 0) blockers.push("business configuration is not synchronized");
if (git(["status", "--porcelain"])) blockers.push("working tree is not clean");
if (packageJson.version !== release.sourceVersion) {
  blockers.push("package.json version does not match release.sourceVersion");
}
if (compare(release.sourceVersion, release.uploadedVersion) <= 0) {
  blockers.push("sourceVersion must be greater than uploadedVersion");
}

if (target === "publish") {
  if (release.reviewStatus !== "approved") {
    blockers.push(`code review is ${release.reviewStatus || "unknown"}`);
  }
  if (release.reviewingVersion !== release.uploadedVersion) {
    blockers.push("reviewingVersion does not match uploadedVersion");
  }
  if (compliance.filing !== "approved") {
    blockers.push(`filing is ${compliance.filing || "unknown"}`);
  }
  if (compliance.privacyGuide !== "configured") {
    blockers.push("privacy guide is not configured");
  }
}

if (blockers.length) {
  console.error(`Release check failed for "${target}":`);
  blockers.forEach((item) => console.error(`- ${item}`));
  process.exit(1);
}
console.log(`Release check passed for "${target}": ${release.sourceVersion}`);

