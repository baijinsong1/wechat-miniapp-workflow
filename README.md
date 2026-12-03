# WeChat Mini Program Workflow

A reusable Codex Skill for developing and releasing native WeChat mini programs with consistent business rules, AI Skill checks, environment preflight, release gates, and project status tracking.

## What It Adds

- One canonical business-rule file with generated client/cloud copies.
- Project identity and release/compliance state in `project.manifest.json`.
- AI Skill contract validation.
- WeChat Developer Tools login/version checks.
- Separate upload and publish readiness gates.
- Feature-brief and launch-checklist templates.
- GitHub Actions verification.

The Skill does not vendor the proprietary WeChat Developer Tools bundle. It checks for the installed `wechatide-skill` and directs platform-specific operations through it.

## Install

```bash
npx skills add baijinsong1/wechat-miniapp-workflow -g -y
```

## Use

```text
Use $wechat-miniapp-workflow to add the delivery workflow to /path/to/miniapp.
```

Or run the initializer directly:

```bash
node scripts/init-workflow.js \
  --project /absolute/path/to/miniapp \
  --name "Example Mini Program" \
  --appid wx0000000000000000 \
  --env cloud-env-id \
  --function apiFunction
```

## Recommended Companion Skills

Install these official dependencies separately:

```bash
npx skills add wechat-miniprogram/ai-mode-skills@wxa-skills-generate -g -y
npx skills add wechat-miniprogram/ai-mode-skills@wxa-skills-validate -g -y
npx skills add tencentcloudbase/skills@cloudbase-document-database-in-wechat-miniprogram -g -y
```

`wechatide-skill` is distributed with WeChat Developer Tools. Sync it from the installed application rather than copying it from this repository.

## Verify

```bash
npm run verify
```

## License

MIT. See [LICENSE](LICENSE).

