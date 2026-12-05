# Repository guide

This is a Bun workspace monorepo. Publishable packages live in `packages/*`;
the root `@oxiul/utils` package is private. `@oxiul/i18n` is intentionally an
empty stub until its API is requested.

Use `@oxiul/configs` for validation and workflow generation. Edit
`oxiul.config.ts` rather than generated `.github` files, then run
`bun run workflows:generate`.

Before committing, run build, typecheck, lint, format:verify, deps,
oxiul:verify, and workflows from the root. Add a Changeset for published
package changes. Never publish to npm without explicit authorization.
