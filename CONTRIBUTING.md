# Contributing

Thank you for helping. Bug reports, fixes, docs and small focused features are
welcome.

## Before you start

Open an issue first for anything larger than a fix: a new package, a new
dependency or a change to a public API or save format.

## Set up

```sh
npm ci
npm run typecheck
npm test
```

## Checks before a pull request

```sh
npm run typecheck
npm test
npm run docs:api -- --check
npm run build
npm run samples
```

`npm run samples` needs Chromium: `npx playwright-core install chromium`.
GitHub plays every sample except the 3D shooter, which needs a graphics chip. If you change it, run the samples yourself.

## Rules

- Add a test for behavior you change.
- Keep existing save formats readable. Raise `saveVersion` and add a migration.
- Do not use `Math.random` or the clock inside game rules.
- Run `npm run docs:api` when exports change. Do not edit `sdk/docs/api.md`.
- Examples in the docs must run. `sdk/tests/docs.test.ts` explains the format.
- Write plain short sentences.

This repository is generated from our main source tree. We apply accepted pull
requests there and publish them with the next release, so the commit you see may
differ from the one you sent.

## License

By sending a contribution you agree that it is licensed under Apache-2.0, as
the rest of the project.
