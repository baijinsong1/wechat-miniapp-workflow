const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const issues = [];
const skill = fs.readFileSync(path.join(root, "SKILL.md"), "utf8");
const match = skill.match(/^---\n([\s\S]*?)\n---/);

if (!match) {
  issues.push("SKILL.md: missing YAML frontmatter");
} else {
  const frontmatter = match[1];
  if (!/^name:\s*wechat-miniapp-workflow$/m.test(frontmatter)) {
    issues.push("SKILL.md: invalid name");
  }
  if (!/^description:\s*\S.{20,}/m.test(frontmatter)) {
    issues.push("SKILL.md: missing or weak description");
  }
}

if (/\[TODO[:\]]/.test(skill)) issues.push("SKILL.md: unresolved TODO");
if (!skill.includes("$wechat-miniapp-workflow")) {
  issues.push("SKILL.md: default invocation name is not documented");
}

["README.md", "LICENSE", "agents/openai.yaml", "scripts/init-workflow.js"].forEach(
  (relativePath) => {
    if (!fs.existsSync(path.join(root, relativePath))) {
      issues.push(`${relativePath}: missing`);
    }
  }
);

const links = [...skill.matchAll(/\]\((references\/[^)]+\.md)\)/g)].map(
  (item) => item[1]
);
links.forEach((relativePath) => {
  if (!fs.existsSync(path.join(root, relativePath))) {
    issues.push(`${relativePath}: referenced but missing`);
  }
});

const allText = [skill, fs.readFileSync(path.join(root, "README.md"), "utf8")].join("\n");
if (/wxfa[0-9a-f]{16}/i.test(allText)) issues.push("real AppID leaked into skill");
if (/cloud1-[a-z0-9]+/i.test(allText)) issues.push("real cloud environment leaked into skill");
if (/1[3-9]\d{9}/.test(allText)) issues.push("phone number leaked into skill");

if (issues.length) {
  console.error(`Skill validation failed with ${issues.length} issue(s):`);
  issues.forEach((issue) => console.error(`- ${issue}`));
  process.exit(1);
}
console.log("Skill validation passed.");

