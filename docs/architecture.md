# Architecture

For people who work on Rimlit itself.

## Overview

```
src/styles/*.css  ──┐
src/fonts/*       ──┼─ scripts/build.mjs ──▶ dist/ ──▶ gallery/, examples/, tests/, npm package
src/scripts/*.ts  ──┘   (esbuild, tsc)
```

`dist/` is not in Git. The gallery, the examples and the tests all load the built files, so they check what people will get.

A build only writes the files that changed and removes what no longer belongs there. It never empties `dist/` first: an open gallery or a running test may be reading it, and would find no styles.

## Regions

A region is an element with the class `rimlit`. It is the border between Rimlit and the rest of the page:

- Every CSS rule starts with `.rimlit`, so nothing outside is styled.
- Each control belongs to its nearest region. A dialog, panel or menu is only found in the same region.
- The theme belongs to the region.

The class has its own name, without `rl-`, because it marks an area and is not a component.

## Styles

`core.css` imports all component files in a fixed order. Many rules have the same specificity, so **this order matters**: tokens and base first, then components, then the compact size, motion, print, contrast and forced colours, which adjust the components.

`rimlit.css` adds the fonts to it, `rimlit.no-font.css` does not.

### Themes

`data-theme` sets `color-scheme`, and every colour that depends on the theme is a `light-dark()` value. This means:

- the device setting works without the script,
- both values of a colour stand next to each other,
- regions can be nested with different themes.

`light-dark()` only accepts colours. Where a shadow has a different shape in each theme, `tokens.css` lists both shapes and makes one of them transparent. For lengths there is `--rl-night`, which is 0 in the light theme and 1 in the dark one. It follows `data-theme` and the device, not `color-scheme`, because CSS cannot turn that into a number in all supported browsers.

### While the theme changes

For about a third of a second, every surface is grey. These rules keep that moment quiet:

- **Everything fades.** A part that changes at once is black on a light card for a moment, or white on a dark one. `base.css` lists the parts, and `motion.css` the inner parts of native controls such as a slider, which every engine names differently.
- **An inherited text colour is left to the parent.** If a part fades it as well, Safari starts again in every frame, and the text comes too late.
- **Shadows fade as fast as the surface under them,** in .38 seconds.
- **Light edges leave early.** A translucent white line hardly shows on the light or the dark surface, but it lights up on the grey between them. So `tokens.css` lists light edges once for each theme, and the one that leaves also moves outwards, behind the edge. Its colour stays translucent, so it also suits a card that a project has coloured itself.
- **Backgrounds use `--rl-face`,** not `--rl-surface`. Chrome fades background colours on a thread of their own. On a busy phone, a card would be dark while its edges and the page are still light. Chrome does not do this for a colour that depends on the text colour, and `--rl-face` does so in name only, with a share of 0 %. If a browser stops making this difference, only this protection is lost.

The [theme rocker](adr/0007-theme-rocker.md) mixes its lines from its own plate, because nobody else colours it. Two things still change at once: gradients, which cannot fade, and an icon in the accent, because it answers a press.

`tests/browser/theme-change.spec.ts` measures all of this: at the first moment, on the way, and in a browser that is busy. A fast computer hides a background that runs ahead, and so does everything that reads styles in each frame.

### Sizes

Component styles hold the normal size as the fallback of a property, for example `min-height: var(--rl-height, 2.875rem)`. `compact.css` is the only file that sets these properties, on elements with `rl-compact`. So the normal size cannot change by accident, and everything inside a compact part follows, also a region.

- **Touch screens:** everything about controls is inside `@media not (pointer: coarse)`. Text, headings and spacing are outside.
- **Shadows** are calculated on every region and on every element with `rl-compact`. A custom property is resolved where it is set, so a card would otherwise inherit the finished shadows of its region.
- **A project's own values** are multiplied, not replaced: `--rl-depth`, `--rl-radius` and `--rl-gap`. For cards and layouts, this happens in `compact.css`, because `calc()` in the normal rules would not accept several values such as `--rl-gap: .5rem 1rem`.

[ADR 6](adr/0006-compact-size.md) lists all sizes and the reasons.

### More contrast and forced colours

`contrast.css` and `forced-colors.css` are the only files for these modes. Only one of them applies at a time, because contrast themes in Windows usually ask for both.

