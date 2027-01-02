# Night Catch: a small TypeScript game

A push-your-luck fishing game built the way a project outside this repository
would be: its own `package.json`, TypeScript, an esbuild step and a headless test.

| File | What it holds |
|---|---|
| `src/rules.ts` | State, moves and the manifest. No DOM. |
| `src/screen.ts` | Draws a state. |
| `src/main.ts` | Runtime, saves, pause and input. |
| `test/rules.check.ts` | Replays moves with `@xcartridge/testkit` and checks balance. |

## Install

The `@xcartridge/*` packages are not on npm yet, so you install them from tarballs.

1. At the root of the SDK repository, build them:

   ```sh
   npm install
   npm run build    # writes dist/xcartridge-sdk/*.tgz
   ```

2. In a copy of this folder, install the five packages this game uses.
   Set `SDK` to your SDK checkout.

   ```sh
   SDK=/path/to/xcartridge-sdk
   V=2.0.0-alpha.41
   npm install --no-save $SDK/dist/xcartridge-sdk/xcartridge-{contracts,runtime,storage,testkit,ui}-$V.tgz
   ```

   `--no-save` keeps `package.json` listing versions. Run the same command again
   after any other `npm install`. The braces need bash or zsh.

## Run

```sh
npm run typecheck
npm test
npm run build
npx --yes serve dist    # or any static file server
```

## Browser check

From the SDK repository, run `node tools/sdk/typescript-browser.mjs` with
Playwright Chromium installed. It builds directly from the SDK sources and
checks both phone orientations, including a second tab trying to save an
older game.
