# Contributing

Use bun from `packageManager` field in package.json.

Setup

```sh
bun install
```

Verification

```
bun run build
bun run typecheck
bun run lint
bun run format:verify
bun run deps
bun run oxiul:verify
bun run workflows
```

## Releases

Run `bun run changeset` for package changes. Changesets v3 opens a version PR and packs/publishes packages from `main`, matching `oxiul/configs`.

### Adding a new package

1. Add new directory under `packages`, `package.json` should contain name, version, exports, publishConfig.
1. Make sure you copied `tsdown.config.ts` and `build` from another package.

Before the first automated publish, a maintainer must bootstrap the npm package and configure its trusted publisher for GitHub repository `oxiul/utils`, workflow `publish.yml`.

1. Run `bun run build` to build a package and verify the files via dry-run: `bun publish --filter @oxiul/<package> --access public --dry-run`
1. Publish version 0.0.0: `bun publish --filter @oxiul/<package> --access public`.
1. Open `@oxiul/<package> → Settings → Trusted publishing → GitHub Actions`.
1. Fill the form with label `github`, repository name `oxiul/utils`, workflow name `publish.yml` and allow npm publish.
1. After first automated release succeeds set `Publishing access → Require two-factor authentication` and disallow tokens.
