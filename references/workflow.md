# Development Workflow

## 1. Establish Project State

Read `project.manifest.json`, `project.config.json`, `config/business.json`, and the root `AGENTS.md`.

Confirm:

- current source version
- reviewed/uploaded version
- review status
- filing and privacy status
- cloud environment
- whether AI mode is enabled

Do not infer platform approval from local files.

## 2. Define the Change

Write acceptance criteria before implementation. Use `docs/templates/feature.md`.

For changes involving timing, capacity, permission, or booking limits, modify only `config/business.json`, then run:

```bash
npm run config:sync
```

## 3. Implement with Tests

- Add a failing test for behavior changes.
- Implement the smallest change.
- Run targeted tests.
- Run `npm run verify:workflow`.

## 4. Verify Runtime Behavior

Use `wechatide-skill` to open the project and test the simulator. Take a screenshot for visible UI changes. Use console/network inspection when failures occur.

For AI-mode changes:

1. Use `wxa-skills-generate`.
2. Hand off to `wxa-skills-validate`.
3. Test the real AI compile mode and page handoff.

## 5. Finish the Task

Before handing off:

- `git status` is clean
- tests pass
- generated config is current
- project manifest remains truthful
- commit and push only after verification

