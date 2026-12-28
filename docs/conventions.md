# Conventions

## Names

| What | Form | Example |
| --- | --- | --- |
| Region | `rimlit` | `<main class="rimlit">` |
| Component | `rl-` and a short noun | `rl-card` |
| Variant | `rl-` and one adjective, added to the component | `rl-button rl-quiet` |
| Property | `--rl-` and its purpose, not its value | `--rl-surface`, not a colour name |
| Behaviour | `data-rl-` and a verb or noun | `data-rl-open` |
| Event | `rl-` and one word | `rl-themechange` |

State uses standard attributes: `aria-pressed`, `aria-selected`, `aria-invalid`, `disabled`, `hidden`, `open`. There are no state classes.

## CSS

- One file per component, imported in `core.css`.
- Every selector starts with `.rimlit`. Keep specificity at two classes where possible, and use `:where()` for general defaults.
- Colours come from tokens. A colour that depends on the theme is a `light-dark()` value in `tokens.css`.
- A surface that changes with the theme has the background `var(--rl-face)`, or `var(--rl-face-high)` for the lighter one, and fades in `.38s` together with its shadows. A text colour of its own fades in `.3s`, an inherited one is left alone. [Architecture](architecture.md#while-the-theme-changes) says why.
- Marks that show a state use `var(--rl-state)`, and what is drawn on them `var(--rl-on-state)`. For depth in the dark theme they add `var(--rl-dome)`, see `base.css`.
- Thin lines in the accent use `var(--rl-line)`, the line around the active field `var(--rl-focus)`, and text on the accent `var(--rl-label)`. All of these follow from the accent, see `base.css`.
- Sizes in `rem`, so that they follow the font size of the browser. Fine lines are `1px`.
- Heights, spacing and text of a control use a size property with the normal value as its fallback, such as `min-height: var(--rl-height, 2.875rem)`. Only `compact.css` sets these properties. It also lists them.
- Use logical properties (`margin-inline`, `inset-inline-start`). Shadows are the exception.
- Movements along the line are multiplied by `var(--rl-flip, 1)`.
- Hover effects go inside `@media (hover: hover)`.
- Browser-specific parts such as `::-webkit-slider-thumb` and `::-moz-range-thumb` need separate rules. One unknown selector makes a browser drop the whole rule.

## TypeScript

- One file per behaviour, with small functions. `instance.ts` is the only file with listeners on regions.
- Look up elements within the region (`findById`, `regionOf`).
- Write attributes with `setAttribute` from `regions.ts`.
- No runtime dependencies and no code that runs while importing on a server.

## Comments and language

Comments give reasons that the code cannot show. Documentation, comments and commit messages are in British English and plain words.

## Commits

[Conventional Commits](https://www.conventionalcommits.org): `feat:`, `fix:`, `docs:`, `test:`, `chore:`, and `!` for breaking changes (`feat!:`). One topic per commit. Changes that people will notice also go into `CHANGELOG.md`.

## Adding a component

1. Check whether a native element or an existing component already does it.
2. Add its states to `tests/fixtures/states.ts` and write a failing test for its behaviour.
3. Create `src/styles/<name>.css` and import it in `core.css`, before `compact.css`.
4. Give it both sizes. Take heights, spacing and text from the size properties instead of fixed values, and look at it inside `rl-compact`, also on a touch screen.
5. If it needs a script, create `src/scripts/<name>.ts` and connect it in `instance.ts`.
6. Add it to `contrast.css` and `forced-colors.css`: a border, and visible marks. If it shows a state with a background, add it to `print.css`.
7. If it has a surface or a shadow, add it to `tests/browser/theme-change.spec.ts`.
8. Add it to [components.md](components.md), and show every part and variant from there in the gallery too. Tests fail while a class is missing in the guide, or a part of its examples in the gallery.
9. Go through [Checking a design](design-principles.md#checking-a-design).
10. Run `npm run test:visual:update`, look at every changed image, then run `npm test`.

## Tests

- See every new test fail before you make it pass.
- Try it the way people will use it: with a CSS reset, `hidden`, `disabled`, long text, in a narrow or flexible container, and with an application that changes it. `tests/browser/everyday.spec.ts` has examples.
- Test what people notice: what is on the screen, what the keyboard does, what a screen reader is told.
- Do not raise a tolerance to make a test pass. Find out what changed.
