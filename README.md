# @oxiul/utils

Bun workspace monorepo for independently published utilities.
The only package currently is [`@oxiul/i18n`](packages/i18n), an empty stub.
The workspace root is private and is not published.

Use Node.js 26 and Bun 1.4.4.

```sh
bun install
bun run build
bun run typecheck
bun run lint
bun run format:verify
bun run deps
bun run oxiul:verify
bun run workflows
```

Validation and generated GitHub Actions use `@oxiul/configs`.
Edit `oxiul.config.ts`, then run `bun run workflows:generate` to update workflows.

## Releases

Run `bun run changeset` for package changes. Changesets v3 opens a version PR
and packs/publishes packages from `main`, matching `oxiul/configs`.

The workflow uses npm trusted publishing (OIDC), not a stored npm token.
Before the first automated publish, a maintainer must bootstrap the npm package
and configure its trusted publisher for GitHub repository `oxiul/utils`,
workflow `publish.yml`. GitHub Actions must be allowed to create pull requests.
No package is published by local setup or validation commands.
