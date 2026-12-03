const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const clientName = process.env.WECHATIDE_CLIENT || "Codex";

function parse(output) {
  const start = output.indexOf("{");
  const end = output.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("wechatide returned no JSON");
  return JSON.parse(output.slice(start, end + 1));
}

function status(version) {
  const result = spawnSync(
    "wechatide",
    ["-c", clientName, "check_wechatide_status", "--skill-version", version],
    { encoding: "utf8" }
  );
  if (result.error) throw result.error;
  return parse(`${result.stdout || ""}\n${result.stderr || ""}`);
}

function installedVersion(skillPath) {
  const source = fs.readFileSync(path.join(skillPath, "SKILL.md"), "utf8");
  const match = source.match(/^version:\s*([^\s]+)/m);
  if (!match) throw new Error("installed wechatide skill has no version");
  return match[1];
}

const probe = status("0.0.0");
const skillPath = probe.result && probe.result.skillPath;
if (!skillPath) throw new Error("wechatide did not return skillPath");
const version = installedVersion(skillPath);
const current = (status(version).result || {});
if (current.loginExpired) throw new Error("WeChat Developer Tools login expired");
if (!["equal", "agent_ahead"].includes(current.versionRelation)) {
  throw new Error(`unsupported skill relation: ${current.versionRelation}`);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      loginExpired: false,
      skillVersion: version,
      versionRelation: current.versionRelation,
      cliTokenRequired: Boolean(current.cliTokenRequired)
    },
    null,
    2
  )
);

