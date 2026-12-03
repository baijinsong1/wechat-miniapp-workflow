---
name: wechat-miniapp-workflow
description: Set up and maintain a repeatable WeChat mini-program delivery workflow. Use when creating or modifying a native mini program, preparing cloud/AI-mode capabilities, enforcing release checks, or developing multiple mini programs with consistent configuration, testing, and publishing.
metadata:
  author: wechat-miniapp-workflow contributors
  version: "1.0.0"
---

# WeChat Mini Program Workflow

Apply a lightweight engineering system around native WeChat mini programs. Keep app-specific product code separate from reusable validation, release, and AI-mode workflow files.

Invoke explicitly as `$wechat-miniapp-workflow` when a fixed delivery workflow is required.

## Use This Skill When

- Starting a native WeChat mini program or establishing a reusable starter.
- Adding business configuration, tests, CI, AI Skills, or release gates.
- Preparing an upload or checking whether publication is legally and operationally ready.
- Standardizing several mini programs under one delivery workflow.

Do not use this skill as a replacement for WeChat platform-specific tools. Use `wechatide-skill` for Developer Tools operations, `wxa-skills-generate` / `wxa-skills-validate` for AI-mode generation and validation, and the CloudBase database skill for database-specific implementation.

## Bootstrap an Existing Project

Run:

```bash
node scripts/init-workflow.js \
  --project /absolute/path/to/miniapp \
  --name "Example Mini Program" \
  --appid wx0000000000000000 \
  --env cloud-env-id \
  --function apiFunction
```

The initializer is additive: it preserves existing `package.json` scripts and does not overwrite existing manifest or business configuration files. It creates:

- `project.manifest.json`
- `config/business.json`
- workflow scripts under `scripts/`
- feature and launch templates under `docs/templates/`
- an `AGENTS.md` section for durable project instructions
- `.github/workflows/verify.yml`

## Required Workflow

1. Read `project.manifest.json` and the project's `AGENTS.md`.
2. Put shared time, size, lead-time, and booking-window rules only in `config/business.json`.
3. After editing business rules, run `npm run config:sync`.
4. Add or update tests before changing behavior.
5. Run `npm run verify:workflow` before committing.
6. For WeChat platform work, use `wechatide-skill` and verify login/tooling with `npm run devtools:check`.
7. For AI-mode changes, use `wxa-skills-generate`, then `wxa-skills-validate`. Do not claim validation from static generation alone.
8. Before upload, run `npm run release:check`.
9. Before formal publishing, update platform statuses in `project.manifest.json`, then run `npm run publish:check`.

## Safety Boundaries

- Never put AppID, cloud environment IDs, template IDs, phone numbers, or customer data in this reusable skill repo.
- Never let AI-facing atomic APIs directly perform destructive or state-changing business actions. Prefer read-only queries and page handoff for final confirmation.
- Do not deploy cloud functions, upload code, publish, or write production data unless the user explicitly requests that action.
- Do not mark review, filing, certification, or privacy states as approved without platform evidence.
- Keep the reviewed release frozen; develop the next version on a separate branch.

## References

- Read [workflow.md](references/workflow.md) for the full development lifecycle.
- Read [release-gates.md](references/release-gates.md) before uploading or publishing.
- Read [ai-mode.md](references/ai-mode.md) before adding or changing WeChat AI capabilities.
- Read [batch-development.md](references/batch-development.md) when creating multiple mini programs.

## Output

At the end of a task, report:

- project and version
- files changed
- tests and validation run
- cloud deployment status, if applicable
- upload/review/filing status, without inventing platform state
- whether changes were committed and pushed
