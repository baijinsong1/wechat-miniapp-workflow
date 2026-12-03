# Release Gates

## Upload Gate

Run:

```bash
npm run release:check
```

Upload requires:

- clean working tree
- synchronized generated business config
- package version matching `release.sourceVersion`
- source version greater than `release.uploadedVersion`

Uploading a development package does not imply that it has passed review.

## Publish Gate

Run:

```bash
npm run publish:check
```

Publishing requires:

- code review status `approved`
- filing status `approved`
- privacy guide status `configured`
- clean working tree

Update `project.manifest.json` only from verified platform information. If a platform state is unknown, leave it as `unknown` or `reviewing`.

## Version Ledger

After each upload, record:

- version
- source commit
- upload time
- submission time
- current review status

Keep the reviewed commit reproducible and avoid mixing a new feature branch into that release.

