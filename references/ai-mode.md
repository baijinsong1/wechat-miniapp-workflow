# WeChat AI Development Mode

## Responsibility Split

- `wxa-skills-generate`: source analysis, atomic API design, code generation, app configuration.
- `wxa-skills-validate`: static validation, API execution, component rendering, delivery report.
- `wechatide-skill`: DevTools login, compile modes, preview, logs, cloud functions.
- `cloudbase-document-database-in-wechat-miniprogram`: document database implementation details.

Generation is not completion. Validation must run after generation.

## Safe API Boundary

Prefer read-only atomic APIs plus page handoff. A state-changing operation should open the relevant page and require the user to click the existing confirmation control.

Do not expose direct create, join, leave, delete, payment, or admin actions to AI unless the user explicitly accepts the risk and the workflow includes confirmation.

## Validation

Validate:

- `app.json` Skill and independent subpackage declarations
- API names in `mcp.json` and `index.js`
- input/output schemas
- file-size limits
- handoff pages and query parameter names
- no direct write calls from AI-facing APIs

Then run the official runtime validator and real AI-mode interaction.

