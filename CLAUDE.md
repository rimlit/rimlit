# Rimlit

"Interfaces you can feel." A framework-independent, neumorphic component library in plain CSS with a small optional script. Published on npm as `@rimlit/ui`. This repository is the only source.

## Commands

| Command | Purpose |
| --- | --- |
| `npm ci` then `npx playwright install` | First setup |
| `npm run build` | Create `dist/`. The gallery and examples need it |
| `npm run dev` | Gallery on http://127.0.0.1:4173/gallery/, rebuilds on save |
| `npm test` | Everything: build, types, package, browsers, screenshots (about three minutes) |
| `npm run test:browser -- tabs` | One test file in all three engines |
| `npm run test:visual:update` | Accept changed screenshots. Look at every changed image first |

Tests read `dist/`. Build before running a single test command.

## Rules

- **Only the owner publishes.** Never run `npm publish` or `npm stage approve`. Push only when the owner says so: `main` is public and updates the online gallery, and a tag `v*` hands a version to npm. See [docs/releasing.md](docs/releasing.md).
- **No runtime dependencies**, no peer dependencies, nothing that favours one framework.
- **Names:** region class `rimlit`, classes `rl-*`, properties `--rl-*`, attributes `data-rl-*`, global `window.Rimlit`.
- **Browsers:** Chrome and Edge 127, Firefox 128, Safari 17.5. Newer features only where these still get a working result. Not a hard limit: if an old version causes substantial work, propose to raise the minimum.
- **Effort has to fit the loss.** The audience is Switzerland and Europe on current devices. No new work on right-to-left text, contrast modes or old browsers unless it is worth it for them. Keyboard, readable text and visible focus are not edge cases.
- **The look is the product.** Bevels, shadows, motion and pressed states only change on purpose. A changed screenshot needs a reason.
- **Test first.** Write the failing test, then the change.
- **Documentation is part of the change.** Tests compare names and examples in the docs with the code.
- **The gallery shows every component.** What `docs/components.md` has an example of is also there. A test compares them.
- Ask the owner when a decision is theirs, interactively and several questions together, each with a recommendation.

## Where things are

| Path | Contents |
| --- | --- |
| `src/styles/` | One file per component. `tokens.css` holds the theme, `compact.css` the compact size, `core.css` the order |
| `src/scripts/` | One TypeScript file per behaviour. `instance.ts` connects them |
| `gallery/`, `examples/` | Pages that load `dist/`, and open without a server |
| `tests/` | `browser` (three engines), `visual` (screenshots), `node` (package, docs, server) |
| `docs/` | Guides. Start at [docs/README.md](docs/README.md) |

Read before changing something:

- how it works and why: [docs/architecture.md](docs/architecture.md)
- how it should look and feel: [docs/design-principles.md](docs/design-principles.md)
- code style, and adding a component: [docs/conventions.md](docs/conventions.md)
- earlier decisions: [docs/adr/](docs/adr/)