Marks (ticks, switch thumbs, sliders, progress) use `var(--rl-state)`. It is the project's `--rl-mark`, or else the accent, and both files replace it.

### Colours that follow from the accent

`base.css` derives a few internal colours from the accent: the text on it, the soft lower edge of marks, and the colour of thin lines and of the active field. A project then only sets one colour. They are set on each element, not on the region. Otherwise, an accent that is set on a single card would have no effect.

This uses relative colours such as `oklab(from …)`. Their origin is always a colour registered with `@property`, because the oldest supported browsers cannot derive a colour from a `light-dark()` value. A test checks this.

In the dark theme, marks are also shaded across their face with `--rl-dome`: one gradient that lightens and one that darkens. They have no colour of their own and lie over the background colour with `background-blend-mode`. This way the background colour can still fade when a switch is used. Colours inside a gradient could only fade as registered properties, and WebKit does not show that reliably. Both modes for more contrast remove the shading, because an even colour is the clearest.

Forced colours remove gradients and replace backgrounds. Parts that need their own colour there use `forced-color-adjust: none` with system colours.

### Dropdowns

The open list is the browser's own, styled with `appearance: base-select` in `dropdown.css`. Everything there is inside `@supports` and `@media not (pointer: coarse)`, so other browsers, phones and tablets keep their native list. [ADR 3](adr/0003-dropdown-and-active-field.md) explains why there is no list of our own.

## Script

| File | Responsibility |
| --- | --- |
| `index.ts` | The module: exports `init`, `setTheme`, `notify` |
| `global.ts` | The script tag build: sets `window.Rimlit` |
| `instance.ts` | Creates the one instance, attaches listeners, watches for new elements |
| `regions.ts` | Finds regions and elements in them |
| `theme.ts`, `tabs.ts`, `burger.ts`, `dialog.ts`, `toast.ts` | One behaviour each |

- **One instance per document.** It is stored on the document under `Symbol.for('@rimlit/ui')`. Loading Rimlit twice returns the first one, because two would undo each other's clicks.
- **Listeners on the region, in the capture phase.** They run before the application's own handlers. Those see the new state, and cannot get in the way by stopping the event or replacing the clicked element, as React handlers often do. Escape is handled on the document, because Safari does not focus a button on click.
- **Changes by the application.** A `MutationObserver` sets up regions and controls that are added later, follows changes of `data-theme`, selects another tab when the selected one is disabled or hidden, and brings a visible message to the front when a dialog opens.
- **State lives in the markup**, in standard attributes such as `aria-pressed`. The styles only read those, so an application can also set them itself.
- **Nothing on a server.** Without a document, the three functions do nothing.
- **Attributes that are already correct are not written again**, so server-rendered markup stays as React expects it.

## Package

- One ES module and one script-tag file. There is no CommonJS build: current Node versions can load ES modules with `require()`.
- Files are readable, not minified. Bundlers do that.
- `sideEffects` lists the scripts and styles, so bundlers keep an import whose exports are not used.
- The licence is given as `MIT AND OFL-1.1`, because the package contains the Inter font.
- `@arethetypeswrong/cli`, `publint` and an installation into an empty project check all of this in `tests/node/package.test.mjs`.

## Tests

| Folder | Checks |
| --- | --- |
| `tests/browser` | Behaviour and accessibility in Chromium, Firefox and WebKit |
| `tests/visual` | Screenshots in Chromium |
| `tests/node` | Build, package, documentation, development server |

The browsers of the suite are new. `tests/node/browsers.test.mjs` keeps out the rules that are known to fail in the oldest supported ones. Before a release, we [try the oldest ones by hand](releasing.md#try-the-oldest-browsers).

Vite, Next.js and other tools rewrite the stylesheet for older browsers. `tests/visual/bundled.spec.ts` does the same and expects the same pictures as without it.

Many appearance tests in `tests/browser` measure pixels on the screen, for example the contrast of a border. They catch what computed styles do not show.

Screenshots depend on the operating system, because each one draws text differently. The reference images are made on Windows, and the file names say so. GitHub therefore runs them on Windows, and everything else on Linux.

## Decisions

[adr/0001-rimlit-foundation.md](adr/0001-rimlit-foundation.md) explains the foundation and the alternatives. Add a new numbered file for the next decision that would be hard to reverse.
